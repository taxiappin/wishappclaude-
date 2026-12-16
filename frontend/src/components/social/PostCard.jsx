import { Clock, Ellipsis, Flag, Flame, Handshake, Heart, IndianRupee, MapPin, MessageCircle, Share2, ShieldCheck, Sparkles, Star, Tag, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, toGo } from '@/api';
import { useAuth } from '@/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { CATS, inr, statusOf } from '@/meta';
import { useSaved } from '@/saved';
import { ArtCover, ArtTile } from '@/components/brand/CategoryArt';
import Carousel from './Carousel';
import { CategoryBadge, InfoItem, Stars, StatusBadge, UserAvatar, Verified } from './bits';

export function sharePost(post) {
  const url = `${location.origin}/posts/${post.id}`;
  if (navigator.share) return navigator.share({ title: post.title, url }).catch(() => {});
  return navigator.clipboard?.writeText(url).then(() => toast.success('Link copied'));
}

function HeartButton({ post, className }) {
  const { has, toggle } = useSaved();
  const on = has(post.id);
  return (
    <button type="button" aria-label={on ? 'Remove from saved' : 'Save wish'} aria-pressed={on}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(post.id); }}
      className={cn('grid size-10 place-items-center rounded-full outline-none transition focus-visible:ring-[3px] focus-visible:ring-ring', className)}>
      <Heart key={String(on)} className={cn('size-5', on && 'pop fill-destructive text-destructive')} /></button>
  );
}

function Menu({ post, onDeleted }) {
  const { user } = useAuth();
  const own = post.author.id === user.id;
  const report = async () => { const reason = prompt('Why are you reporting this post?'); if (!reason) return; try { await api.post(`/posts/${post.id}/report`, { reason }); toast.success('Thanks. We will review it.'); } catch (e) { toast.error(e.message); } };
  const remove = async () => { if (!confirm('Delete this wish? This cannot be undone.')) return; try { await api.del(`/posts/${post.id}`); toast.success('Wish deleted'); onDeleted?.(post.id); } catch (e) { toast.error(e.message); } };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Post options" onClick={(e) => e.stopPropagation()}><Ellipsis /></Button></DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onSelect={() => sharePost(post)}><Share2 />Share</DropdownMenuItem>
        {own ? <DropdownMenuItem variant="destructive" onSelect={remove}><Trash2 />Delete</DropdownMenuItem> : <DropdownMenuItem onSelect={report}><Flag />Report</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const Grid = ({ post, st, label = 'Sub-category' }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-3 border-t pt-3">
    <InfoItem icon={Clock} title={st === 'fulfilled' ? 'Fulfilled' : toGo(post.expiresAt)} sub="Duration" />
    <InfoItem icon={Tag} title={post.subcategory || CATS[post.category].label} sub={label} />
    {post.price != null && <InfoItem icon={IndianRupee} title={inr(post.price)} sub="Budget" />}
    <InfoItem icon={MapPin} title={post.areaLabel || 'Nearby'} sub={post.distanceKm != null ? `${post.distanceKm} km away` : 'Location'} />
  </div>
);

/** Urgency and freshness chips shown over the cover. */
function Signals({ post, st }) {
  const left = post.expiresAt - Date.now();
  const urgent = st === 'active' && left < 864e5;
  const fresh = Date.now() - post.createdAt < 36e5 * 3;
  return (<>
    {urgent && <Badge className="bg-warm text-[#1d1a3d] shadow-sm"><Flame />Ends today</Badge>}
    {!urgent && fresh && st === 'active' && <Badge className="bg-card/95 text-foreground shadow-sm backdrop-blur"><Sparkles className="text-warm" />New</Badge>}
  </>);
}

/** Feed card: image-first (photo carousel or illustrated cover), trust chips, info grid. */
export function WishCard({ post, detail = false, onDeleted, index = 0 }) {
  const st = statusOf(post);
  const pct = post.goalAmount ? (post.raisedAmount / post.goalAmount) * 100 : null;
  const Wrap = detail ? 'article' : Link;
  const imgs = post.images ?? [];
  const chips = (
    <div className="absolute top-3 left-3 z-10 flex max-w-[75%] flex-wrap gap-1.5">
      <Badge className="bg-card/95 text-foreground shadow-sm backdrop-blur"><CatIcon cat={post.category} />{CATS[post.category].label}</Badge>
      {post.intent === 'offer' && <Badge className="bg-warm-soft text-warm-foreground shadow-sm"><Handshake />Offer</Badge>}
      <Signals post={post} st={st} />
    </div>
  );
  const heart = <HeartButton post={post} className="absolute top-2.5 right-2.5 z-10 bg-black/45 text-white backdrop-blur hover:bg-black/65" />;
  return (
    <Wrap {...(detail ? {} : { to: `/posts/${post.id}` })} style={{ '--i': index }} className={cn('press lift block overflow-hidden rounded-[1.375rem] border bg-card', !detail && 'rise')}>
      {imgs.length > 0
        ? <Carousel images={detail ? imgs : imgs.slice(0, 5)} className="rounded-t-[1.375rem]">{chips}{heart}</Carousel>
        : <ArtCover cat={post.category} className="aspect-[16/8]">{chips}{heart}</ArtCover>}
      <div className="grid gap-3 p-4">
        <h2 className="text-xl leading-snug font-bold">{post.title}</h2>
        {post.body && <p className={cn('text-[15px] whitespace-pre-line text-muted-foreground', !detail && 'line-clamp-2')}>{post.body}</p>}
        {pct !== null && <div className="grid gap-1.5 rounded-xl bg-accent/60 p-3"><Progress value={pct} aria-label="Funding progress" /><p className="text-sm"><b className="text-base">{inr(post.raisedAmount)}</b> <span className="text-muted-foreground">raised of {inr(post.goalAmount)}</span></p></div>}
        {post.price != null && <p className="text-2xl font-extrabold tracking-tight">{inr(post.price)} <span className="text-sm font-medium text-muted-foreground">budget</span></p>}
        <Grid post={post} st={st} />
        {post.fulfilledBy && <Responder post={post} />}
        <div className="flex items-center justify-between gap-2">
          <Link to={`/people/${post.author.id}`} onClick={(e) => e.stopPropagation()} className="flex min-w-0 items-center gap-2">
            <UserAvatar name={post.author.name} className="size-8 text-xs" />
            <span className="min-w-0 leading-tight"><span className="flex items-center gap-1 text-sm font-semibold"><span className="truncate">{post.author.name}</span>{post.author.verified && <Verified className="size-3.5" />}</span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">{post.author.rating ? <><Star className="size-3 fill-star text-star" />{post.author.rating}</> : 'New neighbour'}{post.author.verified && <span className="flex items-center gap-0.5 text-success"><ShieldCheck className="size-3" />Verified</span>}</span></span>
          </Link>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground"><MessageCircle className="size-3.5" />{post.proposalCount} {post.proposalCount === 1 ? 'proposal' : 'proposals'}</span>
        </div>
        {detail && <div className="flex justify-end"><Menu post={post} onDeleted={onDeleted} /></div>}
      </div>
    </Wrap>
  );
}

/** Compact row for lists inside the Discover sheet. */
export function CompactWish({ post, active, onClick }) {
  const st = statusOf(post);
  return (
    <button onClick={onClick} className={cn('press flex w-full items-center gap-3 rounded-2xl border bg-card p-2.5 text-left', active && 'border-primary ring-2 ring-primary/30')}>
      {post.images?.[0] ? <img src={post.images[0]} alt="" className="size-[72px] shrink-0 rounded-xl object-cover" /> : <ArtTile cat={post.category} size={72} className="rounded-xl" />}
      <div className="min-w-0 flex-1 leading-tight">
        <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground"><CatIcon cat={post.category} /><span>{CATS[post.category].label}</span>{post.distanceKm != null && <span>· {post.distanceKm} km</span>}</div>
        <b className="line-clamp-2 text-[15px]">{post.title}</b>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground"><span>{toGo(post.expiresAt)}</span>{post.price != null && <b className="text-foreground">{inr(post.price)}</b>}{st === 'fulfilled' && <span className="text-success">Fulfilled</span>}</div>
      </div>
    </button>
  );
}
const CatIcon = ({ cat }) => { const I = CATS[cat].icon; return <I className="size-3.5" />; };

function Responder({ post, action }) {
  return (
    <div className="flex items-center gap-3 border-t pt-3">
      <UserAvatar name={post.fulfilledBy.name} className="size-10" />
      <div className="min-w-0 flex-1 leading-tight"><b className="block truncate">{post.fulfilledBy.name}</b><span className="text-xs text-muted-foreground">Fulfilled this wish</span></div>
      {post.fulfilledBy.myRating ? <Stars value={post.fulfilledBy.myRating} /> : null}{action}
    </div>
  );
}

/** Activity card: wish code, status, key facts, responder, and actions. */
export function ActivityCard({ post, onDeleted }) {
  const nav = useNavigate();
  const st = statusOf(post);
  return (
    <article className="grid gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <code className="rounded-md border bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">{post.code}</code>
        <div className="flex items-center gap-1"><StatusBadge status={st} /><Menu post={post} onDeleted={onDeleted} /></div>
      </div>
      <Link to={`/posts/${post.id}`} className="text-lg leading-snug font-semibold hover:underline">{post.title}</Link>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3 border-y py-3">
        <InfoItem icon={Clock} title={st === 'fulfilled' ? 'Fulfilled' : toGo(post.expiresAt)} sub="Time" />
        <InfoItem icon={Tag} title={CATS[post.category].label} sub="Category" />
        {post.price != null && <InfoItem icon={IndianRupee} title={inr(post.price)} sub="Budget" />}
        <InfoItem icon={MapPin} title={post.areaLabel || 'Nearby'} sub="Location" />
      </div>
      {post.fulfilledBy && <Responder post={post} action={<Button variant="outline" size="icon-sm" aria-label="Open chat" onClick={() => nav('/chats')}><MessageCircle /></Button>} />}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => nav(`/posts/${post.id}`)}><MessageCircle />Proposals {post.proposalCount}</Button>
        {st === 'fulfilled'
          ? <div className="flex items-center justify-center gap-2 rounded-lg border border-success/30 bg-success/10 text-sm font-semibold text-success">Fulfilled{post.fulfilledBy?.myRating ? <Stars value={post.fulfilledBy.myRating} size={13} /> : null}</div>
          : post.myProposalStatus ? <div className="flex items-center justify-center rounded-lg border bg-muted text-sm font-semibold capitalize text-muted-foreground">Your proposal: {post.myProposalStatus}</div>
          : <Button onClick={() => nav(`/posts/${post.id}`)}>{st === 'active' ? 'Manage' : 'View'}</Button>}
      </div>
    </article>
  );
}
export default WishCard;
