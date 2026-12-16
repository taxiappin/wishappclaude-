import { History, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '@/api';
import { Empty, UnderlineTabs } from '@/components/social/bits';
import { ActivityCard } from '@/components/social/PostCard';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { CATS, statusOf } from '@/meta';

const STATUS = { all: 'All Status', active: 'Active', fulfilled: 'Fulfilled', pending_review: 'In review', expired: 'Expired' };
const DATES = { all: 'All Dates', today: 'Today', week: 'This week', month: 'This month' };
const since = { today: 864e5, week: 7 * 864e5, month: 30 * 864e5 };

export default function Activity() {
  const [tab, setTab] = useState('mine');
  const [mine, setMine] = useState([]); const [resp, setResp] = useState([]); const [ready, setReady] = useState(false);
  const [f, setF] = useState({ cat: 'all', status: 'all', date: 'all' }); const [sheet, setSheet] = useState(false);
  useEffect(() => { Promise.all([api.get('/posts?mine=1'), api.get('/posts/activity')]).then(([a, b]) => { setMine(a.posts); setResp(b.posts); }).finally(() => setReady(true)); }, []);
  const list = (tab === 'mine' ? mine : resp).filter((p) => (f.cat === 'all' || p.category === f.cat) && (f.status === 'all' || statusOf(p) === f.status) && (f.date === 'all' || Date.now() - p.createdAt <= since[f.date]));
  return (
    <div className="grid min-w-0 gap-4 [&>*]:min-w-0">
      <h1 className="display tilt text-[2.4rem]">Activity</h1>
      <UnderlineTabs value={tab} onChange={setTab} tabs={[{ key: 'resp', label: 'Wishes', count: resp.length }, { key: 'mine', label: 'My Wishes', count: mine.length }]} />
      <div className="flex items-center justify-between gap-2 text-sm">
        <p className="min-w-0 truncate font-medium">{f.cat === 'all' ? 'All Categories' : CATS[f.cat].label} <span className="text-muted-foreground">· {STATUS[f.status]} · {DATES[f.date]} · {list.length} wishes</span></p>
        <Button variant="ghost" size="sm" className="shrink-0 text-primary" onClick={() => setSheet(true)}><SlidersHorizontal />Filters</Button>
      </div>
      {list.map((p) => <ActivityCard key={p.id} post={p} onDeleted={(id) => setMine((c) => c.filter((x) => x.id !== id))} />)}
      {ready && !list.length && <Empty icon={History} title="Nothing here yet">{tab === 'mine' ? 'Wishes you post will show up here.' : 'Proposals you send to neighbours will show up here.'}</Empty>}
      <Sheet open={sheet} onOpenChange={setSheet}><SheetContent><SheetTitle>Filters</SheetTitle>
        <div className="grid min-w-0 gap-4 [&>*]:min-w-0">
          {[['cat', 'Category', { all: 'All Categories', ...Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, c.label])) }], ['status', 'Status', STATUS], ['date', 'Date', DATES]].map(([k, label, opts]) => (
            <div key={k} className="grid gap-1.5"><Label htmlFor={`f-${k}`}>{label}</Label><NativeSelect id={`f-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>{Object.entries(opts).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</NativeSelect></div>))}
          <div className="flex gap-2"><Button variant="outline" onClick={() => setF({ cat: 'all', status: 'all', date: 'all' })}>Reset</Button><Button className="flex-1" onClick={() => setSheet(false)}>Show {list.length} wishes</Button></div>
        </div></SheetContent></Sheet>
    </div>
  );
}
