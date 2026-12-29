'use client';
import logger from '@/lib/logger';

import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { PortalFooterText } from '@/components/PortalFooterText';
import { ShieldCheck, AlertCircle, Eye, EyeOff, User, KeyRound, Clock } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { canAccessRoute } from '@/permissions/rbac';
import { evaluateAuthResponse } from '@/lib/auth-guard-helper';



interface Cell {
  id: number;
  name: string;
  description: string | null;
}

interface UserProfile {
  id: number;
  name: string;
  username: string;
  role: 'ADMIN' | 'USER' | 'EMPLOYEE';
  cells?: Cell[];
  mustChangePassword?: boolean;
}

const AuthGuardContext = createContext(false);

// ===== MAIN AUTH GUARD COMPONENT =====
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const isInsideAuthGuard = useContext(AuthGuardContext);
  if (isInsideAuthGuard) {
    return <>{children}</>;
  }
  return <AuthGuardInner>{children}</AuthGuardInner>;
}

function AuthGuardInner({ children }: { children: React.ReactNode }) {
  const { lang, setLang } = useLanguage();
  const isEn = lang === 'en';
  const pathname = usePathname();
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const authenticatedRef = useRef<boolean | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [idleTimeoutNotice, setIdleTimeoutNotice] = useState(false);
  const [forceNewPassword, setForceNewPassword] = useState('');
  const [forceConfirmPassword, setForceConfirmPassword] = useState('');
  const [forceShowPassword, setForceShowPassword] = useState(false);
  const [forceError, setForceError] = useState('');
  const [forceLoading, setForceLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('idle_logged_out') === 'true') {
      setIdleTimeoutNotice(true);
      sessionStorage.removeItem('idle_logged_out');
    }
  }, []);

  const checkBlockStatus = () => {
    return { isBlocked: false, timeRemaining: 0 };
  };

  const [, setAttempts] = useState<number>(0);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/profile', { cache: 'no-store' });
      const contentType = res.headers.get('content-type');
      let data = null;
      if (contentType && contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {}
      }

      const evaluation = evaluateAuthResponse(
        res.status,
        contentType,
        data,
        authenticatedRef.current
      );

      if (evaluation.logWarn) {
        logger.warn(evaluation.logWarn);
      }

      if (evaluation.shouldUpdate) {
        authenticatedRef.current = evaluation.authenticated;
        setAuthenticated(evaluation.authenticated);
        if (evaluation.authenticated && data?.user) {
          setUserProfile(data.user);
        } else if (!evaluation.authenticated) {
          setUserProfile(null);
        }
      }
    } catch {
      // Transient network error — do NOT log out if already authenticated
      logger.warn('Auth verification failed (transient network error)');
      // Only set unauthenticated if we haven't authenticated yet (initial load)
      setAuthenticated((prev) => {
        const next = prev === null ? false : prev;
        authenticatedRef.current = next;
        return next;
      });
    }
  }, []);

  useEffect(() => {
    checkAuth();
    // Poll every 60 seconds instead of 4 seconds to prevent flickering and rate limit hits
    const interval = setInterval(checkAuth, 60000);
    return () => clearInterval(interval);
  }, [checkAuth]);

  // Sync localStorage currentUser ONLY after auth status is known (never wipe while loading)
  useEffect(() => {
    if (authenticated === null) return;
    if (authenticated && userProfile) {
      const serialized = JSON.stringify(userProfile);
      if (localStorage.getItem('currentUser') !== serialized) {
        localStorage.setItem('currentUser', serialized);
        window.dispatchEvent(new Event('user-profile-updated'));
      }
    } else if (authenticated === false) {
      if (localStorage.getItem('currentUser') !== null) {
        localStorage.removeItem('currentUser');
        window.dispatchEvent(new Event('user-profile-updated'));
      }
    }
  }, [authenticated, userProfile]);

  // Cross-tab login / logout sync via native StorageEvent
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'auth_logout_sync' && e.newValue) {
        authenticatedRef.current = false;
        setAuthenticated(false);
        setUserProfile(null);
      } else if (e.key === 'currentUser' && e.newValue && authenticatedRef.current === false) {
        checkAuth();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [checkAuth]);

  // Route-based role protection redirection
  useEffect(() => {
    if (authenticated && userProfile) {
      const isRouteAllowed = canAccessRoute(userProfile.role, pathname);
      if (!isRouteAllowed) {
        if (userProfile.role === 'EMPLOYEE') {
          if (pathname !== '/analytics' && pathname !== '/my-portal') {
            window.location.href = '/my-portal';
          }
        } else {
          router.replace('/dashboard');
        }
      }
    }
  }, [authenticated, userProfile, pathname, router]);

  // Prevent scrolling on the login screen
  useEffect(() => {
    if (authenticated === false) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [authenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const { isBlocked, timeRemaining } = checkBlockStatus();
    if (isBlocked) {
      const minutes = Math.ceil(timeRemaining / 60000);
      setError(isEn ? `Too many failed attempts. Please try again after ${minutes} minute(s).` : `অতিরিক্ত ভুল প্রচেষ্টার কারণে আপনার লগইন সাময়িকভাবে ব্লক করা হয়েছে। অনুগ্রহ করে ${minutes} মিনিট পর পুনরায় চেষ্টা করুন।`);
      return;
    }

    setLoading(true);

    try {
      const res = await signIn('credentials', {
        redirect: false,
        username,
        password,
      });

      if (res && !res.error) {
        authenticatedRef.current = true;
        setAuthenticated(true);
        localStorage.removeItem('login_attempts');
        localStorage.removeItem('login_blocked_until');
        localStorage.removeItem('auth_logout_sync');
        localStorage.setItem('last_user_activity', String(Date.now()));
        setAttempts(0);
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('tab_session_active', 'true');
        }
        // Fetch detailed profile immediately
        const profileRes = await fetch('/api/profile', { cache: 'no-store' });
        const profileData = await profileRes.json();
        let nextTarget = '/dashboard';
        if (profileRes.ok && profileData.authenticated && profileData.user) {
          setUserProfile(profileData.user);
          localStorage.setItem('currentUser', JSON.stringify(profileData.user));
          window.dispatchEvent(new Event('user-profile-updated'));
          if (profileData.user.role === 'EMPLOYEE') {
            nextTarget = '/my-portal';
          }
        }
        window.location.href = nextTarget;
      } else {
        if (res?.error === 'CredentialsSignin' || res?.error) {
          setError(isEn ? 'Invalid Bank ID or password! Please provide valid credentials.' : 'ভুল ব্যাংক আইডি বা পাসওয়ার্ড! অনুগ্রহ করে সঠিক তথ্য প্রদান করুন।');
        } else {
          setError(isEn ? 'Login failed. Please check your Bank ID and password.' : 'লগইন ব্যর্থ হয়েছে। অনুগ্রহ করে ব্যাংক আইডি ও পাসওয়ার্ড পরীক্ষা করুন।');
        }
      }
    } catch (err) {
      logger.error('Login error:', err);
      setError(isEn ? 'Failed to connect to the server. Please check your connection.' : 'সার্ভারে যোগাযোগ করতে ব্যর্থ হয়েছে। অনুগ্রহ করে ইন্টারনেট বা সার্ভার কানেকশন চেক করুন।');
    } finally {
      setLoading(false);
    }
  };

  // Loading spinner
  if (authenticated === null) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#e3f2fd]" suppressHydrationWarning={true}>
        <div className="w-10 h-10 border-4 border-[#1976D2] border-t-transparent rounded-full animate-spin" suppressHydrationWarning={true} />
      </div>
    );
  }

  // Login Screen
  if (!authenticated) {
    return (
      <div className="fixed inset-0 h-full w-full flex flex-col items-center justify-between p-2 sm:p-4 overflow-y-auto font-sans z-50 select-none" suppressHydrationWarning={true}>
        {/* Animated Subtle Mesh Background */}
        <div className="absolute inset-0 -z-20 overflow-hidden bg-[#e8f4fd] transition-colors duration-500">
          <div className="absolute -inset-[10px] opacity-60">
            <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-gradient-to-br from-blue-300 to-sky-400/80 blur-[130px] animate-blob1" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-gradient-to-br from-indigo-300 to-purple-400/80 blur-[130px] animate-blob2" style={{ animationDelay: '2s' }} />
            <div className="absolute top-[30%] right-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-br from-cyan-300 to-blue-400/80 blur-[110px] animate-blob3" style={{ animationDelay: '4s' }} />
            <div className="absolute bottom-[20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-gradient-to-br from-sky-300 to-indigo-400/80 blur-[110px] animate-blob1" style={{ animationDelay: '6s' }} />
          </div>
        </div>

        {/* Centered Main Login Layout (Stable, always visible, zero jitter, zero scroll) */}
        <div className="flex-1 flex items-center justify-center w-full z-10 py-1 min-h-0 px-4">
          <div 
            className="login-box w-full max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl shadow-[0_20px_50px_rgba(21,101,192,0.14)] border border-white/80 dark:border-slate-800 px-6 py-4 sm:px-7 sm:py-5 space-y-3 animate-fade-in"
            style={{ maxWidth: '468px', width: '100%', margin: '0 auto' }}
          >
            
            {/* Top: Janata Bank Logo & Header — Large matching user specification */}
            <div className="flex items-center justify-center gap-3.5 pt-1">
              <Image
                src="/janata-bank-logo-automation.svg"
                alt="JB Automation Portal Logo"
                width={58}
                height={58}
                priority
                className="shrink-0 object-contain drop-shadow-sm"
              />
              <div className="flex flex-col text-left">
                <span className="font-black text-slate-900 dark:text-slate-100 text-2xl sm:text-[28px] leading-tight tracking-tight font-sans">
                  {isEn ? 'Janata Bank PLC' : 'জনতা ব্যাংক পিএলসি.'}
                </span>
                <span className="text-xs sm:text-[13px] font-extrabold text-[#00A2E8] dark:text-[#38BDF8] uppercase tracking-wider mt-0.5">
                  JANATA BANK PLC
                </span>
              </div>
                <button
                  type="button"
                  onClick={() => setLang(isEn ? 'bn' : 'en')}
                  className="ml-auto px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  title={isEn ? 'Switch to Bangla' : 'Switch to English'}
                >
                  {isEn ? 'বাংলা' : 'EN'}
                </button>
              </div>

            {/* Portal Branding Title & Tags */}
            <div className="text-center space-y-2.5">
              <h2
                style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif' }}
                className="text-[24px] sm:text-[28px] font-extrabold text-primary tracking-tight leading-tight"
              >
                JB Automation Portal
              </h2>

              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                <span className="px-2 py-0.5 bg-primary/10 dark:bg-primary/20 text-primary dark:text-sky-300 text-xs font-extrabold rounded-full border border-primary/20 dark:border-primary/40">Automatic Order &amp; Bill Generator</span>
                <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-full border border-indigo-100 dark:border-indigo-800">Late Sitting</span>
                <span className="px-2 py-0.5 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 text-xs font-bold rounded-full border border-sky-100 dark:border-sky-800">Holiday</span>
                <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-full border border-emerald-100 dark:border-emerald-800">Night Duty</span>
                <span className="px-2 py-0.5 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 text-xs font-bold rounded-full border border-purple-100 dark:border-purple-800">Leave Application</span>
                <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-bold rounded-full border border-amber-100 dark:border-amber-800">Lunch Bill</span>
                <span className="px-2 py-0.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-full border border-rose-100 dark:border-rose-800">Closing Bill</span>
                <span className="px-2 py-0.5 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-bold rounded-full border border-teal-100 dark:border-teal-800">TAZ Committee Form</span>
                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-full border border-slate-200 dark:border-slate-700">Hardware Requisition</span>
              </div>
            </div>

            {/* ============================================================== */}
            {/* LOGIN FORM */}
            {/* ============================================================== */}
            <form onSubmit={(e) => { setIdleTimeoutNotice(false); handleLogin(e); }} className="space-y-3 pt-0.5">
                {idleTimeoutNotice && (
                  <div role="status" className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 rounded-xl flex items-center gap-2 text-xs font-semibold animate-fade-in">
                    <Clock size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{isEn ? 'Your session closed due to prolonged inactivity. Please sign in again.' : 'দীর্ঘক্ষণ নিষ্ক্রিয় থাকার কারণে আপনার সেশনটি স্বয়ংক্রিয়ভাবে বন্ধ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।'}</span>
                  </div>
                )}
                {error && (
                  <div role="alert" className="p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl flex items-center gap-2 text-xs font-semibold animate-shake">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Bank ID Input */}
                <div className="space-y-1 text-left group">
                  <label htmlFor="username-input" className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider px-1">{isEn ? 'Bank ID' : 'ব্যাংক আইডি'}</label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-slate-400 group-focus-within:text-primary transition-colors">
                      <User size={15} />
                    </span>
                    <input 
                      id="username-input"
                      type="text" 
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={isEn ? 'e.g. 026799' : 'যেমন: 026799'}
                      className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-primary focus:ring-4 focus:ring-primary/15 dark:focus:ring-blue-900/30 rounded-xl text-sm font-semibold outline-none transition-all"
                      required
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1 text-left relative font-sans group">
                  <label htmlFor="password-input" className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider px-1">{isEn ? 'Password' : 'পাসওয়ার্ড'}</label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-slate-400 group-focus-within:text-primary transition-colors">
                      <KeyRound size={15} />
                    </span>
                    <input 
                      id="password-input"
                      type={showPassword ? "text" : "password"} 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:border-primary focus:ring-4 focus:ring-primary/15 dark:focus:ring-blue-900/30 rounded-xl text-sm font-semibold outline-none transition-all font-mono"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary focus:outline-none focus:text-primary focus:ring-2 focus:ring-blue-200 rounded-lg p-1 transition-colors cursor-pointer"
                      aria-label={showPassword ? (isEn ? 'Hide password' : 'পাসওয়ার্ড লুকান') : (isEn ? 'Show password' : 'পাসওয়ার্ড দেখান')}
                    >
                      {showPassword ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Login Submit Button */}
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full py-2.5 sm:py-3 bg-primary-700 bg-gradient-to-r from-primary-600 via-primary-700 to-primary-900 hover:from-primary-700 hover:to-primary-600 focus:outline-none focus:ring-4 focus:ring-blue-100 text-white font-bold text-sm tracking-wide rounded-xl transition-all shadow-md shadow-blue-700/10 hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck size={17} />
                      {isEn ? 'Sign In' : 'লগইন'}
                    </>
                  )}
                </button>
              </form>
            </div>
        </div>

        {/* Footer */}
        <footer className="w-full max-w-[468px] mx-auto text-center space-y-0.5 text-slate-500 select-none no-print print:hidden font-sans pb-2 sm:pb-3 z-10 px-4">
          <div className="flex flex-col gap-0.5 text-xs font-bold">
            <PortalFooterText />
          </div>
        </footer>

        {/* CSS Keyframe Animations for Fade-In & Shake */}
        <style>{`
          .login-box {
            max-width: 468px !important;
            width: 100% !important;
            margin-left: auto !important;
            margin-right: auto !important;
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: scale(0.97); }
            to { opacity: 1; transform: scale(1); }
          }
          .animate-fade-in {
            animation: fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20% { transform: translateX(-6px); }
            40% { transform: translateX(6px); }
            60% { transform: translateX(-4px); }
            80% { transform: translateX(4px); }
          }
          @keyframes blob1 {
            0%, 100% { transform: translate(0px, 0px) scale(1); }
            33% { transform: translate(30px, -50px) scale(1.1); }
            66% { transform: translate(-20px, 20px) scale(0.95); }
          }
          @keyframes blob2 {
            0%, 100% { transform: translate(0px, 0px) scale(1); }
            33% { transform: translate(-30px, 40px) scale(0.95); }
            66% { transform: translate(40px, -20px) scale(1.1); }
          }
          @keyframes blob3 {
            0%, 100% { transform: translate(0px, 0px) scale(1); }
            33% { transform: translate(20px, -30px) scale(1.05); }
            66% { transform: translate(-40px, 40px) scale(0.9); }
          }
          .animate-blob1 {
            animation: blob1 18s infinite alternate ease-in-out;
          }
          .animate-blob2 {
            animation: blob2 22s infinite alternate ease-in-out;
          }
          .animate-blob3 {
            animation: blob3 20s infinite alternate ease-in-out;
          }
          .animate-shake {
            animation: shake 0.4s ease-in-out;
          }
        `}</style>
      </div>
    );
  }

  const handleForcePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setForceError('');
    const cleanPass = forceNewPassword.trim();
    if (!cleanPass || cleanPass.length < 6) {
      setForceError(isEn ? 'Password must be at least 6 characters.' : 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    if (cleanPass === '123456') {
      setForceError(isEn ? 'Default password (123456) cannot be used. Please choose a strong password.' : 'ডিফল্ট পাসওয়ার্ড (123456) ব্যবহার করা যাবে না। একটি নতুন শক্তিশালী পাসওয়ার্ড দিন।');
      return;
    }
    if (cleanPass !== forceConfirmPassword.trim()) {
      setForceError(isEn ? 'Both passwords do not match.' : 'উভয় পাসওয়ার্ড হুবহু মিলছে না।');
      return;
    }

    try {
      setForceLoading(true);
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: cleanPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setForceError(data.error || (isEn ? 'Failed to update password.' : 'পাসওয়ার্ড পরিবর্তন করতে ব্যর্থ হয়েছে।'));
      } else {
        if (userProfile) {
          const updated = { ...userProfile, mustChangePassword: false };
          setUserProfile(updated);
          localStorage.setItem('currentUser', JSON.stringify(updated));
          window.dispatchEvent(new Event('user-profile-updated'));
        }
      }
    } catch {
      setForceError(isEn ? 'Failed to reach server. Please check your network.' : 'সার্ভারে যোগাযোগ করতে ব্যর্থ হয়েছে। নেটওয়ার্ক চেক করুন।');
    } finally {
      setForceLoading(false);
    }
  };

  return (
    <AuthGuardContext.Provider value={true}>
      {userProfile?.mustChangePassword && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="force-password-title"
          className="fixed inset-0 z-[9999] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 font-sans select-none animate-fade-in"
        >
          <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-2xl shadow-2xl max-w-md w-full p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-inner">
              <KeyRound size={28} />
            </div>

            <div className="space-y-1.5">
              <h3 id="force-password-title" className="text-lg font-black text-slate-900 dark:text-slate-100">
                {isEn ? 'Password Change Required' : 'পাসওয়ার্ড পরিবর্তন আবশ্যক'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {isEn ? 'Your account currently uses the initial default password. For banking security, please set a new password before continuing.' : 'আপনার অ্যাকাউন্টে বর্তমানে সিস্টেমের প্রাথমিক ডিফল্ট পাসওয়ার্ড সংরক্ষিত রয়েছে। ব্যাংকিং নিরাপত্তা বজায় রাখতে পোর্টালে কাজের পূর্বে অবিলম্বে একটি নতুন পাসওয়ার্ড সেট করুন।'}
              </p>
            </div>

            {forceError && (
              <div role="alert" className="p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl flex items-center gap-2 text-xs font-semibold text-left animate-shake">
                <AlertCircle size={15} className="shrink-0" />
                <span>{forceError}</span>
              </div>
            )}

            <form onSubmit={handleForcePasswordChange} className="space-y-3 pt-1 text-left">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider px-1">
                  {isEn ? 'New Password' : 'নতুন পাসওয়ার্ড'}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-slate-400">
                    <KeyRound size={15} />
                  </span>
                  <input
                    type={forceShowPassword ? 'text' : 'password'}
                    value={forceNewPassword}
                    onChange={(e) => setForceNewPassword(e.target.value)}
                    placeholder={isEn ? 'At least 6 characters' : 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড'}
                    className="w-full pl-10 pr-10 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-xl text-sm font-semibold outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 font-mono"
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setForceShowPassword(!forceShowPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {forceShowPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider px-1">
                  {isEn ? 'Confirm New Password' : 'নতুন পাসওয়ার্ড নিশ্চিত করুন'}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-slate-400">
                    <KeyRound size={15} />
                  </span>
                  <input
                    type={forceShowPassword ? 'text' : 'password'}
                    value={forceConfirmPassword}
                    onChange={(e) => setForceConfirmPassword(e.target.value)}
                    placeholder={isEn ? 'Re-enter password' : 'পাসওয়ার্ডটি আবার লিখুন'}
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-xl text-sm font-semibold outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 font-mono"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={forceLoading}
                className="w-full mt-2 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {forceLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <ShieldCheck size={16} />
                    <span>{isEn ? 'Save Password & Continue' : 'পাসওয়ার্ড সংরক্ষণ ও এগিয়ে যান'}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
      {children}
    </AuthGuardContext.Provider>
  );
}
