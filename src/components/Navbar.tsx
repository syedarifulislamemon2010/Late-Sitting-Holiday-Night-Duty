'use client';
import logger from '@/lib/logger';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { 
  Settings,
  LogOut,
  Search,
  Sun,
  Moon,
  Languages
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from 'next-themes';

import NotificationCenter from '@/components/NotificationCenter';

interface UserSession {
  id: number;
  name: string;
  nameEn?: string | null;
  username: string;
  role: 'ADMIN' | 'USER' | 'EMPLOYEE';
  cells: { id: number; name: string }[];
}

export default function Navbar() {
  const { lang, toggleLang } = useLanguage();
  const isEn = lang === 'en';
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const [themeMounted, setThemeMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load user from localStorage (filtered & deduplicated to avoid multi-tab render storms)
  useEffect(() => {
    let lastRaw: string | null = null;
    const loadUser = (e?: Event) => {
      if (e && typeof StorageEvent !== 'undefined' && e instanceof StorageEvent) {
        if (e.key === 'auth_logout_sync' && e.newValue) {
          lastRaw = null;
          setCurrentUser(null);
          return;
        }
        if (e.key !== null && e.key !== 'currentUser') return;
      }
      const stored = localStorage.getItem('currentUser');
      if (stored === lastRaw && e) return;
      lastRaw = stored;
      if (stored) {
        try {
          setCurrentUser(JSON.parse(stored));
        } catch {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
    };
    
    loadUser();
    window.addEventListener('user-profile-updated', loadUser);
    window.addEventListener('storage', loadUser);
    return () => {
      window.removeEventListener('user-profile-updated', loadUser);
      window.removeEventListener('storage', loadUser);
    };
  }, []);

  // Instantaneous Theme Sync via next-themes
  useEffect(() => {
    setThemeMounted(true);
  }, []);

  const isDark = themeMounted ? resolvedTheme === 'dark' : false;

  const toggleTheme = () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    const nextTheme = isCurrentlyDark ? 'light' : 'dark';
    // Instant DOM class toggle in 0 nanoseconds (zero transition lag)
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    setTheme(nextTheme);
  };

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      localStorage.setItem('auth_logout_sync', String(Date.now()));
      await signOut({ redirect: false });
      localStorage.removeItem('currentUser');
      localStorage.removeItem('last_user_activity');
      window.location.href = '/login';
    } catch (err) {
      logger.error('Logout error:', err);
    }
  };

  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname === '/') return;
    const routeMap: Record<string, string> = {
      '/roster': isEn ? 'Duty Roster' : 'ডিউটি রোস্টার',
      '/billing': isEn ? 'Bill Preparation' : 'বিল ও ভাতার বিবরণী',
      '/leave': isEn ? 'Leave Applications' : 'ছুটির আবেদন',
      '/hardware-requisition': isEn ? 'Hardware Requisition' : 'হার্ডওয়্যার রিকুইজিশন',
      '/employees': isEn ? 'Employees' : 'কর্মকর্তাবৃন্দ',
      '/audit': isEn ? 'Audit Log' : 'অডিট লগ',
      '/users': isEn ? 'Settings' : 'সেটিংস',
      '/documents': isEn ? 'Archive' : 'আর্কাইভ',
      '/trash': isEn ? 'Recycle Bin' : 'রিসাইকেল বিন',
      '/lunch-bill': isEn ? 'Lunch Bill Sheet' : 'লাঞ্চ বিল শিট',
      '/closing-bill': isEn ? 'Closing Bill Sheet' : 'ক্লোজিং বিল শিট',
      '/training-bill': isEn ? 'Training Bill Form' : 'ট্রেইনিং বিল ফরম'
    };
    const cleanPath = '/' + pathname.replace(/^\//, '').split('/')[0];
    const title = routeMap[cleanPath];
    if (title) {
      const stored = localStorage.getItem('recentModules');
      let list: { title: string; url: string }[] = [];
      if (stored) {
        try {
          list = JSON.parse(stored);
        } catch {}
      }
      list = list.filter(item => item.url !== pathname);
      list.unshift({ title, url: pathname });
      list = list.slice(0, 4);
      localStorage.setItem('recentModules', JSON.stringify(list));
      window.dispatchEvent(new Event('storage'));
    }
  }, [pathname]);

  const getBreadcrumbs = () => {
    const cleanPath = pathname.replace(/^\//, '').split('/')[0];
    if (pathname === '/' || cleanPath === 'dashboard' || cleanPath === '') {
      return (
        <Link href="/dashboard" className="text-slate-800 dark:text-slate-200 font-bold text-sm sm:text-base hover:text-primary transition-colors" style={{ letterSpacing: 'normal' }}>
          {isEn ? 'Dashboard' : 'ড্যাশবোর্ড'}
        </Link>
      );
    }

    const routeMap: Record<string, { section: string; title: string; sectionUrl: string }> = {
      'analytics': { section: isEn ? 'Overview' : 'মূল মেনু', title: isEn ? 'Analytics' : 'অ্যানালিটিক্স', sectionUrl: '/dashboard' },
      'cells': { section: isEn ? 'Administration' : 'প্রশাসনিক কার্যক্রম', title: isEn ? 'Cells' : 'সেলসমূহ', sectionUrl: '/cells' },
      'executive': { section: isEn ? 'Administration' : 'প্রশাসনিক কার্যক্রম', title: isEn ? 'Executive Panel' : 'নির্বাহী প্যানেল', sectionUrl: '/employees' },
      'audit': { section: isEn ? 'Administration' : 'প্রশাসনিক কার্যক্রম', title: isEn ? 'Audit Log' : 'অডিট লগ', sectionUrl: '/employees' },
      'backup': { section: isEn ? 'Administration' : 'প্রশাসনিক কার্যক্রম', title: isEn ? 'Backup & Restore' : 'ব্যাকআপ ও পুনরুদ্ধার', sectionUrl: '/backup' },
      'employees': { section: isEn ? 'Administration' : 'প্রশাসনিক কার্যক্রম', title: isEn ? 'Employees' : 'কর্মকর্তাবৃন্দ', sectionUrl: '/employees' },
      'roster': { section: isEn ? 'Duty & Billing' : 'প্রশাসনিক কার্যক্রম', title: isEn ? 'Duty Orders & Roster' : 'অফিস আদেশ ও ডিউটি রোস্টার', sectionUrl: '/roster' },
      'billing': { section: isEn ? 'Duty & Billing' : 'বিল ও ভাতাসমূহ', title: isEn ? 'Bill Preparation' : 'বিল ও ভাতার বিবরণী', sectionUrl: '/billing' },
      'lunch-bill': { section: isEn ? 'Allowance Sheets' : 'বিল ও ভাতাসমূহ', title: isEn ? 'Lunch Bill Sheet' : 'লাঞ্চ বিল শিট', sectionUrl: '/lunch-bill' },
      'closing-bill': { section: isEn ? 'Allowance Sheets' : 'বিল ও ভাতাসমূহ', title: isEn ? 'Closing Bill Sheet' : 'ক্লোজিং বিল শিট', sectionUrl: '/closing-bill' },
      'leave': { section: isEn ? 'Applications' : 'আবেদনপত্র', title: isEn ? 'Leave Applications' : 'ছুটির আবেদন', sectionUrl: '/leave' },
      'hardware-requisition': { section: isEn ? 'Applications' : 'আবেদনপত্র', title: isEn ? 'Hardware Requisition' : 'হার্ডওয়্যার রিকুইজিশন', sectionUrl: '/hardware-requisition' },
      'taz-committee-form': { section: isEn ? 'Forms' : 'ফরম ও রিকুইজিশন', title: isEn ? 'TAZ Committee Form' : 'TAZ কমিটি ফরম', sectionUrl: '/taz-committee-form' },
      'training-bill': { section: isEn ? 'Forms' : 'ফরম ও রিকুইজিশন', title: isEn ? 'Training Bill Form' : 'ট্রেইনিং বিল ফরম', sectionUrl: '/training-bill' },
      'documents': { section: isEn ? 'Archive & Help' : 'অন্যান্য', title: isEn ? 'Documents Archive' : 'আর্কাইভ', sectionUrl: '/documents' },
      'trash': { section: isEn ? 'Archive & Help' : 'অন্যান্য', title: isEn ? 'Recycle Bin' : 'রিসাইকেল বিন', sectionUrl: '/trash' },
      'help': { section: isEn ? 'Archive & Help' : 'অন্যান্য', title: isEn ? 'Help & Guide' : 'সাহায্য ও নির্দেশিকা', sectionUrl: '/help' },
      'my-portal': { section: isEn ? 'Portal' : 'আমার পোর্টাল', title: isEn ? 'My Portal' : 'আমার পোর্টাল', sectionUrl: '/my-portal' },
      'users': { section: isEn ? 'Settings' : 'সেটিংস', title: isEn ? 'User Settings' : 'ব্যবহারকারী সেটিংস', sectionUrl: '/users' }
    };

    const item = routeMap[cleanPath];

    if (!item) {
      return (
        <span className="text-slate-800 dark:text-slate-200 font-bold text-xs sm:text-sm" style={{ letterSpacing: 'normal' }}>
          JB Automation Portal
        </span>
      );
    }

    return (
      <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 select-none min-w-0 truncate">
        <Link 
          href={item.sectionUrl || '#'} 
          className="hidden sm:inline hover:text-primary transition-colors shrink-0" 
          style={{ letterSpacing: 'normal' }}
        >
          {item.section}
        </Link>
        <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
        <Link 
          href={pathname} 
          className="text-slate-800 dark:text-slate-200 font-bold hover:text-primary transition-colors truncate" 
          style={{ letterSpacing: 'normal' }}
        >
          {item.title}
        </Link>
      </div>
    );
  };

  const bnDisplayName = (currentUser?.name || '').replace(/^(জনাব|জনাবা)\s+/, '').trim();
  const enDisplayName = (currentUser?.nameEn || '').trim();
  const userDisplayName = lang === 'en' && enDisplayName ? enDisplayName : (bnDisplayName || enDisplayName);
  const secondaryDisplayName =
    lang === 'en'
      ? (bnDisplayName && bnDisplayName !== userDisplayName ? bnDisplayName : '')
      : (enDisplayName && enDisplayName !== userDisplayName ? enDisplayName : '');

  return (
    <header role="banner" className="no-print relative lg:sticky lg:top-0 z-30 lg:z-40 w-full bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 shadow-xs flex items-center justify-between px-2.5 sm:px-4 h-14 font-sans select-none gap-2">
      {/* Left section: Breadcrumbs */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
        {getBreadcrumbs()}
      </div>

      {/* Center section: Search Trigger Button */}
      <div className="hidden md:flex items-center flex-1 max-w-[180px] lg:max-w-xs justify-center mx-1 lg:mx-4">
        <button 
          type="button"
          aria-label={isEn ? 'Open Search or Command Palette (Ctrl + K)' : 'সার্চ বা কমান্ড প্যালেট খুলুন (Ctrl + K)'}
          onClick={() => {
            const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
            window.dispatchEvent(event);
          }}
          className="w-full flex items-center justify-between px-3 py-1.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 transition-all cursor-pointer text-xs"
        >
          <div className="flex items-center gap-2">
            <Search size={14} className="text-slate-400 dark:text-slate-500" />
            <span className="font-semibold text-xs text-slate-550 dark:text-slate-400">{isEn ? 'Search...' : 'সার্চ করুন...'}</span>
          </div>
          <span className="px-1.5 py-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md font-sans text-xs font-bold shadow-xs">Ctrl + K</span>
        </button>
      </div>

      {/* Right section: Corporate Profile Avatar & Control Buttons */}
      <div className="flex items-center gap-1 sm:gap-2 justify-end shrink-0">
        {/* Language Switcher Toggle Button */}
        <button 
          type="button"
          onClick={toggleLang}
          aria-label={lang === 'bn' ? 'ভাষা ইংরেজিতে পরিবর্তন করুন (Switch to English)' : 'ভাষা বাংলায় পরিবর্তন করুন'}
          className="px-2 py-1.5 sm:px-2.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold text-xs transition-all cursor-pointer shadow-xs flex items-center gap-1"
          title={lang === 'bn' ? "Switch to English" : "বাংলায় সুইচ করুন"}
        >
          <Languages size={14} className="text-indigo-600 dark:text-indigo-400" />
          <span className="font-mono text-xs uppercase tracking-wider">{lang === 'bn' ? 'BN' : 'EN'}</span>
        </button>

        {/* Notification Center Bell Component */}
        <NotificationCenter />

        {/* Theme Toggle Button */}
        <button 
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? (isEn ? 'Switch to light mode' : 'লাইট মোডে পরিবর্তন করুন') : (isEn ? 'Switch to dark mode' : 'ডার্ক মোডে পরিবর্তন করুন')}
          aria-pressed={isDark}
          className="p-1.5 sm:p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-all cursor-pointer shadow-xs flex items-center justify-center"
          title={isDark ? (isEn ? "Light Mode" : "লাইট মোড") : (isEn ? "Dark Mode" : "ডার্ক মোড")}
        >
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            aria-haspopup="true"
            aria-expanded={isDropdownOpen ? 'true' : 'false'}
            aria-label="User menu"
            className="flex items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer border border-slate-100 dark:border-slate-800/80 shadow-xs"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50/80 dark:bg-blue-950/20 flex items-center justify-center overflow-hidden shrink-0 border border-blue-100 dark:border-blue-900/30">
              <Image src="/janata-bank-logo-automation.svg" alt="JB Automation Portal Avatar" width={24} height={24} className="object-contain" />
            </div>
            <span className="hidden md:inline text-xs font-bold text-slate-700 dark:text-slate-200 max-w-[200px] lg:max-w-[280px] truncate">{userDisplayName}</span>
          </button>

          {/* Premium Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl p-4 text-slate-800 dark:text-slate-100 animate-in fade-in slide-in-from-top-4 duration-200 z-50">
              {/* Dropdown Profile Header */}
              <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50/80 dark:bg-blue-950/20 flex items-center justify-center overflow-hidden shrink-0 border border-blue-100 dark:border-blue-900/30">
                  <Image src="/janata-bank-logo-automation.svg" alt="JB Automation Portal Avatar" width={34} height={34} className="object-contain" />
                </div>
                <div className="leading-tight flex-1 min-w-0">
                  <h4 className="font-extrabold text-slate-900 dark:text-slate-50 text-sm whitespace-normal break-words">{userDisplayName}</h4>
                  {secondaryDisplayName && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">{secondaryDisplayName}</p>
                  )}
                  <p className="text-xs text-slate-400 font-semibold truncate mt-0.5">
                    {currentUser?.role === 'ADMIN' ? (isEn ? 'System Administrator' : 'সিস্টেম অ্যাডমিনিস্ট্রেটর') : currentUser?.role === 'EMPLOYEE' ? (isEn ? 'Officer' : 'কর্মকর্তা') : (isEn ? 'Departmental User' : 'ডিপার্টমেন্টাল ইউজার')}
                  </p>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-1">
                {/* Settings */}
                <Link
                  href="/users"
                  onClick={() => setIsDropdownOpen(false)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer text-sm font-semibold"
                >
                  <Settings size={16} className="text-slate-500" />
                  <span>{isEn ? 'Settings' : 'সেটিংস'}</span>
                </Link>

                {/* Log out */}
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400 transition-colors text-left cursor-pointer text-sm font-semibold border-t border-dashed border-slate-100 dark:border-slate-800 pt-3 mt-2"
                >
                  <LogOut size={16} />
                  <span>{isEn ? 'Log Out' : 'লগ আউট'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
