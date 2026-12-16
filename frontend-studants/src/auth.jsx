import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = loading, null = signed out
  useEffect(() => { api.get('/auth/me').then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);
  const login = useCallback(async (email, password) => setUser((await api.post('/auth/login', { email, password })).user), []);
  const register = useCallback(async (f) => setUser((await api.post('/auth/register', f)).user), []);
  const logout = useCallback(async () => { await api.post('/auth/logout'); setUser(null); }, []);
  return <Ctx.Provider value={{ user, setUser, login, register, logout }}>{children}</Ctx.Provider>;
}

/** Subscribes to realtime events pushed by the server. */
export function useRealtime(onEvent) {
  useEffect(() => {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onmessage = (e) => { try { onEvent(JSON.parse(e.data)); } catch { /* ignore */ } };
    return () => ws.close();
  }, [onEvent]);
}
