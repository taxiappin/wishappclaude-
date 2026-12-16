import { CalendarClock, HandHeart, History, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '@/api';
import { Empty, UnderlineTabs } from '@/components/social/bits';
import BookingCard from '@/components/social/BookingCard';
import DonationCard from '@/components/social/DonationCard';
import { Chips } from '@/components/social/FilterSheet';
import { ActivityCard } from '@/components/social/PostCard';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { CATS, inr, statusOf } from '@/meta';

const STATUS = { all: 'All Status', active: 'Active', fulfilled: 'Fulfilled', pending_review: 'In review', expired: 'Expired' };
const DATES = { all: 'All Dates', today: 'Today', week: 'This week', month: 'This month' };
const since = { today: 864e5, week: 7 * 864e5, month: 30 * 864e5 };

const TABS = ['mine', 'resp', 'bookings', 'donations'];

export default function Activity() {
  const [params, setParams] = useSearchParams();
  const [tab, setTabState] = useState(TABS.includes(params.get('tab')) ? params.get('tab') : 'mine');
  const setTab = (t) => { setTabState(t); setParams(t === 'mine' ? {} : { tab: t }, { replace: true }); };
  const [bookings, setBookings] = useState([]); const [role, setRole] = useState('all'); const [donations, setDonations] = useState([]);
  const [mine, setMine] = useState([]); const [resp, setResp] = useState([]); const [ready, setReady] = useState(false);
  const [f, setF] = useState({ cat: 'all', status: 'all', date: 'all' }); const [sheet, setSheet] = useState(false);
  useEffect(() => { Promise.all([api.get('/posts?mine=1'), api.get('/posts/activity'), api.get('/bookings'), api.get('/donations/mine')]).then(([a, b, c, d]) => { setMine(a.posts); setResp(b.posts); setBookings(c.bookings); setDonations(d.donations); }).finally(() => setReady(true)); }, []);
  const given = donations.filter((d) => d.status === 'paid').reduce((n, d) => n + d.amount, 0); const posts = tab === 'mine' || tab === 'resp';
  const list = (tab === 'mine' ? mine : tab === 'resp' ? resp : []).filter((p) => (f.cat === 'all' || p.category === f.cat) && (f.status === 'all' || statusOf(p) === f.status) && (f.date === 'all' || Date.now() - p.createdAt <= since[f.date]));
  return (
    <div className="grid min-w-0 gap-4 [&>*]:min-w-0">
      <UnderlineTabs value={tab} onChange={setTab} tabs={[{ key: 'mine', label: 'My Wishes', count: mine.length }, { key: 'resp', label: 'Proposals', count: resp.length }, { key: 'bookings', label: 'Bookings', count: bookings.filter((b) => ['requested', 'accepted'].includes(b.status)).length }, { key: 'donations', label: 'Donations', count: donations.length }]} />
      {tab === 'bookings' && (
        <div className="grid min-w-0 gap-3 [&>*]:min-w-0">
          <Chips value={role} onChange={setRole} options={[{ value: 'all', label: 'All' }, { value: 'customer', label: 'I booked' }, { value: 'provider', label: 'Booked with me' }]} />
          {bookings.filter((b) => role === 'all' || b.role === role).map((b) => <BookingCard key={b.id} b={b} onChange={(nb) => setBookings((c) => c.map((x) => (x.id === nb.id ? nb : x)))} />)}
          {ready && !bookings.filter((b) => role === 'all' || b.role === role).length && <Empty icon={CalendarClock} title="No bookings yet">Book a provider from Discover, or list a service in Profile to get booked.</Empty>}
        </div>)}
      {tab === 'donations' && (
        <div className="grid min-w-0 gap-3 [&>*]:min-w-0">
          {donations.length > 0 && <div className="flex items-center gap-3 rounded-2xl bg-lime p-4 text-[#14210a]"><HandHeart className="size-6" /><p className="text-[15px]">You have given <b className="font-display text-xl">{inr(given)}</b> across {donations.filter((d) => d.status === 'paid').length} {donations.filter((d) => d.status === 'paid').length === 1 ? 'wish' : 'wishes'}. Thank you.</p></div>}
          {donations.map((d) => <DonationCard key={d.id} d={d} />)}
          {ready && !donations.length && <Empty icon={HandHeart} title="No donations yet">When you donate to a neighbour’s request, it is tracked here.</Empty>}
        </div>)}
      <div className={`items-center justify-between gap-2 text-sm ${posts ? 'flex' : 'hidden'}`}>
        <p className="min-w-0 truncate font-medium">{f.cat === 'all' ? 'All Categories' : CATS[f.cat].label} <span className="text-muted-foreground">· {STATUS[f.status]} · {DATES[f.date]} · {list.length}</span></p>
        <Button variant="ghost" size="sm" className="shrink-0 text-primary" onClick={() => setSheet(true)}><SlidersHorizontal />Filters</Button>
      </div>
      {posts && list.map((p) => <ActivityCard key={p.id} post={p} onDeleted={(id) => setMine((c) => c.filter((x) => x.id !== id))} />)}
      {posts && ready && !list.length && <Empty icon={History} title="Nothing here yet">{tab === 'mine' ? 'Wishes you post will show up here, with their proposals and chats.' : 'Proposals you send to neighbours show up here, with their status and chat.'}</Empty>}
      <Sheet open={sheet} onOpenChange={setSheet}><SheetContent><SheetTitle>Filters</SheetTitle>
        <div className="grid min-w-0 gap-4 [&>*]:min-w-0">
          {[['cat', 'Category', { all: 'All Categories', ...Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, c.label])) }], ['status', 'Status', STATUS], ['date', 'Date', DATES]].map(([k, label, opts]) => (
            <div key={k} className="grid gap-1.5"><Label htmlFor={`f-${k}`}>{label}</Label><NativeSelect id={`f-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>{Object.entries(opts).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</NativeSelect></div>))}
          <div className="flex gap-2"><Button variant="outline" onClick={() => setF({ cat: 'all', status: 'all', date: 'all' })}>Reset</Button><Button className="flex-1" onClick={() => setSheet(false)}>Show {list.length} wishes</Button></div>
        </div></SheetContent></Sheet>
    </div>
  );
}
