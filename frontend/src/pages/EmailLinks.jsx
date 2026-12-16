import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

const Page = ({ title, children }) => <div className="mx-auto grid min-h-dvh max-w-md content-center gap-5 px-5 py-10"><h1 className="display tilt text-[2.4rem]">{title}</h1>{children}</div>;

export function VerifyEmail() {
  const [params] = useSearchParams();
  const { user, setUser } = useAuth();
  const [state, setState] = useState('working');
  useEffect(() => {
    let live = true;
    api.post('/auth/verify-email', { token: params.get('token') ?? '' }).then(async () => { if (live) { setState('ok'); if (user) setUser((await api.get('/auth/me')).user); } }).catch((e) => live && setState(e.message));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Page title="Email verification">
      {state === 'working' && <p className="text-muted-foreground">Verifying…</p>}
      {state === 'ok' && <Alert variant="success"><AlertDescription>Your email is verified. You can now post wishes, reply and chat.</AlertDescription></Alert>}
      {state !== 'ok' && state !== 'working' && <Alert variant="destructive"><AlertDescription>{state}. Log in and choose Resend to get a new link.</AlertDescription></Alert>}
      <Link to="/" className={buttonVariants({ size: 'lg' })}>Continue to Wishapp</Link>
    </Page>
  );
}
export function ForgotPassword() {
  const [email, setEmail] = useState(''); const [sent, setSent] = useState(false); const [err, setErr] = useState('');
  const submit = async (e) => { e.preventDefault(); setErr(''); try { await api.post('/auth/forgot-password', { email }); setSent(true); } catch (x) { setErr(x.message); } };
  return (
    <Page title="Reset your password">
      {sent ? <Alert variant="success"><AlertDescription>If an account exists for <b>{email}</b>, a reset link is on its way. It works for one hour.</AlertDescription></Alert> : (
        <form className="grid gap-4" onSubmit={submit}><Field label="Email">{(id) => <Input id={id} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
          {err && <Alert variant="destructive"><AlertDescription>{err}</AlertDescription></Alert>}<Button size="lg">Send reset link</Button></form>)}
      <Link to="/" className="text-sm font-semibold text-primary hover:underline">Back to log in</Link>
    </Page>
  );
}
export function ResetPassword() {
  const [params] = useSearchParams();
  const [pw, setPw] = useState(''); const [done, setDone] = useState(false); const [err, setErr] = useState('');
  const submit = async (e) => { e.preventDefault(); setErr(''); try { await api.post('/auth/reset-password', { token: params.get('token') ?? '', password: pw }); setDone(true); } catch (x) { setErr(x.message); } };
  return (
    <Page title="Choose a new password">
      {done ? <Alert variant="success"><AlertDescription>Password updated. Other devices were logged out.</AlertDescription></Alert> : (
        <form className="grid gap-4" onSubmit={submit}><Field label="New password" hint="At least 8 characters.">{(id) => <Input id={id} type="password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />}</Field>
          {err && <Alert variant="destructive"><AlertDescription>{err}</AlertDescription></Alert>}<Button size="lg">Update password</Button></form>)}
      <Link to="/" className="text-sm font-semibold text-primary hover:underline">Go to log in</Link>
    </Page>
  );
}
