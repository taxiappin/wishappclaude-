import { ArrowLeftRight, Building2, ChevronDown, ChevronRight, Globe, LogOut, MapPin, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import SOSButton from '@/components/SOSButton';
import Referral from '@/components/Referral';
import { SavedSearchesList } from '@/components/SavedSearches';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { CATS, priceText } from '@/meta';
import Hub from '@/components/social/Hub';
import PushToggle from '@/components/PushToggle';
import { getTheme, setTheme } from '@/theme';
import { UserAvatar } from '@/components/social/bits';
import { catOptions, Chips } from '@/components/social/FilterSheet';
import { useLocate } from '@/components/useLocation';
import { Switch } from '@/components/ui/switch';

const Section = ({ title, children, footer }) => <section className="grid gap-1.5">{title && <h2 className="section-title">{title}</h2>}<div className="group">{children}</div>{footer && <p className="footnote px-4 text-muted-foreground">{footer}</p>}</section>;
const Toggle = ({ label, checked, onChange, id }) => <div className="cell"><label htmlFor={id} className="flex-1">{label}</label><Switch id={id} checked={checked} onCheckedChange={onChange} /></div>;

export default function Profile() {
  const { user, setUser, logout } = useAuth(); const nav = useNavigate(); const { locate, busy } = useLocate(); 
  const [theme, setT] = useState(getTheme()); const [today, setToday] = useState(false);
  const [services, setServices] = useState([]); const [s, setS] = useState({ title: '', description: '', category: 'service', price: '', unit: 'job' }); const [area, setArea] = useState(user.areaLabel);
  useEffect(() => { api.get('/users/me/services').then((r) => setServices(r.services)); }, []);
  const patch = async (b) => { try { setUser((await api.patch('/users/me', b)).user); } catch (e) { toast.error(e.message); } };
  const toggleTopic = (k) => patch({ interests: user.interests.includes(k) ? user.interests.filter((x) => x !== k) : [...user.interests, k] });
  const add = async (e) => { e.preventDefault(); try { const { service } = await api.post('/users/me/services', { ...s, price: s.price === '' ? null : Number(s.price) }); setServices([service, ...services]); setS({ title: '', description: '', category: 'service', price: '', unit: 'job' }); setUser({ ...user, isProvider: true }); toast.success('Service added'); } catch (x) { toast.error(x.message); } };
  return (
    <div className="grid gap-6">
      <div className="grid gap-3"><button aria-expanded={today} onClick={() => setToday((v) => !v)} className="group flex h-12 items-center justify-between rounded-2xl border bg-card px-4 font-semibold"><span>Today overview</span><ChevronDown className={`size-5 text-muted-foreground transition-transform ${today ? 'rotate-180' : ''}`} /></button>
        {today && <Hub user={user} />}</div>
            <div className="group"><button className="cell icon py-3" onClick={() => nav(`/people/${user.id}`)}><UserAvatar name={user.name} className="size-16 text-xl" /><div className="min-w-0 flex-1"><div className="title-3 truncate">{user.name}</div><div className="subhead truncate text-muted-foreground">{user.email}{user.emailVerified && ' · verified'}</div></div><ChevronRight className="size-5 text-muted-foreground" /></button></div>

      <Section title="Location">
        <label className="cell"><span className="w-24 shrink-0">Area</span><input className="min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-muted-foreground" value={area} onChange={(e) => setArea(e.target.value)} onBlur={() => area !== user.areaLabel && patch({ areaLabel: area })} placeholder="Kondapur" maxLength={80} /></label>
        <button className="cell text-primary" onClick={locate} disabled={busy}><MapPin className="size-5" />{busy ? 'Locating…' : user.lat != null ? 'Update my location' : 'Set my location'}</button>
        {user.role === 'admin' && <Link to="/admin" className="cell"><ShieldCheck className="size-5 text-primary" /><span className="flex-1">Review queue</span><ChevronRight className="size-5 text-muted-foreground" /></Link>}
      </Section>

      {import.meta.env.VITE_DEMO && <p className="rounded-2xl bg-accent p-3 text-sm text-accent-foreground">Demo mode: this runs on sample data and nothing is saved.</p>}
      <Section title="Appearance">
        <div className="cell"><div className="grid w-full grid-cols-3 gap-1 rounded-xl bg-secondary p-1" role="radiogroup" aria-label="Theme">
          {['system', 'light', 'dark'].map((t) => <button key={t} role="radio" aria-checked={theme === t} onClick={() => { setTheme(t); setT(t); }} className={`h-9 rounded-lg text-sm font-semibold capitalize ${theme === t ? 'bg-card shadow' : 'text-muted-foreground'}`}>{t}</button>)}</div></div>
      </Section>
      <Section title="Notifications">
        <Toggle id="em" label="Email about activity" checked={user.emailNotifications} onChange={(v) => patch({ emailNotifications: v })} />
        <div className="cell py-3"><div className="w-full"><PushToggle /></div></div>
      </Section>

      <section className="grid gap-2"><h2 className="section-title">Topics I care about</h2><div className="rounded-[12px] bg-card p-4"><Chips selected={user.interests} onChange={toggleTopic} options={catOptions} /></div><p className="footnote px-4 text-muted-foreground">Your feed shows only these. Leave empty to see everything.</p></section>

      <Section title="My services and shop">
        {services.map((x) => <div key={x.id} className="cell"><div className="min-w-0 flex-1"><div className="truncate">{x.title}</div><div className="footnote truncate text-muted-foreground">{priceText(x)}{x.description && ` · ${x.description}`}</div></div><button aria-label={`Remove ${x.title}`} className="text-destructive" onClick={async () => { await api.del(`/users/me/services/${x.id}`); setServices(services.filter((y) => y.id !== x.id)); }}><Trash2 className="size-5" /></button></div>)}
        <form onSubmit={add}>
          <label className="cell"><span className="w-24 shrink-0">Name</span><input className="min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-muted-foreground" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} placeholder="Shop or service" required minLength={2} /></label>
          <label className="cell"><span className="w-24 shrink-0">About</span><input className="min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-muted-foreground" value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} placeholder="Optional" /></label>
          <label className="cell"><span className="w-24 shrink-0">Category</span><select className="min-w-0 flex-1 bg-transparent text-right outline-none" value={s.category} onChange={(e) => setS({ ...s, category: e.target.value })}>{Object.entries(CATS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select></label>
          <label className="cell"><span className="w-24 shrink-0">Price (₹)</span><input className="min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-muted-foreground" inputMode="numeric" type="number" min="0" value={s.price} onChange={(e) => setS({ ...s, price: e.target.value })} placeholder="Leave empty for quote" /><select aria-label="Per" className="bg-transparent outline-none" value={s.unit} onChange={(e) => setS({ ...s, unit: e.target.value })}><option value="job">/ job</option><option value="hour">/ hour</option><option value="day">/ day</option></select></label>
          <button className="cell text-primary disabled:opacity-40" disabled={s.title.trim().length < 2}><Plus className="size-5" />Add service</button>
        </form>
      </Section>

      <Section title="Emergency">
        <div className="cell py-3"><SOSButton /></div>
      </Section>

      <Section title="Invite friends">
        <div className="cell py-3"><div className="w-full"><Referral /></div></div>
      </Section>

      <Section title="Saved searches">
        <div className="cell py-3"><div className="w-full"><SavedSearchesList /></div></div>
      </Section>

      <Section title="More">
        <Link to="/business-profile" className="cell"><Building2 className="size-5 text-primary" /><span className="flex-1">Business profile</span><ChevronRight className="size-4 text-muted" /></Link>
        <Link to="/skill-exchange" className="cell"><ArrowLeftRight className="size-5 text-primary" /><span className="flex-1">Skill exchange</span><ChevronRight className="size-4 text-muted" /></Link>
        <div className="cell"><Globe className="size-5 text-primary" /><span className="flex-1">Language</span>
          <select className="bg-transparent text-sm outline-none" value={user.language || 'en'} onChange={e => { api.patch('/language', { language: e.target.value }); setUser({ ...user, language: e.target.value }); }}>
            <option value="en">English</option><option value="te">Telugu</option><option value="hi">Hindi</option>
          </select>
        </div>
      </Section>

      <div className="group"><button className="cell justify-center text-destructive" onClick={logout}><LogOut className="size-5" />Log out</button></div>
    </div>
  );
}
