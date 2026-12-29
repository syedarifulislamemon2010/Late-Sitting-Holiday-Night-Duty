'use client';
import logger from '@/lib/logger';

import React, { createContext, useContext, useState, useEffect } from 'react';

export interface UserCell {
  id: number;
  name: string;
}

export interface UserProfile {
  id: number;
  name: string;
  nameEn?: string | null;
  username: string;
  role: 'ADMIN' | 'USER' | 'EMPLOYEE';
  mobile?: string | null;
  cells?: UserCell[];
  primaryCellId?: number | null;
  cellDuties?: Record<string, string>;
  isInchargeOrAdditional?: boolean;
  mustChangePassword?: boolean;
}

interface ProfileContextType {
  currentUser: UserProfile | null;
  loading: boolean;
  refetchProfile: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType>({
  currentUser: null,
  loading: true,
  refetchProfile: async () => {},
});

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/profile', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          if (typeof window !== 'undefined') {
            const serialized = JSON.stringify(data.user);
            if (localStorage.getItem('currentUser') !== serialized) {
              localStorage.setItem('currentUser', serialized);
              window.dispatchEvent(new Event('user-profile-updated'));
            }
          }
        } else {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
    } catch {
      logger.warn('Profile fetch failed (transient network error)');
      setCurrentUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();

    const syncFromStorage = (e: Event) => {
      if (typeof StorageEvent !== 'undefined' && e instanceof StorageEvent) {
        if (e.key === 'auth_logout_sync' && e.newValue) {
          setCurrentUser(null);
          return;
        }
        if (e.key !== null && e.key !== 'currentUser') return;
      }
      const stored = localStorage.getItem('currentUser');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setCurrentUser((prev) => (JSON.stringify(prev) === stored ? prev : parsed));
        } catch {}
      } else {
        setCurrentUser(null);
      }
    };

    window.addEventListener('user-profile-updated', syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener('user-profile-updated', syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  return (
    <ProfileContext.Provider value={{ currentUser, loading, refetchProfile: fetchProfile }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  return useContext(ProfileContext);
}
