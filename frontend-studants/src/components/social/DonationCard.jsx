import { HandHeart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { inr } from '@/meta';

const STATUS = { paid: ['success', 'Paid'], pending: ['secondary', 'Awaiting payment'], failed: ['destructive', 'Failed'] };
const when = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** One donation I made, with where it went and how the fundraiser is doing. */
export default function DonationCard({ d }) {
  const [variant, label] = STATUS[d.status] ?? ['secondary', d.status]; const pct = d.goalAmount ? Math.min(100, Math.round((d.raisedAmount / d.goalAmount) * 100)) : null;
  return (
    <article className="card-surface grid gap-3 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-primary"><HandHeart className="size-5" /></span>
        <div className="min-w-0 flex-1 leading-tight"><b className="block font-display text-[22px]">{inr(d.amount)}</b><span className="text-[13px] text-muted-foreground">{when(d.createdAt)}</span></div>
        <Badge variant={variant} className="uppercase tracking-wide">{label}</Badge>
      </div>
      <Link to={`/posts/${d.postId}`} className="title-3 border-t pt-3">{d.title}</Link>
      <p className="-mt-1 text-[13px] text-muted-foreground">For {d.beneficiary}{d.postStatus === 'fulfilled' ? ' · goal reached' : ''}</p>
      {pct !== null && <div className="grid gap-1.5"><div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div><p className="text-[13px]"><b>{inr(d.raisedAmount)}</b> <span className="text-muted-foreground">raised of {inr(d.goalAmount)} · {pct}%</span></p></div>}
    </article>
  );
}
