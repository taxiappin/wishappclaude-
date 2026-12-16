import { ArrowLeft, Check, ShieldCheck, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { CategoryBadge, Empty } from '@/components/social/bits';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { inr } from '@/meta';

export default function Admin() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [posts, setPosts] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => api.get('/admin/review').then((r) => setPosts(r.posts)).catch((e) => setErr(e.message)), []);
  useEffect(() => { if (user.role === 'admin') load(); }, [load, user.role]);
  if (user.role !== 'admin') return <Navigate to="/" />;
  const act = async (fn, msg) => { try { await fn(); toast.success(msg); await load(); } catch (e) { toast.error(e.message); } };
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-2"><Button variant="ghost" size="icon-sm" aria-label="Back" onClick={() => nav('/profile')}><ArrowLeft /></Button><h1 className="display tilt text-[2.4rem]">Review queue</h1></div>
      <p className="text-muted-foreground">Donation requests awaiting verification, and posts hidden after three reports.</p>
      {err && <Alert variant="destructive"><AlertDescription>{err}</AlertDescription></Alert>}
      {posts === null && !err && <Skeleton className="h-40 rounded-xl" />}
      {posts?.length === 0 && <Empty icon={ShieldCheck} title="Nothing to review">New items appear here.</Empty>}
      {posts?.map((p) => (
        <Card key={p.id} className="gap-3 p-4">
          <div className="flex items-center justify-between"><CategoryBadge cat={p.category} /><Badge variant="warning">{p.status === 'pending_review' ? 'Awaiting verification' : 'Reported'}</Badge></div>
          <h2 className="text-lg font-semibold"><Link to={`/posts/${p.id}`} className="hover:underline">{p.title}</Link></h2>{p.body && <p className="whitespace-pre-wrap text-muted-foreground">{p.body}</p>}
          <p className="text-sm text-muted-foreground">By {p.author.name}{p.author.verified ? ' (verified)' : ' (not verified)'}{p.goalAmount != null && ` · goal ${inr(p.goalAmount)}`} · within {p.radiusKm} km</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => act(() => api.post(`/admin/posts/${p.id}/approve`), 'Approved. The post is now live.')}><Check />Approve</Button>
            <Button variant="outline" className="text-destructive" onClick={() => act(() => api.post(`/admin/posts/${p.id}/reject`), 'Rejected.')}><X />Reject</Button>
            {!p.author.verified && <Button variant="secondary" onClick={() => act(() => api.post(`/admin/users/${p.author.id}/verify`), `${p.author.name} is now verified.`)}><ShieldCheck />Verify author</Button>}
          </div>
        </Card>))}
    </div>
  );
}
