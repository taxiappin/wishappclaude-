import { BookOpen, CalendarCheck, Check, Clock, Ellipsis, Eye, Flag, HandCoins, Handshake, HandHeart, Heart, IndianRupee, MapPin, MessageCircle, Send, Share2, Tag, Trash2, Users, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, toGo } from '@/api';
import { useAuth } from '@/auth';
import { ArtCover, ArtTile } from '@/components/brand/CategoryArt';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ReportDialog } from '@/components/ReportBlock';
import ShareSheet from '@/components/ShareSheet';
import PromoteDialog from '@/components/PromoteDialog';
import { cn } from '@/lib/utils';
import { CATS, inr, statusOf } from '@/meta';
import { useRsvps, useSaved } from '@/saved';
import Carousel from './Carousel';
import { InfoItem, Stars, StatusBadge, UserAvatar, Verified } from './bits';
import { openDirectChat } from './ProviderCard';

export function sharePost(post) {
  const url = `${location.origin}/posts/${post.id}`;
  if (navigator.share) return navigator.share({ title: post.title, url }).catch(() => {});
  return navigator.clipboard?.writeText(url).then(() => toast.success('Link copied'));
}
export function HeartButton({ post, className }) {
  const { has, toggle } = useSaved(); const on = has(post.id);
  return (
    <button type="button" aria-label={on ? 'Remove from saved' : 'Save wish'} aria-pressed={on} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(post.id); }}
      className={cn('grid size-10 place-items-center rounded-full bg-black/50 text-white outline-none backdrop-blur transition active:scale-90', className)}>
      <Heart key={String(on)} className={cn('size-5', on && 'pop fill-lime text-lime')} /></button>
  );
}
export function Menu({ post, onDeleted, className }) {
  const { user } = useAuth(); const own = post.author.id === user.id;
  const [showReport, setShowReport] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showPromote, setShowPromote] = useState(false);
  const remove = async () => { if (!confirm('Delete this wish? This cannot be undone.')) return; try { await api.del(`/posts/${post.id}`); toast.success('Wish deleted'); onDeleted?.(post.id); } catch (e) { toast.error(e.message); } };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><button aria-label="Post options" onClick={(e) => e.stopPropagation()} className={cn('grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-secondary', className)}><Ellipsis className="size-5" /></button></DropdownMenuTrigger>
        <DropdownMenuContent><DropdownMenuItem onSelect={() => setShowShare(true)}><Share2 />Share</DropdownMenuItem>
          {own ? <><DropdownMenuItem onSelect={() => setShowPromote(true)}><Tag />Promote</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={remove}><Trash2 />Delete</DropdownMenuItem></> : <DropdownMenuItem onSelect={() => setShowReport(true)}><Flag />Report</DropdownMenuItem>}</DropdownMenuContent>
      </DropdownMenu>
      {showReport && <ReportDialog targetId={post.id} targetType="post" onClose={() => setShowReport(false)} />}
      {showShare && <ShareSheet title={post.title} text={post.body} url={`${location.origin}/posts/${post.id}`} onClose={() => setShowShare(false)} />}
      {showPromote && <PromoteDialog postId={post.id} onClose={() => setShowPromote(false)} />}
    </>
  );
}
const Chip = ({ icon: I, children, tone }) => <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold tracking-wide uppercase shadow-sm', tone === 'lime' ? 'bg-lime text-[#1b2a00]' : 'bg-white/95 text-foreground')}>{I && <I className="size-3.5 text-primary" strokeWidth={2.2} />}{children}</span>;

/** What the main button says and does, by kind of wish. */
function ctaFor(post, own) {
  if (own) return { label: 'Manage', Icon: Users, kind: 'open' };
  const c = post.category; const offer = post.intent === 'offer';
  if (c === 'donation') return { label: 'Donate', Icon: HandHeart, kind: 'open', act: 'donate' };
  if (c === 'event') return { label: 'Reserve a spot', Icon: CalendarCheck, kind: 'rsvp' };
  if (c === 'news') return { label: 'Read more', Icon: BookOpen, kind: 'open' };
  if (c === 'service' && offer) return { label: 'Book now', Icon: CalendarCheck, kind: 'person' };
  const label = { service: 'Send quote', job: 'Apply now', buy: 'I have this', sell: 'Make an offer', match: 'Join in', task: 'Take this task' }[c] ?? 'Send proposal';
  return { label, Icon: Send, kind: 'open', act: 'propose' };
}
/** Compact icon + count for the card footer; always one line. */
const Stat = ({ icon: I, label, to, children }) => {
  const C = to ? Link : 'span';
  return <C {...(to ? { to } : {})} title={label} aria-label={`${children} ${label}`} className="inline-flex items-center gap-1 text-[14px] font-semibold text-muted-foreground tabular-nums"><I className="size-[18px]" strokeWidth={1.9} />{children}</C>;
};

/** Feed card: photo with chips, title and bullets, 2x2 facts, one clear action (it changes with the kind of wish), then author trust and interest. */
export function WishCard({ post, detail = false, preview = false, onDeleted, onDismiss, index = 0 }) {
  const { user } = useAuth(); const nav = useNavigate(); const rsvps = useRsvps();
  const [going, setGoing] = useState(post.rsvpCount ?? 0); const [busy, setBusy] = useState(false);
  const st = statusOf(post); const imgs = post.images ?? []; const I = CATS[post.category].icon; const own = post.author.id === user.id;
  const Wrap = detail ? 'article' : 'div'; const urgent = st === 'active' && post.expiresAt - Date.now() < 864e5;
  const pct = post.goalAmount ? (post.raisedAmount / post.goalAmount) * 100 : null;
  const to = `/posts/${post.id}`; const cta = ctaFor(post, own); const reserved = rsvps.has(post.id); const closed = st !== 'active';
  const chips = (<div className="absolute top-3 left-3 flex max-w-[78%] flex-wrap gap-1.5"><Chip icon={I}>{CATS[post.category].label}</Chip><Chip icon={Handshake}>{post.intent === 'offer' ? 'Offer' : 'Request'}</Chip>{urgent && <Chip tone="lime">Ends today</Chip>}</div>);
  const heart = (
    <div className="absolute top-3 right-3 flex gap-2">
      <button type="button" aria-label="Share" onClick={() => sharePost(post)} className="grid size-10 place-items-center rounded-full bg-black/50 text-white outline-none backdrop-blur transition active:scale-90"><Share2 className="size-[18px]" /></button>
      <HeartButton post={post} />
    </div>
  );
  const lines = (post.body ?? '').split('\n').filter(Boolean);
  const go = async () => {
    if (cta.kind === 'rsvp') { setBusy(true); const n = await rsvps.toggle(post.id); setBusy(false); if (n != null) setGoing(n); return; }
    if (cta.kind === 'person') return nav(`/people/${post.author.id}`);
    nav(cta.act ? `${to}?act=${cta.act}` : to);
  };
  const message = () => openDirectChat(nav, post.author.id, post.id);
  const Body = (
    <>
      <div className="relative overflow-hidden rounded-2xl">
        {imgs.length > 0 ? <Carousel images={detail ? imgs : imgs.slice(0, 5)} imgClass="aspect-[4/3]" /> : <ArtCover cat={post.category} className="aspect-[16/9]" />}
        {chips}{heart}
      </div>
      <div className="grid gap-3 px-1.5 pt-4 pb-1.5">
        <div className="flex items-start justify-between gap-2"><h2 className="title-2">{detail ? post.title : <Link to={to}>{post.title}</Link>}</h2>{detail && <Menu post={post} onDeleted={onDeleted} className="-mt-1 -mr-1 shrink-0" />}</div>
        {lines.length > 1 ? <ul className={cn('subhead grid gap-1 text-muted-foreground', !detail && 'line-clamp-3')}>{lines.map((l, i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground" />{l}</li>)}</ul>
          : post.body ? <p className={cn('subhead text-muted-foreground', !detail && 'line-clamp-3')}>{post.body}</p> : null}
        {pct !== null && <div className="grid gap-1.5"><div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, pct)}%` }} /></div><p className="text-[14px]"><b>{inr(post.raisedAmount)}</b> <span className="text-muted-foreground">raised of {inr(post.goalAmount)}</span></p></div>}
        <div className="grid grid-cols-2 gap-x-4 border-t">
          <div className="border-b py-3 pr-2"><InfoItem icon={Clock} title={st === 'fulfilled' ? 'Fulfilled' : toGo(post.expiresAt)} sub="Duration" /></div>
          <div className="border-b py-3 pl-2"><InfoItem icon={Tag} title={post.subcategory || CATS[post.category].label} sub="Sub-category" /></div>
          {post.price != null && <div className="py-3 pr-2"><InfoItem icon={IndianRupee} title={inr(post.price)} sub="Budget" /></div>}
          <div className={cn('py-3', post.price != null ? 'pl-2' : 'col-span-2')}><InfoItem icon={MapPin} title={post.areaLabel || 'Nearby'} sub={post.distanceKm != null ? `${post.distanceKm} km away` : 'Location'} /></div>
        </div>
        {(!detail || post.category === 'event') && (
          <div className="flex items-center gap-2">
            {onDismiss && <button type="button" aria-label="Not interested" onClick={() => onDismiss(post.id)} className="press grid size-12 shrink-0 place-items-center rounded-xl border bg-card text-muted-foreground"><X className="size-5" /></button>}
            <button type="button" disabled={closed || busy} onClick={go} aria-pressed={cta.kind === 'rsvp' ? reserved : undefined}
              className={cn('press flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold shadow-sm disabled:opacity-60', cta.kind === 'rsvp' && reserved ? 'border border-primary bg-accent text-primary' : own ? 'border bg-card text-primary' : 'bg-primary text-primary-foreground')}>
              {closed ? <><Check className="size-5" />{st === 'fulfilled' ? 'Fulfilled' : 'Closed'}</> : cta.kind === 'rsvp' && reserved ? <><Check className="size-5" />You’re going</> : <><cta.Icon className="size-5 shrink-0" /><span className="truncate">{cta.label}</span></>}</button>
            {!own && <button type="button" aria-label={`Message ${post.author.name}`} title={`Message ${post.author.name}`} onClick={message} className="press grid size-12 shrink-0 place-items-center rounded-xl border bg-card text-primary"><MessageCircle className="size-5" /></button>}
          </div>)}
        {post.fulfilledBy && <div className="flex items-center gap-3 rounded-xl bg-lime-soft p-3"><UserAvatar name={post.fulfilledBy.name} className="size-8 text-xs" /><span className="subhead flex-1 text-lime-ink"><b>{post.fulfilledBy.name}</b> fulfilled this</span></div>}
        <div className="flex items-center justify-between gap-3 border-t pt-3">
          <Link to={`/people/${post.author.id}`} className="flex min-w-0 flex-1 items-center gap-2.5"><UserAvatar name={post.author.name} className="size-11 text-sm" />
            <span className="min-w-0 leading-tight"><span className="flex items-center gap-1 text-[15px] font-semibold"><span className="truncate">{post.author.name}</span>{post.author.verified && <Verified className="size-4" />}</span>
              <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">{post.author.rating ? <><span className="text-primary">★</span><b className="text-foreground">{post.author.rating.toFixed(2)}</b></> : <span>New here</span>}{post.author.online && <><span aria-hidden>·</span><span className="size-2 rounded-full bg-[#16c47f]" />Online</>}</span></span></Link>
          <div className="flex shrink-0 items-center gap-3.5">
            {post.category === 'event' ? <Stat icon={Users} label="going">{going}</Stat>
              : post.category === 'donation' ? <Stat icon={HandHeart} label="funded" to={to}>{Math.round(pct ?? 0)}%</Stat>
              : <Stat icon={HandCoins} label={post.proposalCount === 1 ? 'proposal' : 'proposals'} to={to}>{post.proposalCount}</Stat>}
            <Stat icon={Eye} label="seen">{post.views ?? 0}</Stat>
          </div>
        </div>
        {detail && <StatusBadge status={st} />}
      </div>
    </>
  );
  return <Wrap style={{ '--i': index }} {...(preview ? { 'aria-hidden': true, inert: true } : {})} className={cn('card-surface rise block p-3 shadow-sm', preview && 'pointer-events-none select-none')}>{Body}</Wrap>;
}

/** Row for the Discover list. */
export function CompactWish({ post, active, onClick }) {
  return (
    <button onClick={onClick} className={cn('press flex w-full items-center gap-3 rounded-2xl border bg-card p-3 text-left', active && 'border-primary ring-2 ring-primary/25')}>
      {post.images?.[0] ? <img src={post.images[0]} alt="" className="size-16 shrink-0 rounded-xl object-cover" /> : <ArtTile cat={post.category} size={64} />}
      <div className="min-w-0 flex-1 leading-tight"><span className="footnote font-semibold text-primary">{CATS[post.category].label}{post.distanceKm != null && ` · ${post.distanceKm} km`}</span><b className="mt-0.5 line-clamp-2 block text-[15px]">{post.title}</b>
        <span className="footnote text-muted-foreground">{toGo(post.expiresAt)}{post.price != null && <> · <b className="text-foreground">{inr(post.price)}</b></>}</span></div>
    </button>
  );
}

/** Activity card, as in the live app: code, status, title, facts, responder, proposals and fulfilled boxes. */
const PROPOSAL = { pending: { label: 'Sent, waiting', cls: 'bg-muted text-muted-foreground' }, shortlisted: { label: 'Shortlisted', cls: 'bg-lime-soft text-lime-ink border-transparent' }, rejected: { label: 'Not chosen', cls: 'bg-muted text-muted-foreground' } };
export function ActivityCard({ post, onDeleted }) {
  const nav = useNavigate(); const st = statusOf(post); const resp = post.myProposalStatus != null;
  const Fact = ({ icon: I, t, s, cls }) => <div className={cn('py-3', cls)}><InfoItem icon={I} title={t} sub={s} /></div>;
  return (
    <article className="card-surface grid gap-0 p-4 shadow-sm">
      <div className="flex items-center justify-between pb-3"><code className="rounded-md border bg-muted px-2.5 py-1 font-mono text-[12px] text-muted-foreground">{post.code}</code><div className="flex items-center gap-1"><StatusBadge status={st} /><Menu post={post} onDeleted={onDeleted} /></div></div>
      <Link to={`/posts/${post.id}`} className="title-3 border-t py-3">{post.title}</Link>
      <div className="grid grid-cols-2 border-t">
        <Fact icon={Clock} t={st === 'fulfilled' ? 'Fulfilled' : toGo(post.expiresAt)} s="Time" cls="border-b pr-2" /><Fact icon={Tag} t={CATS[post.category].label} s="Category" cls="border-b pl-2" />
        {post.price != null && <Fact icon={IndianRupee} t={inr(post.price)} s="Budget" cls="border-b pr-2" />}<Fact icon={MapPin} t={post.areaLabel || 'Nearby'} s="Location" cls={cn('border-b', post.price != null ? 'pl-2' : 'col-span-2')} />
      </div>
      {post.fulfilledBy && <div className="flex items-center gap-3 border-b py-3"><UserAvatar name={post.fulfilledBy.name} className="size-11" />
        <div className="min-w-0 flex-1 leading-tight"><div className="flex items-center gap-1.5"><b className="truncate">{post.fulfilledBy.name}</b>{post.author.rating && <span className="text-[13px] font-semibold">★ {post.author.rating}</span>}</div><span className="footnote text-muted-foreground">Fulfilled this wish</span></div>
        <button aria-label="Open chat" onClick={() => nav(post.chatId ? `/chats/${post.chatId}` : '/chats')} className="grid size-10 place-items-center rounded-full border bg-card"><MessageCircle className="size-[18px]" /></button></div>}
      {resp && (
        <div className="flex items-center gap-3 border-b py-3"><UserAvatar name={post.author.name} className="size-11" />
          <div className="min-w-0 flex-1 leading-tight"><b className="block truncate">{post.author.name}</b><span className="footnote text-muted-foreground">Posted this wish{post.myQuote != null && <> · your quote <b className="text-foreground">{inr(post.myQuote)}</b></>}</span></div></div>)}
      <div className="grid grid-cols-2 gap-2.5 pt-3">
        {resp
          ? <button onClick={() => nav(`/posts/${post.id}`)} className="press flex h-11 items-center justify-center gap-2 rounded-xl border text-[14px] font-semibold text-primary"><HandCoins className="size-[18px]" />View wish</button>
          : <button onClick={() => nav(`/posts/${post.id}`)} className="press flex h-11 items-center justify-center gap-2 rounded-xl border text-[14px] font-semibold text-primary"><HandCoins className="size-[18px]" />Proposals {post.proposalCount}</button>}
        {st === 'fulfilled' ? <div className="flex h-11 items-center justify-center gap-2 rounded-xl border bg-lime-soft text-[14px] font-semibold text-lime-ink">Fulfilled{post.fulfilledBy?.myRating ? <Stars value={post.fulfilledBy.myRating} size={13} /> : null}</div>
          : resp ? <div className={cn('flex h-11 items-center justify-center gap-1.5 rounded-xl border text-[13px] font-semibold', PROPOSAL[post.myProposalStatus]?.cls)}>{PROPOSAL[post.myProposalStatus]?.label ?? post.myProposalStatus}</div>
          : <button onClick={() => nav(`/posts/${post.id}`)} className="press h-11 rounded-xl bg-primary text-[14px] font-semibold text-white">{st === 'active' ? 'Manage' : 'View'}</button>}
      </div>
      {post.chatId && <button onClick={() => nav(`/chats/${post.chatId}`)} className="press mt-2.5 flex h-11 items-center justify-center gap-2 rounded-xl bg-accent text-[14px] font-semibold text-primary"><MessageCircle className="size-[18px]" />{resp ? 'Open chat with the poster' : 'Open chat'}</button>}
    </article>
  );
}
export default WishCard;
