import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';

/** Asks the browser for GPS and saves it to the profile. */
export function useLocate() {
  const { setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const locate = () => new Promise((resolve) => {
    if (!navigator.geolocation) { setError('Geolocation not supported'); return resolve(null); }
    setBusy(true); setError('');
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const { user } = await api.patch('/users/me', { lat: pos.coords.latitude, lng: pos.coords.longitude });
        setUser(user); resolve(user);
      } catch (e) { setError(e.message); resolve(null); } finally { setBusy(false); }
    }, (e) => { setError(e.message); setBusy(false); resolve(null); }, { timeout: 10000 });
  });
  return { locate, busy, error };
}
