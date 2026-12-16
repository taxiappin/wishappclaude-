// Storage can be blocked (sandboxed previews, private modes): never let that crash the app.
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };
import { useEffect, useState } from 'react';

const KEY = 'wishapp-theme'; // light | dark | system
const mq = () => window.matchMedia('(prefers-color-scheme: dark)');
export const getTheme = () => store.get(KEY) || 'system';
export function applyTheme(t) { document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && mq().matches)); }
export function useTheme() {
  const [theme, set] = useState(getTheme);
  useEffect(() => {
    applyTheme(theme); store.set(KEY, theme);
    if (theme !== 'system') return undefined;
    const m = mq(); const f = () => applyTheme('system'); m.addEventListener('change', f); return () => m.removeEventListener('change', f);
  }, [theme]);
  return [theme, set];
}
