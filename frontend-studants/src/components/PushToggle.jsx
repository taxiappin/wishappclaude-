import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/api';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const b64ToBytes = (b64) => { const raw = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export default function PushToggle() {
  const [key, setKey] = useState(undefined);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!supported) return;
    api.get('/push/key').then((r) => setKey(r.publicKey)).catch(() => setKey(null));
    navigator.serviceWorker.getRegistration('/sw.js').then((reg) => reg?.pushManager.getSubscription()).then((s) => setOn(!!s)).catch(() => {});
  }, []);
  if (!supported) return <p className="text-sm text-muted-foreground">This browser does not support push notifications.</p>;
  if (key === undefined) return null;
  if (key === null) return <p className="text-sm text-muted-foreground">Push notifications are not enabled on this server.</p>;
  const toggle = async (want) => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (!want && existing) { await api.post('/push/unsubscribe', { endpoint: existing.endpoint }); await existing.unsubscribe(); setOn(false); return; }
      if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked in your browser settings.');
      const sub = existing ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
      await api.post('/push/subscribe', sub.toJSON()); setOn(true);
    } catch (e) { toast.error(e.message); }
  };
  return <div className="flex items-center justify-between gap-4"><div><Label htmlFor="push">Push alerts on this device</Label><p className="text-sm text-muted-foreground">Proposals and messages when Wishapp is closed.</p></div><Switch id="push" checked={on} onCheckedChange={toggle} /></div>;
}
