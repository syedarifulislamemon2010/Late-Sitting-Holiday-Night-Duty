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
      const res = await fetch('/api/profile');
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          if (typeof window !== 'undefined') {
            localStorage.setItem('currentUser', JSON.stringify(data.user));
            window.dispatchEvent(new Event('storage'));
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
    // No polling — AuthGuard handles session verification
    // Use refetchProfile() to manually refresh when needed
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
