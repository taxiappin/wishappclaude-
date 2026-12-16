import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArtTile } from '@/components/brand/CategoryArt';
import { Logo } from '@/components/brand/Logo';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await (mode === 'login' ? login(f.email, f.password) : register(f)); } catch (x) { setErr(x.message); setBusy(false); } };
  return (
    <div className="mx-auto grid min-h-dvh max-w-md content-center gap-6 px-5 py-10">
      <div className="grid gap-4">
        <Logo size={40} />
        <div className="flex -space-x-3" aria-hidden>{['service', 'sell', 'task', 'donation'].map((c, i) => <ArtTile key={c} cat={c} size={56} className="rounded-2xl border-[3px] border-background shadow-md" style={{ zIndex: 4 - i }} />)}</div>
        <h1 className="display tilt-lg text-[3.2rem]">Don't search for it.<br /><span className="text-primary">Just wish for it.</span></h1>
        <p className="telugu text-xl">మీ కోరిక, మీ వీధి తీరుస్తుంది</p>
        <p className="text-muted-foreground">Post what you need, sell or offer. Neighbours within 10, 20 or 50 km reply with proposals.</p>
      </div>
      <Card className="rounded-3xl p-5"><form className="grid gap-4" onSubmit={submit}>
        {mode === 'register' && <Field label="Your name">{(id) => <Input id={id} required minLength={2} value={f.name} onChange={set('name')} autoComplete="name" />}</Field>}
        <Field label="Email">{(id) => <Input id={id} type="email" required value={f.email} onChange={set('email')} autoComplete="email" />}</Field>
        <Field label="Password" hint={mode === 'register' ? 'At least 8 characters.' : undefined}>{(id) => <Input id={id} type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />}</Field>
        {err && <Alert variant="destructive"><AlertDescription>{err}</AlertDescription></Alert>}
        <Button size="lg" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</Button>
        <div className="flex items-center justify-between text-sm">
          <Button type="button" variant="link" className="h-auto p-0" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>{mode === 'login' ? 'Create an account' : 'I already have an account'}</Button>
          {mode === 'login' && <Link to="/forgot" className="font-semibold text-primary hover:underline">Forgot password?</Link>}
        </div>
      </form></Card>
    </div>
  );
}
