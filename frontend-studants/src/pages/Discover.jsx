import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CalendarPlus, HandHelping, LocateFixed, Plus, Search, Store } from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Empty, UnderlineTabs } from '@/components/social/bits';
import BookingSheet from '@/components/social/BookingSheet';
import { Chips } from '@/components/social/FilterSheet';
import { CompactWish } from '@/components/social/PostCard';
import ProviderCard from '@/components/social/ProviderCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { createSampleLayer } from '@/components/map/sampleMap';
import { useMedia } from '@/hooks';
import { CATS } from '@/meta';

const pinHtml = (cat, on, online) => { const I = CATS[cat]?.icon; return `<div class="pin ${on ? 'on' : ''} ${online ? 'online' : ''}">${I ? renderToStaticMarkup(<I size={18} />) : ''}</div>`; };
const CAT_CHIPS = [{ value: '', label: 'All' }, ...Object.entries(CATS).filter(([k]) => !['news', 'event'].includes(k)).map(([value, c]) => ({ value, label: c.label, icon: c.icon }))];

/**
 * Two jobs on one map:
 *  I Serve: open requests around me that I can fulfil (service, job, task, donation...).
 *  Book:    providers and shops around me, with prices, so I can book a slot.
 */
export default function Discover() {
  const { user, setUser } = useAuth(); const nav = useNavigate();
  const [mode, setMode] = useState('serve'); const [cat, setCat] = useState(''); const [q, setQ] = useState(''); const [onlineOnly, setOnlineOnly] = useState(false); const [mineOnly, setMineOnly] = useState(false);
  const [data, setData] = useState({ mode: 'serve', list: [] }); const [loading, setLoading] = useState(true); const [picked, setPicked] = useState(null); const [myCats, setMyCats] = useState(null);
  const [booking, setBooking] = useState(null);
  const desk = useMedia('(min-width: 1024px)'); // desktop: list beside the map instead of a bottom sheet
  const [snap, setSnap] = useState(1); const [drag, setDrag] = useState(null);
  const wrap = useRef(); const box = useRef(); const map = useRef(); const layer = useRef(); const start = useRef(null);

  useEffect(() => { api.get('/users/me/services').then((r) => setMyCats(new Set(r.services.map((s) => s.category)))).catch(() => setMyCats(new Set())); }, []);
  useEffect(() => {
    let live = true; setLoading(true); setPicked(null);
    const t = setTimeout(() => {
      const p = new URLSearchParams(); if (cat) p.set('category', cat); if (q.trim()) p.set('q', q.trim());
      const url = mode === 'serve' ? `/posts?all=1&intent=request&notMine=1&limit=50&${p}` : `/discover/providers?${onlineOnly ? 'online=1&' : ''}${p}`;
      api.get(url).then((r) => live && setData({ mode, list: mode === 'serve' ? r.posts : r.providers })).catch(() => live && setData({ mode, list: [] })).finally(() => live && setLoading(false));
    }, 200);
    return () => { live = false; clearTimeout(t); };
  }, [mode, cat, q, onlineOnly, user.radiusKm]);

  const items = data.mode === mode ? data.list : []; // never render one tab's rows with the other tab's card
  const shown = useMemo(() => (mode === 'serve' && mineOnly && myCats ? items.filter((p) => myCats.has(p.category)) : items), [items, mode, mineOnly, myCats]);

  useEffect(() => {
    if (user.lat == null || map.current) return undefined;
    map.current = L.map(box.current, { zoomControl: false, attributionControl: false }).setView([user.lat, user.lng], 13);
    createSampleLayer().addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    L.circle([user.lat, user.lng], { radius: user.radiusKm * 1000, color: '#0b4dff', weight: 1, fillOpacity: 0.05, dashArray: '6' }).addTo(map.current);
    L.marker([user.lat, user.lng], { icon: L.divIcon({ className: '', html: '<div class="me-pin"></div>', iconSize: [16, 16] }), interactive: false }).addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, [user.lat, user.lng, user.radiusKm]);
  useEffect(() => {
    if (!layer.current) return;
    layer.current.clearLayers();
    shown.forEach((x) => {
      const icon = L.divIcon({ className: '', html: pinHtml(mode === 'serve' ? x.category : x.services[0]?.category, picked?.id === x.id, mode === 'book' && x.online), iconSize: [40, 40], iconAnchor: [20, 40] });
      L.marker([x.lat, x.lng], { icon }).on('click', () => { setPicked(x); setSnap(1); }).addTo(layer.current);
    });
  }, [shown, picked, mode]);

  const H = () => wrap.current?.clientHeight ?? 500;
  const snaps = () => [96, H() * 0.55, H() - 8];
  const down = (e) => { start.current = { y: e.clientY, off: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e) => { if (start.current) { start.current.off = e.clientY - start.current.y; setDrag(start.current.off); } };
  const up = () => { if (!start.current) return; const s = snaps(); const t = s[snap] - start.current.off; let b = 0; s.forEach((v, i) => { if (Math.abs(v - t) < Math.abs(s[b] - t)) b = i; }); if (Math.abs(start.current.off) < 4) b = (snap + 1) % 3; setSnap(b); start.current = null; setDrag(null); };
  const recenter = useCallback(() => map.current?.setView([user.lat, user.lng], 13), [user.lat, user.lng]);
  useEffect(() => { const t = setTimeout(() => map.current?.invalidateSize(), 60); return () => clearTimeout(t); }, [desk]);
  const select = (x) => { setPicked(x); map.current?.panTo([x.lat, x.lng]); };
  if (user.lat == null) return <p className="py-10 text-center text-muted-foreground">Set your location from the Profile tab first.</p>;
  const s = snaps(); const height = drag == null ? s[snap] : Math.min(Math.max(s[snap] - drag, 80), s[2]);
  const hasServices = myCats && myCats.size > 0;

  return (
    <div className="grid min-w-0 gap-3 [&>*]:min-w-0 lg:h-[calc(100dvh-6rem)] lg:grid-rows-[auto_auto_auto_auto_1fr]">
      <UnderlineTabs value={mode} onChange={(m) => { setMode(m); setCat(''); setQ(''); }} tabs={[{ key: 'serve', label: 'I can serve' }, { key: 'book', label: 'Book nearby' }]} />
      <div className="relative"><Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search" className="h-11 rounded-full pl-10" placeholder={mode === 'serve' ? 'Search requests: plumber, tuition, parcel' : 'Search people and services: AC, cleaning, tutor'} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="-mx-4 overflow-x-auto px-4 noscroll"><Chips className="flex-nowrap" options={CAT_CHIPS} value={cat} onChange={setCat} /></div>
      <div className="flex items-center justify-between gap-2"><p className="min-w-0 truncate text-[15px] font-semibold">{user.areaLabel || 'Nearby'} <span className="ml-1 text-primary">{user.radiusKm} km</span> <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">{shown.length}</span></p>
        <button onClick={recenter} className="grid size-10 shrink-0 place-items-center rounded-full border bg-card" aria-label="Centre on me"><LocateFixed className="size-[18px]" /></button></div>
      <div ref={wrap} className="relative h-[calc(100dvh-24rem)] min-h-[24rem] overflow-hidden rounded-3xl border bg-card lg:flex lg:min-h-0">
        <div ref={box} className="absolute inset-0 lg:relative lg:order-2 lg:flex-1" role="region" aria-label={mode === 'serve' ? 'Map of requests nearby' : 'Map of providers nearby'} />
        <section aria-label={mode === 'serve' ? 'Requests nearby' : 'Providers nearby'} className="absolute inset-x-0 bottom-0 z-[600] flex flex-col rounded-t-3xl border-t bg-card shadow-[0_-6px_24px_rgb(18_23_51/.14)] lg:relative lg:order-1 lg:w-[28rem] lg:shrink-0 lg:rounded-none lg:border-t-0 lg:border-r lg:shadow-none" style={desk ? undefined : { height, transition: drag == null ? 'height .25s ease' : 'none' }}>
          <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="button" tabIndex={0} aria-label="Drag to resize list" onKeyDown={(e) => { if (e.key === 'ArrowUp') setSnap((v) => Math.min(2, v + 1)); if (e.key === 'ArrowDown') setSnap((v) => Math.max(0, v - 1)); }} className="grid shrink-0 cursor-grab touch-none place-items-center pt-2 pb-1 lg:hidden"><span className="h-1.5 w-10 rounded-full bg-border" /></div>
          {mode === 'serve' ? (
            <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3 lg:pt-4"><div className="min-w-0"><Label htmlFor="online" className="text-[15px] font-bold">{user.available ? 'ONLINE' : 'OFFLINE'}</Label><p className="footnote truncate text-muted-foreground">{user.available ? 'Neighbours can book and message you' : 'Go online to appear in Book nearby'}</p></div>
              <Switch id="online" checked={user.available} onCheckedChange={async (v) => setUser((await api.patch('/users/me', { available: v })).user)} /></div>
          ) : (
            <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3 lg:pt-4"><div className="min-w-0"><Label htmlFor="onl" className="text-[15px] font-bold">Online now</Label><p className="footnote truncate text-muted-foreground">Only show providers who can take work today</p></div>
              <Switch id="onl" checked={onlineOnly} onCheckedChange={setOnlineOnly} /></div>)}
          {mode === 'serve' && hasServices && <div className="shrink-0 px-4 pb-2"><button aria-pressed={mineOnly} onClick={() => setMineOnly((v) => !v)} className={`h-8 rounded-full border px-3 text-xs font-bold ${mineOnly ? 'border-primary bg-primary text-white' : 'bg-card'}`}>Matches my services</button></div>}
          <div className="grid min-h-0 flex-1 content-start gap-2.5 overflow-y-auto border-t p-3">
            {loading && !shown.length && [0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />)}
            {mode === 'serve' && shown.map((p) => <CompactWish key={p.id} post={p} active={picked?.id === p.id} onClick={() => (picked?.id === p.id ? nav(`/posts/${p.id}`) : select(p))} />)}
            {mode === 'book' && shown.map((p) => <ProviderCard key={p.id} p={p} active={picked?.id === p.id} onSelect={() => (picked?.id === p.id ? nav(`/people/${p.id}`) : select(p))} onBook={setBooking} />)}
            {!loading && !shown.length && (mode === 'serve'
              ? <Empty icon={HandHelping} title="No requests to serve">{mineOnly ? 'Nothing matches your services right now. Turn the filter off to see every request.' : 'When neighbours post a need near you, it shows up here.'}{!hasServices && <span className="mt-3 block"><Button asChild size="sm"><Link to="/profile"><Plus />List a service</Link></Button></span>}</Empty>
              : <Empty icon={Store} title="No providers found">Try another category, widen the distance in Filters on the home tab, or switch off "Online now".</Empty>)}
          </div>
        </section>
      </div>
      {mode === 'book' && <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"><CalendarPlus className="size-3.5" />Pick a provider, choose a time, and they confirm your booking.</p>}
      {booking && <BookingSheet open onOpenChange={(o) => !o && setBooking(null)} provider={booking} services={booking.services} />}
    </div>
  );
}
