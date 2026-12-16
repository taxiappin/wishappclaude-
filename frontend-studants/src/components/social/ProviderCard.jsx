import { CalendarPlus, MapPin, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api';
import { Stars, UserAvatar, Verified } from '@/components/social/bits';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { priceText } from '@/meta';

/** Open (or start) a private chat. Pass postId to make it a chat about one wish. */
export async function openDirectChat(nav, userId, postId) {
  try { nav(`/chats/${(await api.post('/chats/direct', { userId, ...(postId != null && { postId }) })).id}`); } catch (e) { toast.error(e.message); }
}

/** One provider in Discover → Book: who, how far, how good, what they offer and what it costs. */
export default function ProviderCard({ p, active, onSelect, onBook }) {
  const nav = useNavigate();
  return (
    <article className={cn('rounded-2xl border bg-card p-3', active && 'border-primary ring-2 ring-primary/25')}>
      <button onClick={onSelect} className="flex w-full min-w-0 items-center gap-3 text-left">
        <span className="relative shrink-0"><UserAvatar name={p.name} className="size-12" />{p.online && <span className="absolute right-0 bottom-0 size-3.5 rounded-full border-2 border-card bg-lime" aria-label="Online" />}</span>
        <span className="min-w-0 flex-1"><b className="flex items-center gap-1 truncate text-[15px]">{p.name}{p.verified && <Verified />}</b>
          <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">{p.rating ? <Stars value={p.rating} size={12} count={p.ratingCount} /> : <span>New</span>}<span className="inline-flex items-center gap-0.5"><MapPin className="size-3" />{p.distanceKm} km</span>{p.completedCount > 0 && <span>{p.completedCount} jobs done</span>}</span></span>
        <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold', p.online ? 'bg-lime text-[#14210a]' : 'bg-secondary text-muted-foreground')}>{p.online ? 'ONLINE' : 'OFFLINE'}</span>
      </button>
      <ul className="mt-2.5 grid gap-1.5">
        {p.services.slice(0, 2).map((s) => <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2 text-sm"><span className="min-w-0 truncate font-medium">{s.title}</span><b className="shrink-0">{priceText(s)}</b></li>)}
        {p.services.length > 2 && <li className="px-1 text-xs text-muted-foreground">+{p.services.length - 2} more services</li>}
      </ul>
      <div className="mt-3 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => openDirectChat(nav, p.id)}><MessageCircle />Message</Button><Button className="flex-[1.4]" onClick={() => onBook(p)}><CalendarPlus />Book</Button></div>
    </article>
  );
}
