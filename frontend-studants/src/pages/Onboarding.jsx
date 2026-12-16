import { ArrowRight, MapPin, Search, Sparkles, Users } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { ArtTile } from '@/components/brand/CategoryArt';
import { Logo } from '@/components/brand/Logo';
import { catOptions, Chips } from '@/components/social/FilterSheet';
import { useLocate } from '@/components/useLocation';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { areaName } from '@/meta';

const POINTS = [[Search, 'Post a wish', 'Tell your neighbourhood what you need, sell or offer.'], [Users, 'Get proposals', 'Nearby shops and people reply with their best quote.'], [Sparkles, 'Pick the best', 'Chat, compare, and choose. Posts expire when you say.']];

/** First-run flow: welcome, location, interests. Shown until the user has a location. */
export default function Onboarding() {
  const { user, setUser } = useAuth();
  const { locate, busy, error } = useLocate();
  const [step, setStep] = useState(0);
  const [area, setArea] = useState(user.areaLabel);
  const [picked, setPicked] = useState([]);
  const toggle = (k) => setPicked((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  const useGps = async () => { const u = await locate(); if (u) { const name = await areaName(u.lat, u.lng); if (name) setArea(name); setStep(2); } };
  const finish = async () => setUser((await api.patch('/users/me', { areaLabel: area, interests: picked })).user);
  return (
    <div className="mx-auto flex min-h-dvh max-w-[30rem] flex-col bg-background md:max-w-[36rem] md:justify-center">
      <div className="flex items-center justify-between px-5 pt-5"><Logo size={32} />
        <div className="flex gap-1.5" aria-label={`Step ${step + 1} of 3`}>{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-primary' : 'w-1.5 bg-border'}`} />)}</div></div>
      <div className="flex flex-1 flex-col justify-center gap-6 px-5 py-8 page-in" key={step}>
        {step === 0 && (<>
          <div className="relative mx-auto grid h-48 w-full place-items-center rounded-3xl bg-accent">
            <div className="flex -space-x-4">{['service', 'sell', 'task'].map((c, i) => <ArtTile key={c} cat={c} size={84} className={`border-4 border-white bg-white text-primary shadow-lg ${i === 1 ? 'z-10 -translate-y-3' : ''}`} />)}</div></div>
          <div className="grid gap-2"><h1 className="title-1 text-[30px]">Don't search for it.<br />Just wish for it.</h1>
            <p className="text-muted-foreground">Post a wish and your neighbourhood fulfils it.</p></div>
          <ul className="grid gap-3">{POINTS.map(([I, t, d]) => <li key={t} className="flex items-center gap-3.5"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-primary"><I className="size-6" /></span><span className="leading-snug"><b className="block">{t}</b><span className="text-sm text-muted-foreground">{d}</span></span></li>)}</ul>
        </>)}
        {step === 1 && (<>
          <span className="grid size-20 place-items-center rounded-full bg-accent text-primary"><MapPin className="size-10" /></span>
          <div className="grid gap-2"><h1 className="title-1 text-[30px]">Where are you?</h1><p className="text-muted-foreground">We only show wishes within 10, 20 or 50 km of you. Your exact location is never shown to others.</p></div>
          <Button size="lg" disabled={busy} onClick={useGps}><MapPin />{busy ? 'Locating…' : 'Use my current location'}</Button>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        </>)}
        {step === 2 && (<>
          <div className="grid gap-2"><h1 className="title-1 text-[30px]">What are you into?</h1><p className="text-muted-foreground">Pick a few topics for your feed. You can change this any time.</p></div>
          <div className="grid gap-1.5"><label htmlFor="area" className="text-sm font-semibold">Your area</label><Input id="area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Kondapur" /></div>
          <Chips selected={picked} onChange={toggle} options={catOptions.map((o) => ({ ...o, label: o.label }))} />
        </>)}
      </div>
      <div className="grid gap-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {step === 0 && <Button size="lg" onClick={() => setStep(1)}>Get started<ArrowRight /></Button>}
        {step === 2 && <Button size="lg" onClick={finish}>{picked.length ? 'Show my feed' : 'Skip and show everything'}<ArrowRight /></Button>}
        {step === 1 && <Button variant="ghost" onClick={() => setStep(0)}>Back</Button>}
      </div>
    </div>
  );
}
