import { ArrowLeft, ArrowRight, Check, FileText, Handshake, ImagePlus, LocateFixed, MapPin, Rocket, Sparkles, Target, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, uploadImages, MAX_IMAGES, MAX_IMAGE_MB } from '@/api';
import { useAuth } from '@/auth';
import { WishCard } from '@/components/social/PostCard';
import { useLocate } from '@/components/useLocation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { areaName, CATS, inr, SUBS } from '@/meta';

const SUGGEST = { service: 'Need an electrician for wiring repair today', job: 'Part-time helper needed this week', buy: 'Looking to buy a used study table', sell: 'Selling a barely used microwave', match: 'Looking for a roommate near the metro', task: 'Need someone to pick up a parcel', event: 'Community meetup this Saturday evening', news: 'Water supply cut tomorrow, 10am to 4pm', donation: 'Help with a family medical emergency' };
const HINTS = { service: 'Plumber, tutor, cleaner', job: 'Hire or find work', buy: 'Looking to buy', sell: 'Sell your things', match: 'Roommate, carpool', task: 'Quick errands', event: 'Meetups, camps', news: 'Local updates', donation: 'Raise funds' };
const STEPS = [['Goal', Target], ['Details', FileText], ['Where', MapPin], ['Review', Rocket]];
const DURATIONS = [[1, '1 day'], [3, '3 days'], [7, '1 week'], [14, '2 weeks'], [30, '1 month']];
const RADII = [[10, 'Nearby streets'], [20, 'Your area'], [50, 'Across the city']];
const inDays = (n) => new Date(Date.now() + n * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

const Pick = ({ on, onClick, children, className }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn('press h-10 rounded-full border px-4 text-[14px] font-semibold transition', on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-secondary', className)}>{children}</button>
);
const Heading = ({ kicker, title, children }) => (
  <div className="grid gap-1.5"><span className="text-[12px] font-bold tracking-widest text-primary uppercase">{kicker}</span><h1 className="font-display text-[26px] leading-tight font-extrabold md:text-[30px]">{title}</h1>{children && <p className="text-muted-foreground">{children}</p>}</div>
);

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
  const urls = useMemo(() => files.map((x) => URL.createObjectURL(x)), [files]);
  useEffect(() => () => urls.forEach(URL.revokeObjectURL), [urls]);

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

  // The card neighbours will see, built from what has been typed so far.
  const preview = {
    id: 0, intent: f.intent, category: f.category, subcategory: f.subcategory, title: f.title.trim() || 'Your headline shows up here', body: f.body,
    price: f.price !== '' && !donation ? Number(f.price) : null, goalAmount: donation ? Number(f.goalAmount) || 1 : null, raisedAmount: 0,
    areaLabel: f.areaLabel || 'Nearby', distanceKm: null, createdAt: Date.now(), expiresAt: new Date(f.expiresAt).getTime() || Date.now() + 7 * 864e5, status: 'active',
    images: urls, author: { id: -1, name: user.name, verified: user.verified, rating: null, online: true }, proposalCount: 0, views: 0, rsvpCount: 0,
  };
  const ends = new Date(f.expiresAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const goals = donation ? [10000, 50000, 100000, 250000] : [500, 1000, 2000, 5000];
  const rows = [
    ['Goal', `${f.intent === 'offer' ? 'Offer' : 'Request'} · ${CATS[f.category].label}${f.subcategory ? ` · ${f.subcategory}` : ''}`, 1],
    ['Headline', f.title, 1], ['Photos', files.length ? `${files.length} added` : 'None', 1],
    [donation ? 'Goal amount' : 'Budget', donation ? inr(f.goalAmount || 0) : f.price !== '' ? inr(f.price) : 'Open to quotes', 2],
    ['Stays up until', ends, 2], ['Where', `${f.areaLabel || 'Nearby'} · within ${f.radiusKm} km`, 3],
  ];

  return (
    <div className="mx-auto w-full max-w-[64rem] px-4 md:px-0">
      <header className="sticky top-0 z-20 -mx-4 bg-background px-4 pt-[max(.5rem,env(safe-area-inset-top))] pb-3 md:static md:mx-0 md:bg-transparent md:px-0 md:pt-0 md:pb-5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => nav(-1)} aria-label="Close" className="press grid size-10 shrink-0 place-items-center rounded-full border bg-card"><X className="size-5" /></button>
          <b className="font-display text-lg md:text-xl">Create a wish</b><span className="flex-1" />
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-primary md:hidden">Step {step} of 4</span>
        </div>
        <ol className="mt-3 grid grid-cols-4 gap-2" aria-label="Progress">
          {STEPS.map(([label, Icon], i) => {
            const n = i + 1; const done = step > n; const cur = step === n;
            return (
              <li key={label}><button type="button" disabled={!done} onClick={() => setStep(n)} aria-current={cur ? 'step' : undefined} className="grid w-full gap-1.5 text-left disabled:cursor-default">
                <span className={cn('h-1.5 rounded-full transition-colors', done || cur ? 'bg-primary' : 'bg-border')} />
                <span className={cn('flex items-center gap-1.5 text-[12px] font-semibold md:text-[13px]', cur ? 'text-primary' : done ? 'text-foreground' : 'text-muted-foreground')}>
                  <span className={cn('grid size-5 place-items-center rounded-full', done ? 'bg-primary text-primary-foreground' : cur ? 'bg-accent' : 'bg-secondary')}>{done ? <Check className="size-3" strokeWidth={3} /> : <Icon className="size-3" />}</span><span className="hidden sm:inline">{label}</span></span></button></li>);
          })}
        </ol>
      </header>

      <div className="grid gap-6 pb-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-8">
        <section className="grid content-start gap-6">
          {step === 1 && (<>
            <Heading kicker="Step 1 · Goal" title="What would you like to do?">Neighbours within your distance will see it, even if they don’t follow you.</Heading>
            <div className="grid grid-cols-2 gap-3">
              {[['request', Sparkles, 'Request', 'I need something'], ['offer', Handshake, 'Offer', 'I can help or sell']].map(([k, I, t, s]) => {
                const on = f.intent === k;
                return (
                  <button key={k} aria-pressed={on} onClick={() => set('intent', k)} className={cn('press grid gap-3 rounded-3xl border-2 p-4 text-left transition md:p-5', on ? (k === 'request' ? 'border-primary bg-primary text-primary-foreground shadow-md' : 'border-lime bg-lime text-[#14210a] shadow-md') : 'bg-card hover:bg-secondary')}>
                    <span className="flex items-center justify-between"><span className={cn('grid size-11 place-items-center rounded-2xl', on ? 'bg-white/20' : 'bg-accent text-primary')}><I className="size-6" /></span>{on && <Check className="size-5" strokeWidth={3} />}</span>
                    <span><b className="block font-display text-lg">{t}</b><span className={cn('text-sm', on ? 'opacity-85' : 'text-muted-foreground')}>{s}</span></span></button>);
              })}
            </div>
            <div className="grid gap-2.5"><span className="text-sm font-semibold">What kind of wish is it?</span>
              <div className="grid grid-cols-3 gap-2.5">{Object.entries(CATS).map(([k, c]) => {
                const on = f.category === k; const I = c.icon;
                return (
                  <button key={k} aria-pressed={on} onClick={() => { set('category', k); set('subcategory', ''); }} className={cn('press relative grid content-start justify-items-center gap-1.5 rounded-2xl border-2 px-1.5 py-3.5 text-center transition', on ? 'border-primary bg-accent' : 'bg-card hover:bg-secondary')}>
                    {on && <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3" strokeWidth={3} /></span>}
                    <span className={cn('grid size-12 place-items-center rounded-2xl', on ? 'bg-primary text-primary-foreground' : 'bg-accent text-primary')}><I className="size-6" /></span>
                    <b className="text-[14px]">{c.label}</b><span className="text-[11px] leading-tight text-muted-foreground">{HINTS[k]}</span></button>);
              })}</div></div>
            <Field label="Headline" action={<button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-primary" onClick={() => set('title', SUGGEST[f.category])}><Sparkles className="size-3.5" />Suggest</button>}>
              {(id) => <Input id={id} value={f.title} maxLength={140} onChange={(e) => set('title', e.target.value)} placeholder={SUGGEST[f.category]} className="h-12 text-base" />}</Field>
            <div className="grid gap-2.5"><span className="text-sm font-semibold">Photos <span className="font-normal text-muted-foreground">· optional, up to {MAX_IMAGES}. A clear photo helps neighbours understand faster.</span></span>
              <div className="grid grid-cols-4 gap-2.5">
                {urls.map((u, i) => (
                  <div key={u} className="relative aspect-square overflow-hidden rounded-2xl border"><img src={u} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                    {i === 0 && <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">Cover</span>}
                    <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-white"><X className="size-3.5" /></button></div>))}
                {files.length < MAX_IMAGES && (
                  <label className={cn('press grid aspect-square cursor-pointer place-items-center content-center gap-1 rounded-2xl border-2 border-dashed border-primary/40 bg-accent/60 text-center text-primary hover:bg-accent', !files.length && 'col-span-4 aspect-auto min-h-28 py-6 md:col-span-2 md:aspect-square md:min-h-0')}>
                    <ImagePlus className="size-7" /><span className="text-[13px] font-bold">{files.length ? 'Add' : 'Add photos'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pick} /></label>)}
              </div></div>
          </>)}

          {step === 2 && (<>
            <Heading kicker="Step 2 · Details" title="Add the details">The more specific you are, the better the proposals.</Heading>
            <Field label="Describe it" optional hint="Put each point on its own line and it shows as bullets.">{(id) => <Textarea id={id} rows={4} maxLength={5000} value={f.body} onChange={(e) => set('body', e.target.value)} placeholder="Timing, requirements, anything a neighbour should know." />}</Field>
            <div className="grid gap-2.5"><span className="text-sm font-semibold">Sub-category <span className="font-normal text-muted-foreground">· optional</span></span>
              <div className="flex flex-wrap gap-2">{SUBS[f.category].map((x) => <Pick key={x} on={f.subcategory === x} onClick={() => set('subcategory', f.subcategory === x ? '' : x)}>{x}</Pick>)}</div></div>
            <div className="grid gap-2.5"><span className="text-sm font-semibold">{donation ? 'Fundraising goal' : 'Budget'} {!donation && <span className="font-normal text-muted-foreground">· optional</span>}</span>
              <div className="flex flex-wrap gap-2">{goals.map((g) => <Pick key={g} on={Number(donation ? f.goalAmount : f.price) === g} onClick={() => set(donation ? 'goalAmount' : 'price', g)}>{inr(g)}</Pick>)}</div>
              <div className="relative"><span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-semibold text-muted-foreground">₹</span>
                <Input aria-label={donation ? 'Goal amount' : 'Budget'} type="number" inputMode="numeric" min={donation ? 1 : 0} value={donation ? f.goalAmount : f.price} onChange={(e) => set(donation ? 'goalAmount' : 'price', e.target.value)} placeholder={donation ? 'Or type an amount' : 'Or type an amount, leave empty to get quotes'} className="h-12 pl-8 text-base" /></div></div>
            <div className="grid gap-2.5"><span className="text-sm font-semibold">How long should it stay up?</span>
              <div className="flex flex-wrap gap-2">{DURATIONS.map(([d, l]) => <Pick key={d} on={f.days === d} onClick={() => { set('days', d); set('expiresAt', inDays(d)); }}>{l}</Pick>)}</div>
              <p className="text-sm text-muted-foreground">It disappears for everyone on <b className="text-foreground">{ends}</b>.</p>
              <details className="text-sm"><summary className="cursor-pointer font-semibold text-primary">Pick an exact date</summary>
                <Input aria-label="End date" type="datetime-local" className="mt-2" value={f.expiresAt} min={inDays(0)} max={inDays(90)} onChange={(e) => { set('days', 0); set('expiresAt', e.target.value); }} /></details></div>
            {donation && <Alert variant="warning"><AlertDescription>Donation requests are reviewed for identity and need before they go live.</AlertDescription></Alert>}
          </>)}

          {step === 3 && (<>
            <Heading kicker="Step 3 · Where" title="Who should see it?">Only people inside this distance will find your wish.</Heading>
            <div className="flex items-center gap-3 rounded-3xl border bg-card p-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-primary"><MapPin className="size-6" /></span>
              <div className="min-w-0 flex-1"><span className="text-xs font-semibold text-muted-foreground">Your area</span>
                <Input aria-label="Area name" value={f.areaLabel} maxLength={80} onChange={(e) => set('areaLabel', e.target.value)} placeholder="Kondapur" className="mt-1 h-10 border-0 bg-muted px-3 font-semibold" /></div>
              <Button variant="outline" size="icon" disabled={locating} onClick={useMyLocation} aria-label="Use my current location" title="Use my current location" className="size-11 shrink-0 rounded-full"><LocateFixed className={cn(locating && 'animate-pulse')} /></Button>
            </div>
            <div className="grid gap-2.5"><span className="text-sm font-semibold">Visible within</span>
              <div className="grid gap-2.5 sm:grid-cols-3">{RADII.map(([r, l]) => {
                const on = Number(f.radiusKm) === r;
                return (
                  <button key={r} aria-pressed={on} onClick={() => set('radiusKm', r)} className={cn('press flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition sm:grid sm:gap-1', on ? 'border-primary bg-accent' : 'bg-card hover:bg-secondary')}>
                    <b className={cn('font-display text-2xl', on && 'text-primary')}>{r}<span className="text-base"> km</span></b><span className="text-sm text-muted-foreground">{l}</span>{on && <Check className="ml-auto size-5 text-primary sm:hidden" strokeWidth={3} />}</button>);
              })}</div></div>
            {user.lat == null && <Alert variant="destructive"><AlertDescription>We need your location so neighbours can find this wish. Tap the location button above.</AlertDescription></Alert>}
          </>)}

          {step === 4 && (<>
            <Heading kicker="Step 4 · Review" title="Ready to post?">Check how it looks to neighbours, then post it.</Heading>
            <ul className="divide-y overflow-hidden rounded-3xl border bg-card">
              {rows.map(([k, v, to]) => (
                <li key={k} className="flex items-center gap-3 px-4 py-3"><span className="w-28 shrink-0 text-sm text-muted-foreground">{k}</span><b className="min-w-0 flex-1 truncate text-[15px]">{v}</b>
                  <button type="button" onClick={() => setStep(to)} className="text-sm font-semibold text-primary">Edit</button></li>))}
            </ul>
          </>)}
          {err && <Alert variant="destructive"><AlertDescription>{err}</AlertDescription></Alert>}
        </section>

        <aside aria-label="Preview" className={cn('grid gap-2.5 lg:sticky lg:top-6', step < 4 && 'max-lg:hidden', step === 4 && 'max-lg:order-first')}>
          <span className="text-[12px] font-bold tracking-widest text-muted-foreground uppercase">How neighbours will see it</span>
          <WishCard post={preview} preview />
        </aside>
      </div>

      <footer className="sticky bottom-0 z-20 -mx-4 border-t bg-card/95 px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))] backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:pb-0 lg:max-w-[calc(100%-23rem)]">
        <div className="flex items-center gap-3">
          {step === 1 ? <Button variant="outline" className="h-12 rounded-full px-6" onClick={() => nav(-1)}>Cancel</Button> : <Button variant="outline" className="h-12 rounded-full px-5" onClick={() => setStep(step - 1)}><ArrowLeft />Back</Button>}
          {step < 4 ? <Button className="h-12 flex-1 rounded-full text-base" disabled={!ok} onClick={() => { setErr(''); setStep(step + 1); window.scrollTo?.({ top: 0 }); document.querySelector('main')?.scrollTo?.({ top: 0 }); }}>Continue<ArrowRight /></Button>
            : <Button className="h-12 flex-1 rounded-full text-base" disabled={busy} onClick={submit}><Rocket />{busy ? 'Posting…' : 'Post my wish'}</Button>}
        </div>
      </footer>
    </div>
  );
}
