import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth';
import { LogoMark } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';

export default function AuthPage({ initial = 'login' }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState(initial); const [f, setF] = useState({ name: '', email: '', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await (mode === 'login' ? login(f.email, f.password) : register(f)); } catch (x) { setErr(x.message); setBusy(false); } };
  const Field = ({ label, ...p }) => <label className="grid gap-1.5"><span className="text-[13px] font-semibold text-muted-foreground">{label}</span><input className="h-12 rounded-xl border border-input bg-card px-4 text-[16px] outline-none focus:border-primary focus:ring-[3px] focus:ring-ring" {...p} /></label>;
  return (
    <div className="mx-auto grid min-h-dvh max-w-[30rem] content-center gap-7 bg-background px-5 py-10 md:max-w-[34rem] lg:max-w-[64rem] lg:grid-cols-2 lg:items-center lg:gap-14">
      <div className="grid gap-4"><LogoMark size={64} />
        <h1 className="title-1 text-[30px]">Don't search for it.<br />Just wish for it.</h1>
        <p className="callout text-muted-foreground">Post what you need, sell or offer. Neighbours within 10, 20 or 50 km reply with proposals.</p></div>
      <form className="card-surface grid gap-4 p-5" onSubmit={submit}>
        {mode === 'register' && <Field label="Your name" required minLength={2} value={f.name} onChange={set('name')} autoComplete="name" />}
        <Field label="Email" type="email" required value={f.email} onChange={set('email')} autoComplete="email" />
        <Field label="Password" type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {err && <p className="rounded-xl bg-destructive/10 px-4 py-3 text-[14px] text-destructive" role="alert">{err}</p>}
        <Button size="lg" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</Button>
        <div className="flex items-center justify-between text-[14px] font-semibold"><button type="button" className="text-primary" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>{mode === 'login' ? 'Create an account' : 'I have an account'}</button>{mode === 'login' && <Link to="/forgot" className="text-primary">Forgot password?</Link>}</div>
      </form>
    </div>
  );
}
