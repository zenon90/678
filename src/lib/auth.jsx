import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext({
  user: null,
  staff: false,
  loading: true,
  accounts: [],
  refresh: async () => {},
  logout: async () => {},
  setUser: () => {}
});

const ACCOUNTS_KEY = 'zenon_accounts';

function readAccounts() {
  try {
    const list = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
    return Array.isArray(list) ? list.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function writeAccounts(list) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list.slice(0, 8)));
  } catch {
    /* ignore */
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [staff, setStaff] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState(readAccounts);

  const remember = useCallback((account) => {
    if (!account?.username) return;
    setAccounts((prev) => {
      const next = [
        { username: account.username, name: account.name, avatar: account.avatar || '', email: account.email || '' },
        ...prev.filter((a) => a.username !== account.username)
      ].slice(0, 8);
      writeAccounts(next);
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await api('/auth/me');
      setUser(res.user);
      setStaff(Boolean(res.staff));
      if (res.user) remember(res.user);
    } catch {
      setUser(null);
      setStaff(false);
    } finally {
      setLoading(false);
    }
  }, [remember]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setUser(null);
    setStaff(false);
  }, []);

  const value = useMemo(
    () => ({ user, staff, loading, accounts, refresh, logout, setUser, setStaff }),
    [user, staff, loading, accounts, refresh, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
