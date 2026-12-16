import { useEffect, useState } from 'react';

/** Tracks a CSS media query so layout code can switch between phone, tablet and desktop behaviour. */
export function useMedia(query) {
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => { const m = matchMedia(query); const f = () => setOn(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [query]);
  return on;
}
