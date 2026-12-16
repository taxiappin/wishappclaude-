// Storage can be blocked (sandboxed previews, private modes): never let that crash the app.
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } } };
const KEY = 'wishapp-theme';
export const getTheme = () => store.get(KEY) || 'system';
export function applyTheme(t = getTheme()) {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#12162a' : '#0b4dff');
}
export function setTheme(t) { store.set(KEY, t); applyTheme(t); }
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => getTheme() === 'system' && applyTheme());
