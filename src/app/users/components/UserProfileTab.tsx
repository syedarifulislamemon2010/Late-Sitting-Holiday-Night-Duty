'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { UserCheck, Shield, Key, Save, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { UserProfile } from '@/context/ProfileContext';
import { useLanguage } from '@/context/LanguageContext';

interface UserProfileTabProps {
  currentUser: UserProfile | null | undefined;
  profileName: string;
  setProfileName: (v: string) => void;
  profileNameEn: string;
  setProfileNameEn: (v: string) => void;
  profilePrimaryScript: 'bn' | 'en';
  profileMobile: string;
  setProfileMobile: (v: string) => void;
  newPassword: string;
  setNewPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  profileError: string;
  profileSuccess: string;
  updatingProfile: boolean;
  onUpdateProfile: (e: React.FormEvent) => void;
}

export default function UserProfileTab({
  currentUser,
  profileName,
  setProfileName,
  profileNameEn,
  setProfileNameEn,
  profilePrimaryScript,
  profileMobile,
  setProfileMobile,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  profileError,
  profileSuccess,
  updatingProfile,
  onUpdateProfile
}: UserProfileTabProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const isEnPrimary = profilePrimaryScript === 'en';

  const banglaField = (
    <div key="profile-bn-name">
      <label className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
        <span>{isEn ? 'Name in Bangla' : 'বাংলা নাম (Name in Bangla)'}{!isEnPrimary ? '*' : ''}</span>
        {isEnPrimary && (
          <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
            {isEn ? 'Extra Field (Bangla)' : 'অতিরিক্ত ফিল্ড (বাংলা)'}
          </span>
        )}
      </label>
      <input
        type="text"
        required={!profileNameEn.trim()}
        value={profileName}
        onChange={e => setProfileName(e.target.value)}
        placeholder="যেমন: জনাব দেবাশীষ কুমার দে"
        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500"
      />
    </div>
  );

  const englishField = (
    <div key="profile-en-name">
      <label className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
        <span>{isEn ? 'Name in English' : 'ইংরেজি নাম (Name in English)'}{isEnPrimary ? '*' : ''}</span>
        {!isEnPrimary && (
          <span className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-xs font-bold border border-sky-200 dark:border-sky-800">
            {isEn ? 'Extra Field (English)' : 'অতিরিক্ত ফিল্ড (English)'}
          </span>
        )}
      </label>
      <input
        type="text"
        required={!profileName.trim()}
        value={profileNameEn}
        onChange={e => setProfileNameEn(e.target.value)}
        placeholder="e.g. Debashish Kumar Dey"
        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500"
      />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {profileSuccess && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-2xl flex items-center gap-2.5 shadow-sm text-xs font-semibold animate-in fade-in duration-200">
          <CheckCircle size={16} className="text-emerald-600 shrink-0" />
          <span>{profileSuccess}</span>
        </div>
      )}

      {profileError && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 rounded-2xl flex items-center gap-2.5 shadow-sm text-xs font-semibold animate-in fade-in duration-200">
          <AlertCircle size={16} className="text-rose-600 shrink-0" />
          <span>{profileError}</span>
        </div>
      )}

      <Card className="p-6">
        <form onSubmit={onUpdateProfile} className="space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-2xl">
              <UserCheck size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">{isEn ? 'My Profile Settings' : 'আমার প্রোফাইল সেটিংস'}</h3>
              <p className="text-xs text-slate-500 font-medium">{isEn ? 'Update personal information and password' : 'ব্যক্তিগত তথ্য ও পাসওয়ার্ড পরিবর্তন করুন'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {isEn ? 'Username (Bank ID)' : 'ব্যবহারকারীর ইউজারনেম (লগইন আইডি)'}
              </label>
              <input
                type="text"
                disabled
                value={currentUser?.username || ''}
                className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {isEn ? 'User Role' : 'ব্যবহারকারীর ভূমিকা (Role)'}
              </label>
              <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300">
                <Shield size={14} className="text-indigo-600" />
                <span>{currentUser?.role === 'ADMIN' ? (isEn ? 'System Administrator' : 'সিস্টেম অ্যাডমিনিস্ট্রেটর') : (isEn ? 'Standard User' : 'সাধারণ ব্যবহারকারী')}</span>
              </div>
            </div>

            {isEnPrimary ? (
              <>
                {englishField}
                {banglaField}
              </>
            ) : (
              <>
                {banglaField}
                {englishField}
              </>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {isEn ? 'Mobile Number' : 'মোবাইল নম্বর (Mobile No.)'}
              </label>
              <input
                type="text"
                value={profileMobile}
                onChange={e => setProfileMobile(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Password Update Section */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              <Key size={14} />
              <span>{isEn ? 'Change Password (Optional)' : 'পাসওয়ার্ড পরিবর্তন (ঐচ্ছিক)'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isEn ? 'New Password' : 'নতুন পাসওয়ার্ড (New Password)'}
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder={isEn ? 'Leave blank to keep unchanged' : 'অপরিবর্তিত রাখতে খালি রাখুন'}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isEn ? 'Confirm New Password' : 'নতুন পাসওয়ার্ড নিশ্চিত করুন'}
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder={isEn ? 'Re-enter new password' : 'পাসওয়ার্ড পুনরায় লিখুন'}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="submit"
              disabled={updatingProfile}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-sm cursor-pointer"
            >
              {updatingProfile ? (
                <Loader2 size={16} className="animate-spin mr-1.5" />
              ) : (
                <Save size={16} className="mr-1.5" />
              )}
              {isEn ? 'Save Profile' : 'প্রোফাইল সংরক্ষণ করুন'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
