import { Plus, SearchX, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Empty, UnderlineTabs } from '@/components/social/bits';
import FilterSheet from '@/components/social/FilterSheet';
import { WishCard } from '@/components/social/PostCard';
import Stories from '@/components/social/Stories';
import CategoryGrid from '@/components/social/CategoryGrid';
import HomeHero from '@/components/social/HomeHero';
import Ticker from '@/components/social/Ticker';
import OffersRail from '@/components/social/OffersRail';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function Feed() {
  const { user, setUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState('wishes');
  const [posts, setPosts] = useState([]); const [mine, setMine] = useState([]); const [cursor, setCursor] = useState(null);
  const [f, setF] = useState({ q: params.get('q') ?? '', category: '', all: false });
  const [sheet, setSheet] = useState(false); const [state, setState] = useState('loading');
  const hasLoc = user.lat != null;
  useEffect(() => { const q = params.get('q') ?? ''; setF((c) => (c.q === q ? c : { ...c, q })); }, [params]);

  const load = useCallback(async (after) => {
    setState('loading');
    const p = new URLSearchParams();
    if (f.category) p.set('category', f.category); if (f.q) p.set('q', f.q); if (f.all) p.set('all', '1'); if (after) p.set('cursor', after);
    try { const r = await api.get(`/posts?${p}`); setPosts((prev) => (after ? [...prev, ...r.posts] : r.posts)); setCursor(r.nextCursor); setState('ready'); } catch (e) { setState(e.message); }
  }, [f]);
  useEffect(() => { if (hasLoc) load(); }, [load, hasLoc, user.radiusKm]);
  useEffect(() => { api.get('/posts?mine=1').then((r) => setMine(r.posts)).catch(() => {}); }, []);

  const list = tab === 'wishes' ? posts : mine;
  const filtered = f.category || f.q;
  return (
    <div className="grid min-w-0 gap-4 [&>*]:min-w-0">
      <HomeHero />
      <Stories />
      <Ticker items={posts.map((p) => p.title)} />
      <CategoryGrid value={f.category} onChange={(category) => setF({ ...f, category })} />
      {!f.category && !f.q && <OffersRail />}
      <UnderlineTabs value={tab} onChange={setTab} tabs={[{ key: 'wishes', label: 'Wishes', count: posts.length }, { key: 'mine', label: 'My Wishes', count: mine.length }]} />
      {tab === 'wishes' && (
        <div className="flex items-center justify-between">
          <p className="font-bold">{user.areaLabel || 'Nearby'} <span className="ml-1 text-primary">{user.radiusKm} km</span>{f.q && <span className="ml-2 font-normal text-muted-foreground">“{f.q}”</span>}</p>
          <Button variant="ghost" size="sm" className="text-primary" onClick={() => setSheet(true)}><SlidersHorizontal />Filters{filtered && <span className="size-2 rounded-full bg-primary" />}</Button>
        </div>)}
      {state === 'loading' && tab === 'wishes' && !posts.length && [0, 1].map((i) => <Skeleton key={i} className="h-[26rem] rounded-3xl" />)}
      {list.map((p, i) => <WishCard key={p.id} post={p} index={i} />)}
      {state !== 'loading' && state !== 'ready' && <Alert variant="destructive"><AlertDescription>{state}</AlertDescription></Alert>}
      {state === 'ready' && !list.length && (
        <Empty icon={filtered ? SearchX : Plus} cat={f.category || 'service'} title={tab === 'mine' ? 'No wishes yet' : filtered ? 'No matches' : 'Nothing nearby yet'}
          action={<Button asChild className="mt-2"><Link to="/add"><Plus />Add a wish</Link></Button>}>{tab === 'mine' ? 'Post your first wish and let your neighbourhood respond.' : filtered ? 'Try another category, or widen the distance.' : 'Be the first to post in your area, or widen the distance in Filters.'}</Empty>)}
      {tab === 'wishes' && cursor && state === 'ready' && <Button variant="outline" onClick={() => load(cursor)}>Load more</Button>}
      <FilterSheet open={sheet} onOpenChange={(o) => { setSheet(o); if (!o && !f.q) setParams({}); }} value={f} onChange={setF} radiusKm={user.radiusKm} onRadius={async (radiusKm) => setUser((await api.patch('/users/me', { radiusKm })).user)} />
    </div>
  );
}
