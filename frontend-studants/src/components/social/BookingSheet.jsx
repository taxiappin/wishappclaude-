import { CalendarClock, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { fmtWhen, inr, priceText } from '@/meta';

const SLOTS = Array.from({ length: 28 }, (_, i) => { const m = 7 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}`; });
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const label = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

/** Book a provider's service: pick a service, a day and a time, say where, and send the request. */
export default function BookingSheet({ open, onOpenChange, provider, services, serviceId }) {
  const nav = useNavigate(); const { user } = useAuth();
  const [sid, setSid] = useState(serviceId ?? services[0]?.id); const [date, setDate] = useState(ymd(new Date(Date.now() + 864e5))); const [time, setTime] = useState('10:00');
  const [address, setAddress] = useState(user.areaLabel ?? ''); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { if (open) { setSid(serviceId ?? services[0]?.id); setErr(''); } }, [open, serviceId, services]);
  const svc = services.find((s) => s.id === sid);
  const when = useMemo(() => new Date(`${date}T${time}:00`), [date, time]);
  const soon = when.getTime() < Date.now() + 30 * 60e3;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      await api.post('/bookings', { serviceId: sid, scheduledAt: when.toISOString(), address, note });
      toast.success(`Request sent to ${provider.name}`); onOpenChange(false); nav('/activity?tab=bookings');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="max-h-[92dvh] overflow-y-auto">
        <SheetTitle>Book {provider.name}</SheetTitle>
        <SheetDescription>Pick a service and a time. {provider.name.split(' ')[0]} confirms before it is final.</SheetDescription>
        <form onSubmit={submit} className="grid min-w-0 gap-4 [&>*]:min-w-0">
          <fieldset className="grid gap-2"><legend className="mb-1 text-sm font-semibold">Service</legend>
            {services.map((s) => (
              <label key={s.id} className={cn('flex cursor-pointer items-center gap-3 rounded-2xl border p-3', sid === s.id && 'border-primary bg-accent ring-2 ring-primary/20')}>
                <input type="radio" name="service" className="sr-only" checked={sid === s.id} onChange={() => setSid(s.id)} />
                <span className="min-w-0 flex-1"><b className="block truncate">{s.title}</b>{s.description && <span className="block truncate text-sm text-muted-foreground">{s.description}</span>}</span>
                <b className="shrink-0 text-sm">{priceText(s)}</b></label>))}
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5"><Label htmlFor="bk-date">Day</Label><Input id="bk-date" type="date" required min={ymd(new Date())} max={ymd(new Date(Date.now() + 59 * 864e5))} value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div className="grid gap-1.5"><Label htmlFor="bk-time">Time</Label><NativeSelect id="bk-time" value={time} onChange={(e) => setTime(e.target.value)}>{SLOTS.map((t) => <option key={t} value={t}>{label(t)}</option>)}</NativeSelect></div>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="bk-addr">Where</Label><div className="relative"><MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="bk-addr" className="pl-9" maxLength={200} placeholder="Flat, street, area" value={address} onChange={(e) => setAddress(e.target.value)} /></div></div>
          <div className="grid gap-1.5"><Label htmlFor="bk-note">Note <span className="font-normal text-muted-foreground">optional</span></Label><Textarea id="bk-note" maxLength={500} rows={2} placeholder="Anything the provider should know" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <div className="flex items-center gap-3 rounded-2xl bg-muted p-3 text-sm"><CalendarClock className="size-5 shrink-0 text-primary" /><span className="min-w-0 flex-1"><b>{fmtWhen(when)}</b>{svc && <span className="block text-muted-foreground">{svc.title} · {svc.price != null ? `${inr(svc.price)} per ${svc.unit}` : 'price on request'}. Pay the provider directly.</span>}</span></div>
          {soon && <p role="alert" className="text-sm text-destructive">Pick a time at least 30 minutes from now.</p>}
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          <Button size="lg" disabled={busy || soon || !sid} className="btn-lime">{busy ? 'Sending…' : 'Send booking request'}</Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
