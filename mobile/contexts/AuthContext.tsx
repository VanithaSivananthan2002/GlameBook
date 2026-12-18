import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { registerForPushNotificationsAsync } from '../hooks/usePushNotifications';
import { api } from '../services/api';
import { ArtistProfile, User } from '../types';

interface AuthContextValue {
  user: User | null;
  artistProfile: ArtistProfile | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'glambook_token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [artistProfile, setArtistProfile] = useState<ArtistProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const savedToken = await AsyncStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        setUser(null);
        setArtistProfile(null);
        setToken(null);
        return;
      }
      setToken(savedToken);
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      setArtistProfile(res.data.data.artistProfile || null);
      registerForPushNotificationsAsync().catch(() => undefined);
    } catch {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setArtistProfile(null);
      setToken(null);
    }
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken, user: loggedUser, artistProfile: profile } = res.data.data;
    await AsyncStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(loggedUser);
    setArtistProfile(profile || null);
    registerForPushNotificationsAsync().catch(() => undefined);
    return loggedUser;
  };

  const register = async (payload: Record<string, unknown>): Promise<User> => {
    const res = await api.post('/auth/register', payload);
    const { token: newToken, user: createdUser, artistProfile: profile } = res.data.data;
    await AsyncStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(createdUser);
    setArtistProfile(profile || null);
    registerForPushNotificationsAsync().catch(() => undefined);
    return createdUser;
  };

  const logout = async () => {
    await AsyncStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setArtistProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        artistProfile,
        token,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
