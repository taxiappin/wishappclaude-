import { ArrowDown, LoaderCircle, Plus, SearchX, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Empty, UnderlineTabs } from '@/components/social/bits';
import FilterSheet from '@/components/social/FilterSheet';
import { WishCard } from '@/components/social/PostCard';
import Stories from '@/components/social/Stories';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function Feed() {
  const { user, setUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('wishes');
  const [posts, setPosts] = useState([]); const [mine, setMine] = useState([]); const [cursor, setCursor] = useState(null);
  const [f, setF] = useState({ q: params.get('q') ?? '', category: params.get('category') ?? '', all: false });
  const [sheet, setSheet] = useState(false); const [state, setState] = useState('loading');
  const hasLoc = user.lat != null;
  useEffect(() => { const q = params.get('q') ?? ''; const category = params.get('category') ?? ''; setF((c) => (c.q === q && c.category === category ? c : { ...c, q, category })); }, [params]);

  const load = useCallback(async (after) => {
    setState('loading');
    const p = new URLSearchParams();
    if (f.category) p.set('category', f.category); if (f.q) p.set('q', f.q); if (f.all) p.set('all', '1'); if (after) p.set('cursor', after);
    try { const r = await api.get(`/posts?${p}`); setPosts((prev) => (after ? [...prev, ...r.posts] : r.posts)); setCursor(r.nextCursor); setState('ready'); } catch (e) { setState(e.message); }
  }, [f]);
  useEffect(() => { if (hasLoc) load(); }, [load, hasLoc, user.radiusKm]);
  useEffect(() => { api.get('/posts?mine=1').then((r) => setMine(r.posts)).catch(() => {}); }, []);

  const [hidden, setHidden] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem('wishapp-hidden') || '[]')); } catch { return new Set(); } });
  const saveHidden = (n) => { setHidden(n); try { localStorage.setItem('wishapp-hidden', JSON.stringify([...n].slice(-300))); } catch { /* storage blocked */ } };
  const dismiss = (id) => { saveHidden(new Set(hidden).add(id)); toast('Hidden from your feed', { action: { label: 'Undo', onClick: () => saveHidden(new Set([...hidden].filter((x) => x !== id))) } }); };
  // Pull down at the top of the list to refresh, like a native app (touch screens only).
  const [pull, setPull] = useState(0); const [refreshing, setRefreshing] = useState(false); const pullRef = useRef(0); const loadRef = useRef(load); loadRef.current = load;
  useEffect(() => {
    const el = document.querySelector('main'); if (!el || !matchMedia('(pointer: coarse)').matches) return undefined;
    let y0 = null;
    const set = (v) => { pullRef.current = v; setPull(v); };
    const start = (e) => { y0 = el.scrollTop <= 0 ? e.touches[0].clientY : null; };
    const move = (e) => { if (y0 == null) return; const d = e.touches[0].clientY - y0; if (d <= 0) { y0 = null; set(0); } else set(Math.min(80, d * 0.45)); };
    const end = async () => { const go = y0 != null && pullRef.current >= 56; y0 = null; set(0); if (go) { setRefreshing(true); await loadRef.current(); setRefreshing(false); } };
    el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: true }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); };
  }, []);
  const list = tab === 'wishes' ? posts.filter((p) => !hidden.has(p.id)) : mine;
  const filtered = f.category || f.q;
  return (
    <div className="@container grid min-w-0 gap-4 md:gap-5 [&>*]:min-w-0">
      <div aria-hidden={!pull && !refreshing} className="-mb-3 flex items-end justify-center overflow-hidden text-primary transition-[height] md:hidden" style={{ height: refreshing ? 40 : pull, transitionDuration: pull ? '0s' : '.2s' }}>{refreshing ? <LoaderCircle className="mb-2 size-6 animate-spin" /> : <ArrowDown className="mb-2 size-6 transition-transform" style={{ transform: `rotate(${pull >= 56 ? 180 : 0}deg)`, opacity: Math.min(1, pull / 40) }} />}</div>
      <section aria-label="Neighbours"><h2 className="large-title mb-3 hidden md:block">Neighbours</h2><Stories /></section>
      <div className="grid gap-3 md:flex md:items-center md:justify-between">
        <h2 className="large-title hidden md:block">Feed</h2>
        <div className="md:w-72"><UnderlineTabs value={tab} onChange={setTab} tabs={[{ key: 'wishes', label: 'Wishes', count: posts.length }, { key: 'mine', label: 'My Wishes', count: mine.length }]} /></div>
      </div>
      {tab === 'wishes' && (
        <div className="-mt-1 flex items-center justify-between">
          <p className="text-[17px] font-semibold md:text-[15px]">{user.areaLabel || 'Nearby'} <span className="ml-1 text-primary">{user.radiusKm} km</span>{f.q && <span className="ml-2 font-normal text-muted-foreground">“{f.q}”</span>}</p>
          <Button variant="ghost" size="sm" className="text-primary" onClick={() => setSheet(true)}><SlidersHorizontal />Filters{filtered && <span className="size-2 rounded-full bg-primary" />}</Button>
        </div>)}
      <div className="columns-1 gap-4 @min-[34rem]:columns-2 @min-[62rem]:columns-3">
        {state === 'loading' && tab === 'wishes' && !posts.length && [0, 1, 2].map((i) => <Skeleton key={i} className="mb-4 h-[24rem] break-inside-avoid rounded-3xl" />)}
        {list.map((p, i) => <div key={p.id} className="mb-4 break-inside-avoid"><WishCard post={p} index={i} onDismiss={tab === 'wishes' ? dismiss : undefined} onDeleted={(id) => { setPosts((x) => x.filter((y) => y.id !== id)); setMine((x) => x.filter((y) => y.id !== id)); }} /></div>)}
      </div>
      {state !== 'loading' && state !== 'ready' && <Alert variant="destructive"><AlertDescription>{state}</AlertDescription></Alert>}
      {state === 'ready' && !list.length && (
        <Empty icon={filtered ? SearchX : Plus} cat={f.category || 'service'} title={tab === 'mine' ? 'No wishes yet' : filtered ? 'No matches' : 'Nothing nearby yet'}
          action={<Button asChild className="mt-2"><Link to="/add"><Plus />Add a wish</Link></Button>}>{tab === 'mine' ? 'Post your first wish and let your neighbourhood respond.' : filtered ? 'Try another category, or widen the distance.' : 'Be the first to post in your area, or widen the distance in Filters.'}</Empty>)}
      {tab === 'wishes' && cursor && state === 'ready' && <Button variant="outline" onClick={() => load(cursor)}>Load more</Button>}
      <FilterSheet open={sheet} onOpenChange={(o) => { setSheet(o); }} value={f} onChange={setF} radiusKm={user.radiusKm} onRadius={async (radiusKm) => setUser((await api.patch('/users/me', { radiusKm })).user)} />
    </div>
  );
}
