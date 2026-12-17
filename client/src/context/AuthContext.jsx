import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const hydrateUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.getMe();
      setUser(data.user);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateUser();
  }, [hydrateUser]);

  const login = async (credentials) => {
    const data = await api.login(credentials);
    setStoredToken(data.token);
    setUser(data.user);
    toast.success(`Welcome back, ${data.user.name}!`);
    return data.user;
  };

  const signup = async (payload) => {
    const data = await api.signup(payload);
    setStoredToken(data.token);
    setUser(data.user);
    toast.success('Account created! Welcome to Evénto.');
    return data.user;
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Stateless JWT signout succeeds locally even if network fails
    }
    setStoredToken(null);
    setUser(null);
    toast.info('You have been signed out.');
  };

  const updateLocalUser = (nextUser) => {
    setUser(nextUser);
  };

  const isWishlisted = useCallback(
    (eventId) => {
      if (!user?.wishlist || !eventId) return false;
      return user.wishlist.some((id) => String(id?._id || id) === String(eventId));
    },
    [user]
  );

  const toggleWishlist = async (eventId) => {
    if (!user) {
      toast.info('Please sign in to save events to your wishlist.');
      return null;
    }
    const data = await api.toggleWishlist(eventId);
    setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
    toast.success(data.message);
    return data.wishlisted;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        signup,
        logout,
        refreshUser: hydrateUser,
        updateLocalUser,
        isWishlisted,
        toggleWishlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
