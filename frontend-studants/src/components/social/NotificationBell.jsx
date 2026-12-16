import { Bell } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api';
import { useRealtime } from '@/auth';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { ago } from '@/meta';

export default function NotificationBell() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const load = useCallback(() => api.get('/notifications').then((r) => { setItems(r.notifications); setUnread(r.unread); }).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  useRealtime(useCallback((ev) => { if (ev.type === 'notification') { setItems((c) => [ev.notification, ...c].slice(0, 50)); setUnread((n) => n + 1); } }, []));
  const click = (n) => {
    setOpen(false);
    if (!n.read) { api.post(`/notifications/${n.id}/read`).catch(() => {}); setItems((c) => c.map((x) => (x.id === n.id ? { ...x, read: true } : x))); setUnread((u) => Math.max(0, u - 1)); }
    if (n.link) nav(n.link);
  };
  const readAll = async () => { await api.post('/notifications/read-all'); setItems((c) => c.map((x) => ({ ...x, read: true }))); setUnread(0); };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative size-10 rounded-full bg-card" aria-label={`Notifications, ${unread} unread`}><Bell />
          {unread > 0 && <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}</Button>
      </PopoverTrigger>
      <PopoverContent className="grid max-h-[70dvh] gap-1 overflow-auto">
        <div className="flex items-center justify-between px-2 py-1"><b>Notifications</b>{unread > 0 && <Button variant="link" size="sm" onClick={readAll}>Mark all read</Button>}</div>
        {!items.length && <p className="px-2 py-6 text-center text-sm text-muted-foreground">You are all caught up.</p>}
        {items.map((n) => (
          <button key={n.id} onClick={() => click(n)} className={cn('grid gap-0.5 rounded-lg px-2.5 py-2 text-left hover:bg-accent', !n.read && 'bg-accent/60')}>
            <span className="flex items-baseline justify-between gap-2"><b className="text-sm">{n.title}</b><span className="text-xs text-muted-foreground">{ago(n.createdAt)}</span></span>
            {n.body && <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span>}</button>))}
      </PopoverContent>
    </Popover>
  );
}
