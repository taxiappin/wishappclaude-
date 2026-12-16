import { ArrowRight, HandHeart, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { CATS } from '@/meta';
import { Button } from '@/components/ui/button';

const hour = new Date().getHours();
const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

/** Bento "Today" hub, as in the Studants prototype: blue hero, lime and navy tiles, white stat card. */
export default function Hub({ user }) {
  const nav = useNavigate(); const [nearby, setNearby] = useState([]); const [mine, setMine] = useState([]);
  useEffect(() => { api.get('/posts').then((r) => setNearby(r.posts)).catch(() => {}); api.get('/posts?mine=1').then((r) => setMine(r.posts)).catch(() => {}); }, [user.radiusKm]);
  const offers = nearby.filter((p) => p.intent === 'offer').length;
  const open = mine.filter((p) => p.status === 'active').length;
  const funding = nearby.find((p) => p.category === 'donation');
  const pct = Math.min(100, Math.round((nearby.length ? offers / nearby.length : 0) * 100));
  return (
    <section aria-label="Today" className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 [&>*]:min-w-0">
      <div className="tile blue">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><span className="sticker">Today</span>
            <h2 className="mt-3 font-display text-[26px] leading-[1.1] font-extrabold">{greet}, {user.name.split(' ')[0]}</h2>
            <p className="mt-1 text-sm text-white/80">{nearby.length} wishes within {user.radiusKm} km of {user.areaLabel || 'you'}.</p></div>
          <div className="ring shrink-0" style={{ '--p': pct }} aria-label={`${offers} offers nearby`}><span>{offers}</span></div>
        </div>
        <Button asChild className="btn-lime mt-4 w-full text-base"><Link to="/add">Post a wish<ArrowRight /></Link></Button>
      </div>
      <div className="bento">
        <Link to="/activity" className="tile lime press"><span className="sticker">My wishes</span><b className="mt-3 block font-display text-[32px] leading-none font-extrabold">{open}</b><span className="mt-1 block text-sm">open right now. Check proposals.</span></Link>
        <Link to="/discover" className="tile white press"><span className="sticker">Offers</span><b className="mt-3 block font-display text-[32px] leading-none font-extrabold">{offers}</b><span className="mt-1 block text-sm text-muted-foreground">from shops and people near you.</span></Link>
      </div>
      {funding && (
        <Link to={`/posts/${funding.id}`} className="tile navy press flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lime text-[#14210a]"><HandHeart className="size-6" /></span>
          <span className="min-w-0"><span className="sticker">Nearby need</span><b className="mt-1.5 block truncate font-display text-[17px] font-extrabold">{funding.title}</b><span className="text-sm text-white/70">Help your neighbourhood. Donate any amount.</span></span></Link>)}
      <div className="card-surface p-4">
        <div className="mb-3 flex items-center gap-2"><Sparkles className="size-4 text-primary" /><h3 className="font-display text-[17px] font-extrabold">Browse by category</h3></div>
        <div className="flex gap-2 overflow-x-auto pb-1 noscroll" role="group" aria-label="Category">
          {[['', { label: 'For you' }], ...Object.entries(CATS)].map(([k, c]) => (
            <button key={k} onClick={() => nav(k ? `/?category=${k}` : '/')} className="h-10 shrink-0 rounded-full border bg-card px-4 text-sm font-bold">{c.label}</button>))}
        </div>
      </div>
    </section>
  );
}
