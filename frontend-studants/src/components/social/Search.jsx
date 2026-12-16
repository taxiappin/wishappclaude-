import { Search as SearchIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, toGo } from '@/api';
import { cn } from '@/lib/utils';
import { CATS } from '@/meta';
import { UserAvatar, Verified } from './bits';

/** Debounced search over nearby wishes and people/shops. Two characters or more. */
export function useSearch(q) {
  const [res, setRes] = useState({ posts: [], people: [], loading: false });
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRes({ posts: [], people: [], loading: false }); return undefined; }
    let live = true; setRes((r) => ({ ...r, loading: true }));
    const t = setTimeout(() => {
      Promise.all([api.get(`/posts?q=${encodeURIComponent(term)}&limit=5`).catch(() => ({ posts: [] })), api.get(`/users/search?q=${encodeURIComponent(term)}`).catch(() => ({ people: [] }))])
        .then(([a, b]) => live && setRes({ posts: a.posts ?? [], people: b.people ?? [], loading: false }));
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  return res;
}

const Head = ({ children }) => <p className="px-3 pt-3 pb-1 text-[11px] font-bold tracking-widest text-muted-foreground uppercase">{children}</p>;

/** The result list: wishes, people and shops, and a "see all" row. */
export function SearchResults({ q, res, onPick }) {
  const nav = useNavigate(); const term = q.trim(); const go = (to) => { onPick?.(); nav(to); };
  if (term.length < 2) return <p className="px-4 py-6 text-center text-sm text-muted-foreground">Type at least 2 letters to search wishes, people and shops near you.</p>;
  const empty = !res.loading && !res.posts.length && !res.people.length;
  return (
    <div className="max-h-[min(28rem,70dvh)] overflow-y-auto pb-1 noscroll" role="listbox" aria-label="Search results">
      {res.people.length > 0 && <><Head>People and shops</Head>
        {res.people.map((p) => (
          <button key={p.id} role="option" onClick={() => go(`/people/${p.id}`)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-secondary">
            <span className="relative shrink-0"><UserAvatar name={p.name} className="size-10 text-sm" />{p.online && <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-card bg-[#16c47f]" />}</span>
            <span className="min-w-0 flex-1 leading-tight"><span className="flex items-center gap-1 font-semibold"><span className="truncate">{p.name}</span>{p.verified && <Verified className="size-4" />}</span>
              <span className="block truncate text-[13px] text-muted-foreground">{p.services || p.areaLabel || 'Neighbour'}{p.distanceKm != null && ` · ${p.distanceKm} km`}</span></span>
            {p.rating && <span className="text-[13px] font-semibold"><span className="text-primary">★</span> {p.rating}</span>}</button>))}</>}
      {res.posts.length > 0 && <><Head>Wishes nearby</Head>
        {res.posts.map((p) => { const I = CATS[p.category].icon; return (
          <button key={p.id} role="option" onClick={() => go(`/posts/${p.id}`)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-secondary">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary"><I className="size-5" /></span>
            <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[15px]">{p.title}</b><span className="block truncate text-[13px] text-muted-foreground">{CATS[p.category].label} · {p.areaLabel || 'Nearby'}{p.distanceKm != null && ` · ${p.distanceKm} km`} · {toGo(p.expiresAt)}</span></span></button>); })}</>}
      {res.loading && !res.posts.length && !res.people.length && <p className="px-4 py-6 text-center text-sm text-muted-foreground">Searching…</p>}
      {empty && <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nothing found for “{term}”. Try another word.</p>}
      <button onClick={() => go(`/?q=${encodeURIComponent(term)}`)} className="mt-1 flex w-full items-center gap-2 border-t px-4 py-3 text-left text-sm font-semibold text-primary hover:bg-secondary"><SearchIcon className="size-4" />See all wishes for “{term}”</button>
    </div>
  );
}

/** The search box in the desktop top bar with a live results dropdown. */
export function SearchBox({ className }) {
  const nav = useNavigate(); const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const ref = useRef(); const res = useSearch(q);
  useEffect(() => {
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', away); return () => document.removeEventListener('mousedown', away);
  }, []);
  return (
    <div ref={ref} className={cn('relative', className)}>
      <form role="search" className="flex items-center gap-2 rounded-full bg-card px-4 shadow-sm" onSubmit={(e) => { e.preventDefault(); setOpen(false); nav(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : '/'); }}>
        <SearchIcon className="size-[18px] shrink-0 text-muted-foreground" />
        <input aria-label="Search wishes, people and shops" aria-expanded={open} value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          placeholder="Search wishes, people, shops" className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
        {q && <button type="button" aria-label="Clear search" onClick={() => { setQ(''); setOpen(false); }} className="grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-secondary"><X className="size-4" /></button>}
      </form>
      {open && q.trim().length >= 2 && <div className="absolute inset-x-0 top-[calc(100%+.5rem)] z-50 overflow-hidden rounded-2xl border bg-card p-1 shadow-xl"><SearchResults q={q} res={res} onPick={() => setOpen(false)} /></div>}
    </div>
  );
}
