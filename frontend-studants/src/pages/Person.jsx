import { CalendarPlus, Clock, MapPin, MessageCircle, ShieldCheck, ShieldOff, Store } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Empty, Stars, UserAvatar, Verified } from '@/components/social/bits';
import BookingSheet from '@/components/social/BookingSheet';
import PostCard from '@/components/social/PostCard';
import { openDirectChat } from '@/components/social/ProviderCard';
import { priceText } from '@/meta';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function Person() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [posts, setPosts] = useState([]);
  const [err, setErr] = useState(''); const [book, setBook] = useState(null);
  useEffect(() => {
    setData(null);
    Promise.all([api.get(`/users/${id}`), api.get(`/posts?all=1&author=${id}`)]).then(([a, b]) => { setData(a); setPosts(b.posts); }).catch((e) => setErr(e.message));
  }, [id]);
  if (err) return <Alert variant="destructive"><AlertDescription>{err}</AlertDescription></Alert>;
  if (!data) return <div className="grid gap-3"><Skeleton className="h-40 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div>;
  const { person: p, services } = data;
  return (
    <div className="grid gap-4">
      <div><span /></div>
      <Card className="items-center gap-3 p-5 text-center">
        <div className="relative"><UserAvatar name={p.name} className="size-24 text-2xl" />{p.online && <span className="absolute right-1 bottom-1 size-5 rounded-full border-4 border-card bg-success" aria-label="Online" />}</div>
        <div className="grid gap-1"><h1 className="flex items-center justify-center gap-1.5 text-2xl font-bold">{p.name}{p.verified && <Verified className="size-5" />}</h1>
          {p.areaLabel && <p className="flex items-center justify-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5" />{p.areaLabel}</p>}
          {p.bio && <p className="text-[15px]">{p.bio}</p>}</div>
        <div className="flex flex-wrap justify-center gap-2">
          {p.rating ? <Badge variant="secondary"><Stars value={p.rating} size={12} />{p.rating} · {p.ratingCount} review{p.ratingCount === 1 ? '' : 's'}</Badge> : <Badge variant="secondary">No reviews yet</Badge>}
          {p.verified && <Badge variant="accent"><ShieldCheck />Verified</Badge>}{p.online && <Badge variant="success">Online now</Badge>}
          <Badge variant="outline"><Clock />Joined {new Date(p.joinedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</Badge></div>
        {user.id === p.id ? <Button variant="outline" size="sm" onClick={() => nav('/profile')}>Edit profile</Button>
          : <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => openDirectChat(nav, p.id)}><MessageCircle />Message</Button>
            {services.length > 0 && <Button onClick={() => setBook(services[0].id)}><CalendarPlus />Book</Button>}
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={async () => { await api.post(`/blocks/${p.id}`); toast.success(`Blocked ${p.name}`); nav(-1); }}><ShieldOff className="size-4" />Block</Button>
          </div>}
      </Card>
      {services.length > 0 && (
        <Card className="gap-3 p-4"><h2 className="flex items-center gap-2 font-semibold"><Store className="size-4" />Services</h2>
          {services.map((s) => <div key={s.id} className="flex items-center gap-3 rounded-2xl bg-muted p-3"><div className="min-w-0 flex-1"><b className="block truncate">{s.title}</b>{s.description && <p className="line-clamp-2 text-sm text-muted-foreground">{s.description}</p>}<span className="text-sm font-semibold text-primary">{priceText(s)}</span></div>{user.id !== p.id && <Button size="sm" onClick={() => setBook(s.id)}>Book</Button>}</div>)}</Card>)}
      {book != null && <BookingSheet open onOpenChange={(o) => !o && setBook(null)} provider={p} services={services} serviceId={book} />}
      <h2 className="text-lg font-semibold">Active wishes and offers</h2>
      {posts.map((x) => <PostCard key={x.id} post={x} />)}
      {!posts.length && <Empty icon={Store} title="Nothing active right now">New posts from {p.name.split(' ')[0]} appear here.</Empty>}
    </div>
  );
}
