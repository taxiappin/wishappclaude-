import { Compass, History, House, MapPin, MessageCircle, Plus, Search, TriangleAlert } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from './api';
import { useAuth } from './auth';
import NotificationBell from '@/components/social/NotificationBell';
import { UserAvatar } from '@/components/social/bits';
import { LogoMark } from '@/components/brand/Logo';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import Onboarding from './pages/Onboarding';
import Person from './pages/Person';
import PostDetail from './pages/PostDetail';
import Profile from './pages/Profile';

const Discover = lazy(() => import('./pages/Discover')); // pulls in the map library

function VerifyBanner() {
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  if (user.emailVerified) return null;
  const resend = async () => { await api.post('/auth/resend-verification').catch(() => {}); setSent(true); toast.success('Verification email sent'); };
  return (
    <Alert variant="warning" className="mb-4"><TriangleAlert /><AlertDescription className="flex items-center justify-between gap-2">
      <span>Verify <b>{user.email}</b> to post, reply and chat.</span>{!sent && <Button variant="link" size="sm" className="h-auto p-0 text-inherit" onClick={resend}>Resend</Button>}</AlertDescription></Alert>
  );
}

const TABS = [['/', 'Wishes', House], ['/discover', 'Discover', Compass], ['/add', 'Add Wish', Plus], ['/chats', 'Chats', MessageCircle], ['/activity', 'My Activity', History]];
function NavIcon({ I, to }) {
  const { pathname } = useLocation();
  const on = to === '/' ? pathname === '/' : pathname.startsWith(to);
  return <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors', on && 'bg-sun text-[#1d1a3d]')}><I className="size-6" /></span>;
}
const ROOTS = ['/', '/discover', '/chats', '/activity'];

function SearchDialog({ open, onOpenChange }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const go = (e) => { e.preventDefault(); onOpenChange(false); nav(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : '/'); };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="top-24 translate-y-0">
      <DialogTitle>Search wishes nearby</DialogTitle>
      <form onSubmit={go} className="flex gap-2"><Input autoFocus aria-label="Search" placeholder="Plumber, iPhone, tuition" value={q} onChange={(e) => setQ(e.target.value)} /><Button>Search</Button></form>
    </DialogContent></Dialog>
  );
}

function Shell({ children }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [search, setSearch] = useState(false);
  const immersive = /^\/(add|chats\/\d+)/.test(pathname);
  const root = ROOTS.includes(pathname);
  return (
    <div className="min-h-dvh bg-muted/60">
      <div className="relative mx-auto min-h-dvh max-w-[30rem] bg-background shadow-[0_0_0_1px_var(--border)]">
        {root && (
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-background/95 px-4 py-2.5 backdrop-blur">
            <button onClick={() => nav('/profile')} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Change location">
              <LogoMark size={40} className="shrink-0" />
              <span className="min-w-0 leading-tight"><b className="display flex items-center gap-1 text-[1.45rem]">{user.areaLabel || 'Set location'}<span className="text-base text-muted-foreground">⌄</span></b><span className="block text-xs font-semibold text-muted-foreground">within {user.radiusKm} km</span></span>
            </button>
            <Button variant="ink" size="icon" aria-label="Search" onClick={() => setSearch(true)}><Search /></Button>
            <NotificationBell />
            <button onClick={() => nav('/profile')} aria-label="Your profile" className="rounded-full"><UserAvatar name={user.name} className="size-10" /></button>
          </header>)}
        <main key={pathname.split('/')[1]} className={cn('page-in', immersive ? '' : 'px-4 pt-4 pb-28')}>{!immersive && <VerifyBanner />}{children}</main>
        {!immersive && (
          <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[30rem] rounded-t-[1.75rem] border-t-[1.5px] border-ink bg-card px-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-5">
              {TABS.map(([to, label, I]) => (
                <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cn('grid justify-items-center gap-0.5 px-1 py-2.5 text-[11px] font-semibold', isActive ? 'text-foreground' : 'text-muted-foreground')}>
                  {to === '/add' ? <span className="-mt-5 grid size-12 place-items-center rounded-full border-[3px] border-ink bg-sun text-[#1d1a3d] shadow-[0_4px_0_rgb(29_26_61/.3)] transition-transform active:scale-90"><I className="size-6" strokeWidth={3} /></span> : <NavIcon I={I} to={to} />}
                  <span className="truncate">{label}</span></NavLink>))}
            </div>
          </nav>)}
        <SearchDialog open={search} onOpenChange={setSearch} />
      </div>
    </div>
  );
}

export default function App() {
  const { user } = useAuth();
  const open = [<Route key="v" path="/verify" element={<VerifyEmail />} />, <Route key="f" path="/forgot" element={<ForgotPassword />} />, <Route key="r" path="/reset" element={<ResetPassword />} />];
  if (user === undefined) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;
  if (!user) return <Routes>{open}<Route path="*" element={<AuthPage />} /></Routes>;
  if (user.lat == null) return <Routes>{open}<Route path="*" element={<Onboarding />} /></Routes>; // first run: no shell
  return (
    <Shell>
      <Suspense fallback={<p className="py-10 text-center text-muted-foreground">Loading…</p>}>
        <Routes>
          {open}
          <Route path="/" element={<Feed />} /><Route path="/discover" element={<Discover />} /><Route path="/add" element={<AddWish />} />
          <Route path="/activity" element={<Activity />} /><Route path="/posts/:id" element={<PostDetail />} /><Route path="/people/:id" element={<Person />} />
          <Route path="/chats/:id?" element={<Chats />} /><Route path="/profile" element={<Profile />} /><Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Suspense>
    </Shell>
  );
}
