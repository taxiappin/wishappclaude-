import { CalendarClock, Check, MapPin, MessageCircle, Star, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api';
import { Stars, UserAvatar, Verified } from '@/components/social/bits';
import { openDirectChat } from '@/components/social/ProviderCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { fmtWhen, priceText } from '@/meta';

const STATUS = { requested: ['accent', 'Requested'], accepted: ['success', 'Confirmed'], completed: ['success', 'Completed'], declined: ['secondary', 'Declined'], cancelled: ['secondary', 'Cancelled'] };

function RateSheet({ booking, open, onOpenChange, onDone }) {
  const [stars, setStars] = useState(5); const [review, setReview] = useState(''); const [busy, setBusy] = useState(false);
  const send = async () => { setBusy(true); try { onDone((await api.post(`/bookings/${booking.id}/rate`, { rating: stars, review })).booking); toast.success('Thanks for rating'); onOpenChange(false); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}><SheetContent>
      <SheetTitle>Rate {booking.with.name}</SheetTitle><SheetDescription>{booking.serviceTitle}</SheetDescription>
      <div className="flex justify-center gap-1.5" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setStars(n)} className="p-1"><Star className={cn('size-9', n <= stars ? 'fill-star text-star' : 'text-border')} /></button>)}</div>
      <Textarea aria-label="Review" rows={3} maxLength={500} placeholder="How did it go? (optional)" value={review} onChange={(e) => setReview(e.target.value)} />
      <Button size="lg" disabled={busy} onClick={send}>Submit rating</Button>
    </SheetContent></Sheet>
  );
}

/** A booking from either side. The actions shown depend on who you are and the booking's status. */
export default function BookingCard({ b, onChange }) {
  const nav = useNavigate(); const [busy, setBusy] = useState(false); const [rate, setRate] = useState(false);
  const act = async (action) => { setBusy(true); try { onChange((await api.patch(`/bookings/${b.id}`, { action })).booking); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  const [variant, text] = STATUS[b.status]; const provider = b.role === 'provider'; const live = b.status === 'requested' || b.status === 'accepted';
  return (
    <article className="card-surface grid gap-3 p-4">
      <div className="flex items-center justify-between gap-2"><span className="rounded-lg border bg-muted px-2.5 py-1 font-mono text-xs">{b.code}</span>
        <span className="flex items-center gap-2"><span className="text-xs text-muted-foreground">{provider ? 'Booked with you' : 'You booked'}</span><Badge variant={variant} className="uppercase tracking-wide">{b.status === 'completed' && <Check />}{text}</Badge></span></div>
      <div className="min-w-0"><h3 className="title-3 truncate">{b.serviceTitle}</h3><p className="text-sm text-muted-foreground">{priceText(b)}</p></div>
      <Link to={`/people/${b.with.id}`} className="flex min-w-0 items-center gap-3 rounded-2xl bg-muted p-2.5"><UserAvatar name={b.with.name} className="size-10" />
        <span className="min-w-0 flex-1"><b className="flex items-center gap-1 truncate">{b.with.name}{b.with.verified && <Verified />}</b><span className="text-[13px] text-muted-foreground">{provider ? 'Customer' : 'Provider'}</span></span></Link>
      <div className="grid gap-1.5 text-sm"><p className="flex items-center gap-2"><CalendarClock className="size-4 shrink-0 text-primary" /><b>{fmtWhen(b.scheduledAt)}</b></p>
        {b.address && <p className="flex items-center gap-2"><MapPin className="size-4 shrink-0 text-primary" />{b.address}</p>}{b.note && <p className="rounded-xl bg-muted px-3 py-2 text-muted-foreground">“{b.note}”</p>}</div>
      {b.rating != null && <div className="flex items-center gap-2 text-sm"><Stars value={b.rating} size={16} />{b.review && <span className="text-muted-foreground">“{b.review}”</span>}</div>}
      <div className="flex flex-wrap gap-2">
        {provider && b.status === 'requested' && <><Button disabled={busy} className="flex-1" onClick={() => act('accept')}><Check />Accept</Button><Button disabled={busy} variant="outline" className="flex-1" onClick={() => act('decline')}><X />Decline</Button></>}
        {provider && b.status === 'accepted' && <Button disabled={busy} className="flex-1 btn-lime" onClick={() => act('complete')}><Check />Mark as done</Button>}
        {b.canRate && <Button className="flex-1 btn-lime" onClick={() => setRate(true)}><Star />Rate this job</Button>}
        {live && <Button disabled={busy} variant="outline" onClick={() => act('cancel')}>Cancel</Button>}
        <Button variant="outline" size="icon" aria-label={`Message ${b.with.name}`} onClick={() => openDirectChat(nav, b.with.id)}><MessageCircle /></Button>
      </div>
      {b.canRate && <RateSheet booking={b} open={rate} onOpenChange={setRate} onDone={onChange} />}
    </article>
  );
}
