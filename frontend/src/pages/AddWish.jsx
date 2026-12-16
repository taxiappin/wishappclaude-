import { ArrowLeft, ArrowRight, Handshake, ImagePlus, MapPin, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, uploadImages, MAX_IMAGES, MAX_IMAGE_MB } from '@/api';
import { useAuth } from '@/auth';
import { Chips } from '@/components/social/FilterSheet';
import { useLocate } from '@/components/useLocation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { areaName, CATS, inr, SUBS } from '@/meta';

const SUGGEST = { service: 'Need Electrician & Wiring Repair (Same Day)', job: 'Part-time helper needed this week', buy: 'Looking to buy a used study table', sell: 'Selling a barely used microwave', match: 'Looking for a roommate near the metro', task: 'Need a parcel picked up today', event: 'Free community health camp this Sunday', news: 'Road closed near the main junction', donation: 'Help with urgent medical expenses' };
const inDays = (n) => new Date(Date.now() + n * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

export default function AddWish() {
  const nav = useNavigate();
  const { state: nav0 } = useLocation();
  const { user, setUser } = useAuth();
  const { locate, busy: locating } = useLocate();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ intent: nav0?.intent ?? 'request', category: 'service', title: '', body: '', subcategory: '', price: '', goalAmount: '', days: 7, expiresAt: inDays(7), radiusKm: user.radiusKm, areaLabel: user.areaLabel });
  const [files, setFiles] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
  const donation = f.category === 'donation';
  const ok = { 1: f.title.trim().length >= 3, 2: !donation || Number(f.goalAmount) > 0, 3: user.lat != null, 4: true }[step];

  const pick = (e) => {
    const picked = [...e.target.files]; e.target.value = '';
    const bad = picked.find((x) => !/^image\/(jpeg|png|webp)$/.test(x.type) || x.size > MAX_IMAGE_MB * 1048576);
    if (bad) return setErr(`${bad.name}: use a JPEG, PNG or WebP under ${MAX_IMAGE_MB} MB.`);
    setErr(''); setFiles((c) => [...c, ...picked].slice(0, MAX_IMAGES));
  };
  const useMyLocation = async () => {
    const u = await locate();
    if (u) { const name = await areaName(u.lat, u.lng); if (name) { set('areaLabel', name); setUser((await api.patch('/users/me', { areaLabel: name })).user); } }
  };
  const submit = async () => {
    setErr(''); setBusy(true);
    try {
      if (f.areaLabel !== user.areaLabel) setUser((await api.patch('/users/me', { areaLabel: f.areaLabel })).user);
      const { post } = await api.post('/posts', {
        intent: f.intent, category: f.category, title: f.title, body: f.body, subcategory: f.subcategory, areaLabel: f.areaLabel,
        radiusKm: Number(f.radiusKm), expiresAt: new Date(f.expiresAt).toISOString(),
        ...(f.price !== '' && !donation && { price: Number(f.price) }), ...(donation && { goalAmount: Number(f.goalAmount) }),
      });
      if (files.length) { try { await uploadImages(post.id, files); } catch (x) { toast.error(`Your wish was posted, but the photos failed: ${x.message}`); } }
      toast.success('Wish posted'); nav(`/posts/${post.id}`, { replace: true });
    } catch (x) { setErr(x.message); setBusy(false); }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4"><b className="text-lg">Add a Wish</b><span className="rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">Step {step} of 4</span><span className="flex-1" /><Button variant="secondary" size="icon" aria-label="Close" onClick={() => nav(-1)}><X /></Button></div>
        <div className="h-0.5 bg-border"><div className="h-full bg-primary transition-all" style={{ width: `${step * 25}%` }} /></div>
      </header>
      <div className="grid flex-1 content-start gap-5 p-4 pb-28">
        {step === 1 && (<>
          <div className="grid gap-1"><h1 className="display tilt text-[2.4rem]">What is your goal?</h1><p className="text-muted-foreground">Post a request to get help or offer to fulfill wishes for neighbors.</p></div>
          <div className="grid grid-cols-2 gap-3">
            {[['request', Sparkles, 'Request', 'I need something'], ['offer', Handshake, 'Offer', 'I can help or sell']].map(([k, I, t, s]) => (
              <button key={k} aria-pressed={f.intent === k} onClick={() => set('intent', k)} className={cn('grid gap-2 rounded-xl border bg-card p-4 text-left transition', f.intent === k ? 'border-primary bg-accent ring-1 ring-primary' : 'hover:bg-secondary')}>
                <I className="size-6 text-primary" /><span><b className="block">{t}</b><span className="text-sm text-muted-foreground">{s}</span></span></button>))}
          </div>
          <Field label="Subject headline" action={<button type="button" className="text-sm font-semibold text-primary" onClick={() => set('title', SUGGEST[f.category])}>Suggest</button>}>{(id) => <Input id={id} value={f.title} maxLength={140} onChange={(e) => set('title', e.target.value)} placeholder="Need an electrician for wiring repair today" />}</Field>
          <Field label="Details" optional>{(id) => <Textarea id={id} rows={4} maxLength={5000} value={f.body} onChange={(e) => set('body', e.target.value)} placeholder="Timing, requirements, anything a neighbour should know." />}</Field>
          <div className="grid gap-2"><Label>Category</Label>
            <div className="grid grid-cols-3 gap-2">{Object.entries(CATS).map(([k, c]) => (
              <button key={k} aria-pressed={f.category === k} onClick={() => { set('category', k); set('subcategory', ''); }} className={cn('grid justify-items-center gap-1.5 rounded-xl border bg-card px-1 py-3 text-sm font-medium transition', f.category === k ? 'border-primary bg-accent text-accent-foreground ring-1 ring-primary' : 'text-muted-foreground hover:bg-secondary')}><c.icon className="size-5" />{c.label}</button>))}</div></div>
          <div className="grid gap-2"><Label>Photos <span className="font-normal text-muted-foreground">optional, up to {MAX_IMAGES}</span></Label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed bg-card p-5 font-medium text-muted-foreground hover:bg-secondary"><ImagePlus className="size-5" />Add photos
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pick} disabled={files.length >= MAX_IMAGES} /></label>
            {files.length > 0 && <div className="flex flex-wrap gap-2">{files.map((x, i) => (<div key={i} className="relative"><img src={URL.createObjectURL(x)} alt="" className="size-20 rounded-lg object-cover" />
              <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full border bg-card"><X className="size-3" /></button></div>))}</div>}</div>
        </>)}

        {step === 2 && (<>
          <h1 className="display tilt text-[2.4rem]">Add the details</h1>
          <div className="grid gap-2"><Field label="Sub-category" optional>{(id) => <Input id={id} value={f.subcategory} maxLength={60} onChange={(e) => set('subcategory', e.target.value)} placeholder="Pick one below or type your own" />}</Field>
            <Chips value={f.subcategory} onChange={(v) => set('subcategory', v)} options={SUBS[f.category].map((s) => ({ value: s, label: s }))} /></div>
          {donation ? <Field label="Fundraising goal (₹)">{(id) => <Input id={id} type="number" inputMode="numeric" min={1} value={f.goalAmount} onChange={(e) => set('goalAmount', e.target.value)} />}</Field>
            : <Field label="Budget (₹)" optional>{(id) => <Input id={id} type="number" inputMode="numeric" min={0} value={f.price} onChange={(e) => set('price', e.target.value)} placeholder="499" />}</Field>}
          <div className="grid gap-2"><Label>How long should it stay up?</Label>
            <Chips value={f.days} onChange={(d) => { set('days', d); set('expiresAt', inDays(d)); }} options={[[1, '1 day'], [2, '2 days'], [7, '1 week'], [30, '1 month']].map(([value, label]) => ({ value, label }))} /></div>
          <Field label="Or choose an end date" hint="After this date the post is hidden from everyone.">{(id) => <Input id={id} type="datetime-local" value={f.expiresAt} min={inDays(0)} max={inDays(90)} onChange={(e) => { set('days', 0); set('expiresAt', e.target.value); }} />}</Field>
          {donation && <Alert variant="warning"><AlertDescription>Donation requests are reviewed for identity and need before they go live.</AlertDescription></Alert>}
        </>)}

        {step === 3 && (<>
          <h1 className="display tilt text-[2.4rem]">Where can people see it?</h1>
          <Button variant="outline" disabled={locating} onClick={useMyLocation}><MapPin />{locating ? 'Locating…' : user.lat != null ? 'Update from my location' : 'Use my current location'}</Button>
          <Field label="Area name">{(id) => <Input id={id} value={f.areaLabel} maxLength={80} onChange={(e) => set('areaLabel', e.target.value)} placeholder="Kondapur" />}</Field>
          <div className="grid gap-2"><Label>Visible within</Label><Chips value={Number(f.radiusKm)} onChange={(v) => set('radiusKm', v)} options={[10, 20, 50].map((r) => ({ value: r, label: `${r} km` }))} /></div>
          {user.lat == null && <Alert variant="destructive"><AlertDescription>We need your location so neighbours can find this wish.</AlertDescription></Alert>}
        </>)}

        {step === 4 && (<>
          <h1 className="display tilt text-[2.4rem]">Review and post</h1>
          <Card className="gap-3 p-4">
            <div className="flex gap-1.5"><Badge>{CATS[f.category].label}</Badge><Badge variant="accent">{f.intent === 'offer' ? 'Offer' : 'Request'}</Badge></div>
            <h2 className="text-lg font-semibold">{f.title}</h2>{f.body && <p className="text-muted-foreground">{f.body}</p>}
            <p className="text-sm text-muted-foreground">{[f.subcategory, f.price !== '' ? inr(f.price) : donation ? `Goal ${inr(f.goalAmount)}` : null, f.areaLabel || 'Nearby', `${f.radiusKm} km`, `ends ${new Date(f.expiresAt).toLocaleDateString()}`, files.length ? `${files.length} photo${files.length > 1 ? 's' : ''}` : null].filter(Boolean).join(' · ')}</p>
          </Card>
        </>)}
        {err && <Alert variant="destructive"><AlertDescription>{err}</AlertDescription></Alert>}
      </div>
      <footer className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"><div className="mx-auto flex max-w-xl items-center justify-between p-3">
        {step === 1 ? <Button variant="ghost" onClick={() => nav(-1)}>Cancel</Button> : <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft />Back</Button>}
        {step < 4 ? <Button disabled={!ok} onClick={() => { setErr(''); setStep(step + 1); }}>Continue<ArrowRight /></Button> : <Button disabled={busy} onClick={submit}>{busy ? 'Posting…' : 'Post wish'}</Button>}
      </div></footer>
    </div>
  );
}
