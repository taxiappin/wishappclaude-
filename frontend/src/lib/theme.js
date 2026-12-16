import { useEffect, useState } from 'react';

const KEY = 'wishapp-theme'; // light | dark | system
const mq = () => window.matchMedia('(prefers-color-scheme: dark)');
export const getTheme = () => localStorage.getItem(KEY) || 'system';
export function applyTheme(t) { document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && mq().matches)); }
export function useTheme() {
  const [theme, set] = useState(getTheme);
  useEffect(() => {
    applyTheme(theme); localStorage.setItem(KEY, theme);
    if (theme !== 'system') return undefined;
    const m = mq(); const f = () => applyTheme('system'); m.addEventListener('change', f); return () => m.removeEventListener('change', f);
  }, [theme]);
  return [theme, set];
}
