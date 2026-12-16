import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from './api';
import { useAuth } from './auth';

const Ctx = createContext({ has: () => false, toggle: () => {} });
export const useSaved = () => useContext(Ctx);

export function SavedProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState(new Set());
  useEffect(() => { if (user) api.get('/posts/saved').then((r) => setIds(new Set(r.ids))).catch(() => {}); else setIds(new Set()); }, [user]);
  const toggle = useCallback(async (id) => {
    const on = ids.has(id);
    setIds((s) => { const n = new Set(s); if (on) n.delete(id); else n.add(id); return n; }); // optimistic
    try { if (on) await api.del(`/posts/${id}/save`); else await api.put(`/posts/${id}/save`); if (!on) toast.success('Saved to your list'); }
    catch (e) { setIds((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; }); toast.error(e.message); }
  }, [ids]);
  const value = useMemo(() => ({ has: (id) => ids.has(id), toggle }), [ids, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
