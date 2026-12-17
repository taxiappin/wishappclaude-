import { ChevronDown, ChevronLeft, Compass, History, House, LogOut, MessageCircle, Plus, Search, Settings, TriangleAlert } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from './api';
import { useAuth } from './auth';
import { Glyph } from '@/components/brand/Logo';
import LocationChip from '@/components/social/LocationChip';
import NotificationBell from '@/components/social/NotificationBell';
import { SearchBox, SearchResults, useSearch } from '@/components/social/Search';
import SideProfile from '@/components/social/SideProfile';
import { UserAvatar } from '@/components/social/bits';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import Activity from './pages/Activity';
import AddWish from './pages/AddWish';
import Admin from './pages/Admin';
import AuthPage from './pages/AuthPage';
import Chats from './pages/Chats';
import { ForgotPassword, ResetPassword, VerifyEmail } from './pages/EmailLinks';
import Feed from './pages/Feed';
import Landing from './pages/Landing';
import Onboarding from './pages/Onboarding';
import Person from './pages/Person';
import PostDetail from './pages/PostDetail';
import Profile from './pages/Profile';

const Discover = lazy(() => import('./pages/Discover'));
const SkillExchange = lazy(() => import('./pages/SkillExchange'));
const BusinessProfilePage = lazy(() => import('./pages/BusinessProfile'));
import InstallPrompt from './components/InstallPrompt';
const TABS = [['/', 'Wishes', House], ['/discover', 'Discover', Compass], ['/add', 'Add Wish', Plus], ['/chats', 'Chats', MessageCircle], ['/activity', 'My Activity', History]];
const TITLES = { '/chats': 'Chats', '/activity': 'Activity', '/discover': 'Discover' };
const DETAIL_TITLES = { '/profile': 'Profile', '/admin': 'Review queue' };

function VerifyBanner() {
  const { user } = useAuth(); const [sent, setSent] = useState(false);
  if (user.emailVerified) return null;
  return (
    <div className="mb-3 flex items-center gap-3 rounded-2xl bg-accent p-3.5 text-[14px] text-accent-foreground"><TriangleAlert className="size-5 shrink-0" />
      <span className="flex-1">Verify <b>{user.email}</b> to post, reply and chat.</span>
      {!sent && <button className="font-semibold underline" onClick={async () => { await api.post('/auth/resend-verification').catch(() => {}); setSent(true); toast.success('Verification email sent'); }}>Resend</button>}</div>
  );
}
function SearchDialog({ open, onOpenChange }) {
  const [q, setQ] = useState(''); const nav = useNavigate(); const res = useSearch(q);
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setQ(''); }}><DialogContent className="top-16 translate-y-0 gap-2 p-3"><DialogTitle className="sr-only">Search</DialogTitle>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); onOpenChange(false); nav(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : '/'); }}><Input autoFocus aria-label="Search" placeholder="Wishes, people, shops" value={q} onChange={(e) => setQ(e.target.value)} /><Button type="submit" aria-label="Search"><Search /></Button></form>
      <SearchResults q={q} res={res} onPick={() => onOpenChange(false)} />
    </DialogContent></Dialog>
  );
}

const WIDE = /^\/(discover|chats|activity)/; // routes that use the full available width
const SIDE = [['/', 'Wishes', House], ['/discover', 'Discover', Compass], ['/chats', 'Chats', MessageCircle], ['/activity', 'My Activity', History], ['/profile', 'Settings', Settings]];
function NavItem({ to, label, I, on, nav }) {
  return (
    <button onClick={() => nav(to)} aria-current={on ? 'page' : undefined} aria-label={label}
      className={cn('press flex items-center gap-3.5 rounded-xl text-[15px] transition-colors md:h-12 md:w-12 md:justify-center lg:h-[46px] lg:w-full lg:justify-start lg:px-4', on ? 'bg-primary/10 font-bold text-primary' : 'font-medium text-foreground/80 hover:bg-muted hover:text-foreground')}>
      <I className="size-[22px] shrink-0" strokeWidth={on ? 2.4 : 1.8} /><span className="hidden lg:inline">{label}</span></button>
  );
}
/**
 * Phone: full-screen app with a bottom tab bar.
 * Tablet (md): tinted frame, icon rail card and a soft content panel.
 * Desktop (lg): sidebar card with profile, highlights and labelled navigation, plus a top bar with search and Create.
 */
function Shell({ children }) {
  const { user, logout } = useAuth(); const nav = useNavigate(); const { pathname } = useLocation(); const [search, setSearch] = useState(false);
  // Lock the page like a native app and keep the browser bar colour in step with the theme.
  useEffect(() => {
    const root = document.documentElement; root.classList.add('app-locked');
    const meta = document.querySelector('meta[name=theme-color]'); const sync = () => meta?.setAttribute('content', getComputedStyle(root).getPropertyValue(window.matchMedia('(min-width: 768px)').matches ? '--panel' : '--background').trim() || '#ffffff');
    sync(); const mo = new MutationObserver(sync); mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] }); const mq = window.matchMedia('(min-width: 768px)'); mq.addEventListener?.('change', sync);
    return () => { root.classList.remove('app-locked'); mo.disconnect(); mq.removeEventListener?.('change', sync); meta?.setAttribute('content', '#0b4dff'); };
  }, []);
  const immersive = /^\/(add|chats\/\d+)/.test(pathname); const root = pathname === '/' || pathname in TITLES; const detail = !root && !immersive;
  const wide = WIDE.test(pathname) || pathname.startsWith('/add') || pathname === '/'; const isOn = (to) => (to === '/' ? pathname === '/' : pathname.startsWith(to));
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background md:grid md:h-auto md:min-h-dvh md:overflow-visible md:bg-[var(--frame)] md:grid-cols-[5rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
      <aside aria-label="Main navigation" className="sticky top-0 hidden h-dvh flex-col gap-3 overflow-y-auto bg-card px-2 py-5 noscroll md:flex lg:px-5 xl:px-6" style={{ borderRight: '1px solid var(--border)' }}>
        <button onClick={() => nav('/')} aria-label="Wishapp home" className="flex items-center gap-3 px-1 md:justify-center lg:justify-start"><Glyph size={36} /><span className="hidden font-display text-xl font-extrabold tracking-tight lg:inline">Wishapp</span></button>
        <div className="mt-2 hidden lg:block"><SideProfile /></div>
        <nav className="mt-1 grid gap-1 md:justify-items-center lg:justify-items-stretch">{SIDE.map(([to, label, I]) => <NavItem key={to} to={to} label={label} I={I} on={isOn(to)} nav={nav} />)}</nav>
        <button onClick={() => nav('/add')} className="cta-gradient cta-glow press mt-2 hidden h-12 items-center justify-center gap-2 rounded-2xl text-[15px] font-bold lg:flex"><Plus className="size-[18px]" strokeWidth={2.6} />Create a wish</button>
        <span className="flex-1" />
        <button onClick={() => nav('/profile')} aria-label="Your profile" className="mx-auto lg:hidden"><UserAvatar name={user.name} className="size-10" /></button>
        <button onClick={logout} aria-label="Log out" className="press flex items-center gap-3 rounded-2xl text-[15px] font-medium text-muted-foreground hover:bg-secondary md:h-12 md:w-12 md:justify-center lg:h-11 lg:w-full lg:justify-start lg:px-4"><LogOut className="size-[22px]" strokeWidth={1.8} /><span className="hidden lg:inline">Logout</span></button>
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:block md:min-h-dvh">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col md:block">
          {!immersive && (
            <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-card/95 px-4 pt-[max(.625rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur md:border-b md:border-border/60 md:bg-card/90 md:px-6 md:pt-4 md:pb-3 lg:px-8">
              {detail ? <button onClick={() => nav(-1)} className="grid size-10 place-items-center rounded-full border bg-card" aria-label="Back"><ChevronLeft className="size-5" /></button>
                : <button onClick={() => nav('/')} aria-label="Wishapp home" className="shrink-0 md:hidden"><Glyph size={42} /></button>}
              {detail ? <span className="title-3 min-w-0 flex-1 truncate md:hidden">{DETAIL_TITLES[pathname] ?? ''}</span>
                : <LocationChip compact className="md:hidden" />}
              {detail && <span className="title-3 hidden min-w-0 truncate md:block lg:hidden">{DETAIL_TITLES[pathname] ?? ''}</span>}
              {!detail && <LocationChip className="hidden md:flex" />}
              <SearchBox className="hidden max-w-xl flex-1 md:block" />
              <span className="hidden flex-1 md:block" />
              <button onClick={() => setSearch(true)} className="grid size-10 place-items-center rounded-full border bg-card md:hidden" aria-label="Search"><Search className="size-[18px]" /></button>
              <NotificationBell />
              <button onClick={() => nav('/chats')} className="hidden size-10 place-items-center rounded-full border bg-card md:grid" aria-label="Chats"><MessageCircle className="size-[18px]" /></button>
              <button onClick={() => nav('/add')} className="cta-gradient cta-glow press hidden h-10 items-center gap-2 rounded-full px-5 text-[14px] font-bold md:inline-flex lg:hidden"><Plus className="size-[16px]" strokeWidth={2.6} />Create</button>
              <button onClick={() => nav('/profile')} className="rounded-full md:hidden" aria-label="Your profile"><UserAvatar name={user.name} className="size-10" /></button>
            </header>)}
          <main key={pathname.split('/')[1]} className={cn('max-md:min-h-0 max-md:flex-1 max-md:overflow-y-auto max-md:overscroll-contain md:bg-card', detail ? 'push-in' : 'page-in', immersive ? 'md:px-6 md:py-5' : 'px-4 pt-3 pb-6 md:px-6 md:pt-4 md:pb-10 lg:px-8', !wide && 'mx-auto w-full max-w-[48rem]', wide && 'w-full')}>
            {!immersive && <VerifyBanner />}{pathname in TITLES && <h1 className="large-title mb-3 px-0.5">{TITLES[pathname]}</h1>}{children}</main>
        </div>
      </div>
      {!immersive && (
        <nav aria-label="Main" className="z-30 shrink-0 border-t bg-card px-1 pb-[max(.25rem,env(safe-area-inset-bottom))] md:hidden">
          <div className="mx-auto grid max-w-[30rem] grid-cols-5 pt-1.5">
            {TABS.map(([to, label, I]) => { const on = isOn(to); return (
              <button key={to} onClick={() => nav(to)} aria-current={on ? 'page' : undefined} className={cn('press grid justify-items-center gap-0.5 py-1 text-[11px] font-bold', on ? 'text-foreground' : 'text-muted-foreground')}>
                <span className={cn('tab-pill', to === '/add' && !on && 'bg-lime text-[#14210a]')}><I className="size-[22px]" strokeWidth={on || to === '/add' ? 2.4 : 1.8} /></span><span className="whitespace-nowrap">{label}</span></button>
            ); })}
          </div>
        </nav>)}
      <SearchDialog open={search} onOpenChange={setSearch} />
    </div>
  );
}

export default function App() {
  const { user } = useAuth();
  const open = [<Route key="w" path="/welcome" element={<Landing />} />, <Route key="v" path="/verify" element={<VerifyEmail />} />, <Route key="f" path="/forgot" element={<ForgotPassword />} />, <Route key="r" path="/reset" element={<ResetPassword />} />];
  if (user === undefined) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;
  if (!user) return <Routes>{open}<Route path="/" element={<Landing />} /><Route path="/login" element={<AuthPage initial="login" />} /><Route path="/join" element={<AuthPage initial="register" />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
  if (user.lat == null) return <Routes>{open}<Route path="*" element={<Onboarding />} /></Routes>;
  return (
    <Shell>
      <InstallPrompt />
      <Suspense fallback={<p className="py-10 text-center text-muted-foreground">Loading…</p>}>
        <Routes>{open}
          <Route path="/" element={<Feed />} /><Route path="/discover" element={<Discover />} /><Route path="/add" element={<AddWish />} /><Route path="/activity" element={<Activity />} />
          <Route path="/posts/:id" element={<PostDetail />} /><Route path="/people/:id" element={<Person />} /><Route path="/chats/:id?" element={<Chats />} />
          <Route path="/profile" element={<Profile />} /><Route path="/skill-exchange" element={<Suspense><SkillExchange /></Suspense>} /><Route path="/business-profile" element={<Suspense><BusinessProfilePage /></Suspense>} /><Route path="/admin" element={<Admin />} /><Route path="*" element={<Navigate to="/" />} /></Routes>
      </Suspense>
    </Shell>
  );
}
