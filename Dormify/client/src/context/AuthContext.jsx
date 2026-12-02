import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { auth } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('dormify_token');
    localStorage.removeItem('dormify_user');
  }, []);

  const login = useCallback((newToken, userData) => {
    setToken(newToken);
    setUser(userData);
    localStorage.setItem('dormify_token', newToken);
    localStorage.setItem('dormify_user', JSON.stringify(userData));
  }, []);

  // Validate token and synchronize fresh user profile with backend
  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('dormify_token');
    if (!storedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await auth.getMe();
      const rawUser = res.data?.user || res.data?.data || res.data;
      const residentDoc = res.data?.resident;
      const isPendingResident =
        rawUser?.role === 'resident' &&
        (!residentDoc || residentDoc.status === 'pending' || !residentDoc.roomId);
      const freshUser = rawUser
        ? {
            ...rawUser,
            resident: residentDoc,
            isPending: Boolean(isPendingResident),
          }
        : null;

      if (!freshUser || freshUser.isActive === false) {
        logout();
        sessionStorage.setItem(
          'dormify_auth_message',
          'Your account is deactivated or inactive. Please contact the administrator.'
        );
        return null;
      }

      setToken(storedToken);
      setUser(freshUser);
      localStorage.setItem('dormify_user', JSON.stringify(freshUser));
      return freshUser;
    } catch (err) {
      console.warn('[Auth] Token validation failed:', err.response?.data?.message || err.message);
      
      const currentPath = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '';
      logout();

      sessionStorage.setItem(
        'dormify_auth_message',
        'Your session has expired or is invalid. Please sign in again.'
      );

      if (
        typeof window !== 'undefined' &&
        window.location.pathname !== '/login' &&
        window.location.pathname !== '/' &&
        window.location.pathname !== '/register'
      ) {
        sessionStorage.setItem('dormify_redirect_after_login', currentPath);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const isAdmin = user?.role === 'admin';
  const isResident = user?.role === 'resident';
  const isStaff = user?.role === 'staff';

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    refreshUser,
    isAdmin,
    isResident,
    isStaff,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
