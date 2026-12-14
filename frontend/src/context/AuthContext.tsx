import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../api/client';

interface AuthContextValue {
  user: any | null;
  profile: any | null;
  loading: boolean;
  darkMode: boolean;
  largeText: boolean;
  refreshProfile: () => Promise<void>;
  loginWithToken: (token: string, userObj: any) => Promise<void>;
  switchDemoUser: (demoKey: string) => Promise<void>;
  logout: () => void;
  toggleDarkMode: () => Promise<void>;
  toggleLargeText: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('undo_dark') === 'true');
  const [largeText, setLargeText] = useState<boolean>(() => localStorage.getItem('undo_large_text') === 'true');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('undo_dark', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', largeText);
    localStorage.setItem('undo_large_text', String(largeText));
  }, [largeText]);

  const refreshProfile = useCallback(async () => {
    if (!getStoredToken()) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }
    try {
      const [meRes, profRes] = await Promise.all([api.me(), api.getProfile()]);
      setUser(meRes);
      setProfile(profRes);
      if (typeof profRes.dark_mode === 'boolean') setDarkMode(profRes.dark_mode);
      if (typeof profRes.large_text_mode === 'boolean') setLargeText(profRes.large_text_mode);
    } catch {
      setStoredToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const loginWithToken = async (token: string, userObj: any) => {
    setStoredToken(token);
    setUser(userObj);
    const profRes = await api.getProfile();
    setProfile(profRes);
    if (typeof profRes.dark_mode === 'boolean') setDarkMode(profRes.dark_mode);
    if (typeof profRes.large_text_mode === 'boolean') setLargeText(profRes.large_text_mode);
  };

  const switchDemoUser = async (demoKey: string) => {
    const res = await api.demoLogin(demoKey);
    await loginWithToken(res.access_token, res.user);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setProfile(null);
  };

  const toggleDarkMode = async () => {
    const next = !darkMode;
    setDarkMode(next);
    if (getStoredToken()) {
      try {
        await api.updateProfile({ dark_mode: next, change_reason: 'Toggled dark mode' });
      } catch {
        // ignore if offline
      }
    }
  };

  const toggleLargeText = async () => {
    const next = !largeText;
    setLargeText(next);
    if (getStoredToken()) {
      try {
        await api.updateProfile({ large_text_mode: next, change_reason: 'Toggled accessible text size' });
      } catch {
        // ignore
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        darkMode,
        largeText,
        refreshProfile,
        loginWithToken,
        switchDemoUser,
        logout,
        toggleDarkMode,
        toggleLargeText,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
