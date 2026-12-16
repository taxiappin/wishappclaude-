import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { HandHelping, LocateFixed, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Empty } from '@/components/social/bits';
import { CompactWish } from '@/components/social/PostCard';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { CATS } from '@/meta';

const pinHtml = (cat, active) => { const I = CATS[cat]?.icon; return `<div class="pin ${active ? 'on' : ''}">${I ? renderToStaticMarkup(<I size={17} />) : ''}</div>`; };
const SNAPS = [0.22, 0.55, 0.92]; // fraction of the container the sheet occupies: peek, half, full

export default function Discover() {
  const { user, setUser } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('request');
  const [posts, setPosts] = useState([]);
  const [picked, setPicked] = useState(null);
  const [snap, setSnap] = useState(1);
  const [drag, setDrag] = useState(null); // live pixel offset while dragging
  const wrap = useRef(); const box = useRef(); const map = useRef(); const layer = useRef(); const list = useRef(); const start = useRef(null);

  useEffect(() => { api.get(`/posts?all=1&intent=${mode}&limit=50`).then((r) => { setPosts(r.posts); setPicked(null); }).catch(() => {}); }, [mode, user.radiusKm]);
  useEffect(() => {
    if (user.lat == null || map.current) return undefined;
    map.current = L.map(box.current, { zoomControl: false }).setView([user.lat, user.lng], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    L.circle([user.lat, user.lng], { radius: user.radiusKm * 1000, color: '#2f4bff', weight: 1, fillOpacity: 0.05, dashArray: '6' }).addTo(map.current);
    L.marker([user.lat, user.lng], { icon: L.divIcon({ className: '', html: '<div class="me-pin"></div>', iconSize: [16, 16] }), interactive: false }).addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, [user.lat, user.lng, user.radiusKm]);
  useEffect(() => {
    if (!layer.current) return;
    layer.current.clearLayers();
    posts.forEach((p) => L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: pinHtml(p.category, picked?.id === p.id), iconSize: [36, 36], iconAnchor: [18, 36] }) })
      .on('click', () => { setPicked(p); setSnap(1); setTimeout(() => document.getElementById(`w-${p.id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50); }).addTo(layer.current));
  }, [posts, picked]);

  const H = () => wrap.current?.clientHeight ?? 600;
  const down = (e) => { start.current = { y: e.clientY, off: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e) => { if (start.current) { start.current.off = e.clientY - start.current.y; setDrag(start.current.off); } };
  const up = () => {
    if (!start.current) return;
    const target = SNAPS[snap] * H() - start.current.off; // desired sheet height
    let best = 0; SNAPS.forEach((f, i) => { if (Math.abs(f * H() - target) < Math.abs(SNAPS[best] * H() - target)) best = i; });
    if (Math.abs(start.current.off) < 4) best = (snap + 1) % SNAPS.length; // tap cycles
    setSnap(best); start.current = null; setDrag(null);
  };
  const recenter = useCallback(() => map.current?.setView([user.lat, user.lng], 13), [user.lat, user.lng]);

  if (user.lat == null) return <p className="py-10 text-center text-muted-foreground">Set your location from the Wishes tab first.</p>;
  const h = Math.max(SNAPS[0] * H() - (drag ?? 0) * 1, 0);
  const sheetH = drag == null ? `${SNAPS[snap] * 100}%` : `${Math.min(Math.max(SNAPS[snap] * H() - drag, SNAPS[0] * H() * 0.8), SNAPS[2] * H())}px`;
  void h;
  return (
    <div ref={wrap} className="relative -mx-4 -mt-4 h-[calc(100dvh-5.2rem-4.5rem)] overflow-hidden">
      <div ref={box} className="absolute inset-0 bg-muted" role="region" aria-label="Map of nearby wishes" />
      <div className="absolute inset-x-3 top-3 z-[500] grid gap-2">
        <div className="grid grid-cols-2 rounded-full border-[1.5px] border-ink bg-card p-1 shadow-[0_4px_0_rgb(29_26_61/.2)]" role="tablist">
          {[['request', HandHelping, 'I Fulfill'], ['offer', Sparkles, 'I Wish']].map(([k, I, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={cn('flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold transition', mode === k ? 'bg-ink text-background shadow' : 'text-muted-foreground')}><I className="size-4" />{l}</button>))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border-[1.5px] border-ink bg-card px-4 py-2 text-sm font-bold">{user.areaLabel || 'Nearby'} <span className="text-primary">{user.radiusKm} km</span> · {posts.length}</span>
          <Button size="icon" variant="outline" className="bg-card shadow-md" aria-label="Centre on me" onClick={recenter}><LocateFixed /></Button>
        </div>
      </div>

      <section className="absolute inset-x-0 bottom-0 z-[600] flex flex-col rounded-t-[1.75rem] bg-background shadow-[0_-8px_30px_rgb(0_0_0/0.18)]" style={{ height: sheetH, transition: drag == null ? 'height .28s cubic-bezier(.2,.7,.2,1)' : 'none' }} aria-label="Nearby wishes">
        <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="grid shrink-0 cursor-grab touch-none place-items-center pt-2.5 pb-1.5" role="button" aria-label="Drag to resize list" tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'ArrowUp') setSnap((s) => Math.min(2, s + 1)); if (e.key === 'ArrowDown') setSnap((s) => Math.max(0, s - 1)); }}><span className="h-1.5 w-11 rounded-full bg-ink/25" /></div>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b px-4 pb-3">
          <div className="min-w-0"><Label htmlFor="online" className="text-sm font-bold">{user.available ? 'ONLINE' : 'OFFLINE'}</Label><p className="truncate text-xs text-muted-foreground">{user.available ? 'You can receive requests' : 'Tap toggle to go online & receive requests'}</p></div>
          <Switch id="online" checked={user.available} onCheckedChange={async (v) => setUser((await api.patch('/users/me', { available: v })).user)} />
        </div>
        <div ref={list} className={cn('grid min-h-0 flex-1 content-start gap-2.5 p-3', snap === 2 ? 'overflow-y-auto' : 'overflow-hidden')}>
          {posts.map((p) => <div id={`w-${p.id}`} key={p.id}><CompactWish post={p} active={picked?.id === p.id} onClick={() => (picked?.id === p.id ? nav(`/posts/${p.id}`) : (setPicked(p), map.current?.panTo([p.lat, p.lng])))} /></div>)}
          {!posts.length && <Empty cat={mode === 'request' ? 'task' : 'service'} title={mode === 'request' ? 'No requests nearby' : 'No offers nearby'}>{mode === 'request' ? 'When neighbours post wishes you can fulfil, they show up here.' : 'Offers from shops and people near you appear here.'}</Empty>}
        </div>
      </section>
    </div>
  );
}
