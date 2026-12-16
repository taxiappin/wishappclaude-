import { LogOut, MapPin, Moon, Plus, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { UserAvatar } from '@/components/social/bits';
import { catOptions, Chips } from '@/components/social/FilterSheet';
import PushToggle from '@/components/PushToggle';
import { useLocate } from '@/components/useLocation';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTheme } from '@/lib/theme';

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const nav = useNavigate();
  const { locate, busy } = useLocate();
  const [theme, setTheme] = useTheme();
  const [services, setServices] = useState([]);
  const [s, setS] = useState({ title: '', description: '' });
  useEffect(() => { api.get('/users/me/services').then((r) => setServices(r.services)); }, []);
  const patch = async (b) => { try { setUser((await api.patch('/users/me', b)).user); } catch (e) { toast.error(e.message); } };
  const toggleTopic = (k) => patch({ interests: user.interests.includes(k) ? user.interests.filter((x) => x !== k) : [...user.interests, k] });
  const add = async (e) => {
    e.preventDefault();
    try { const { service } = await api.post('/users/me/services', s); setServices([service, ...services]); setS({ title: '', description: '' }); setUser({ ...user, isProvider: true }); toast.success('Service added'); } catch (x) { toast.error(x.message); }
  };
  const del = async (id) => { await api.del(`/users/me/services/${id}`); setServices(services.filter((x) => x.id !== id)); };
  return (
    <div className="grid gap-4">
      <h1 className="display tilt text-[2.4rem]">Profile</h1>
      <Card className="gap-4 p-4">
        <div className="flex items-center gap-3"><UserAvatar name={user.name} className="size-14 text-lg" /><div className="min-w-0 flex-1"><h2 className="truncate text-lg font-semibold">{user.name}</h2><p className="truncate text-sm text-muted-foreground">{user.email}{user.emailVerified && ' · verified'}</p></div>
          <Button variant="outline" size="sm" onClick={() => nav(`/people/${user.id}`)}>View</Button></div>
        <Field label="Area name">{(id) => <Input id={id} defaultValue={user.areaLabel} maxLength={80} placeholder="Kondapur" onBlur={(e) => e.target.value !== user.areaLabel && patch({ areaLabel: e.target.value })} />}</Field>
        <Button variant="outline" disabled={busy} onClick={locate}><MapPin />{busy ? 'Locating…' : user.lat != null ? 'Update location' : 'Set location'}</Button>
        {user.role === 'admin' && <Link to="/admin" className={buttonVariants({ variant: 'secondary' })}><ShieldCheck />Review queue</Link>}
      </Card>
      <Card className="gap-3 p-4"><h2 className="font-semibold">Appearance</h2>
        <Tabs value={theme} onValueChange={setTheme}><TabsList><TabsTrigger value="light"><Sun className="size-4" />Light</TabsTrigger><TabsTrigger value="dark"><Moon className="size-4" />Dark</TabsTrigger><TabsTrigger value="system">System</TabsTrigger></TabsList></Tabs></Card>
      <Card className="gap-4 p-4"><h2 className="font-semibold">Notifications</h2>
        <div className="flex items-center justify-between gap-4"><div><Label htmlFor="em">Email me about activity</Label><p className="text-sm text-muted-foreground">{user.emailVerified ? 'New proposals, chats and donations.' : 'Verify your email to receive these.'}</p></div>
          <Switch id="em" checked={user.emailNotifications} onCheckedChange={(v) => patch({ emailNotifications: v })} /></div><PushToggle /></Card>
      <Card className="gap-3 p-4"><h2 className="font-semibold">Topics I care about</h2><p className="text-sm text-muted-foreground">Your feed shows only these. Leave empty to see everything.</p>
        <div className="flex flex-wrap gap-2">{catOptions.map((o) => (
          <button key={o.value} aria-pressed={user.interests.includes(o.value)} onClick={() => toggleTopic(o.value)} className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium ${user.interests.includes(o.value) ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-accent'}`}><o.icon className="size-4" />{o.label}</button>))}</div></Card>
      <Card className="gap-3 p-4"><h2 className="font-semibold">My services and shop</h2>
        {services.map((x) => <div key={x.id} className="flex items-center justify-between gap-2"><span><b>{x.title}</b> <span className="text-sm text-muted-foreground">{x.description}</span></span><Button variant="ghost" size="icon-sm" aria-label={`Remove ${x.title}`} onClick={() => del(x.id)}><Trash2 /></Button></div>)}
        <form className="grid gap-3" onSubmit={add}><Field label="Service or shop name">{(id) => <Input id={id} required minLength={2} value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />}</Field>
          <Field label="Short description" optional>{(id) => <Input id={id} value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} />}</Field><Button variant="outline"><Plus />Add</Button></form></Card>
      <Button variant="ghost" onClick={logout}><LogOut />Log out</Button>
    </div>
  );
}
