import { BadgeCheck, Star } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ArtTile } from '@/components/brand/CategoryArt';
import { CATS, initials } from '@/meta';

export function UserAvatar({ name, className }) {
  return <Avatar className={className}><AvatarFallback>{initials(name)}</AvatarFallback></Avatar>;
}
export const Verified = ({ className }) => <BadgeCheck aria-label="Verified" className={cn('size-4 shrink-0 fill-primary text-primary-foreground', className)} />;
export function Stars({ value = 0, size = 14, count }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} width={size} height={size} className={n <= Math.round(value) ? 'fill-star text-star' : 'text-border'} />)}
      {count != null && <span className="ml-1 text-xs text-muted-foreground">({count})</span>}
    </span>
  );
}
export function CategoryBadge({ cat, className }) {
  const C = CATS[cat]; if (!C) return null; const I = C.icon;
  return <Badge variant="secondary" className={className}><I />{C.label}</Badge>;
}
const STATUS = { active: ['accent', 'Active'], fulfilled: ['success', 'Fulfilled'], pending_review: ['warning', 'In review'], flagged: ['warning', 'Flagged'], expired: ['secondary', 'Expired'], closed: ['secondary', 'Closed'], pending: ['secondary', 'Pending'], shortlisted: ['accent', 'Shortlisted'], rejected: ['destructive', 'Declined'] };
export function StatusBadge({ status }) { const [v, l] = STATUS[status] ?? ['secondary', status]; return <Badge variant={v}>{l}</Badge>; }
export function Empty({ icon: Icon, cat, title, children, action }) {
  return (
    <div className="grid justify-items-center gap-2 px-6 py-12 text-center">
      {cat ? <ArtTile cat={cat} size={96} className="rounded-3xl" /> : <span className="grid size-20 place-items-center rounded-3xl bg-accent text-primary"><Icon className="size-9" /></span>}
      <h3 className="display tilt mt-2 text-[1.8rem]">{title}</h3><p className="max-w-xs text-sm text-muted-foreground">{children}</p>{action}
    </div>
  );
}

/** Underline tabs with counts, as in the live app ("Wishes 37 | My Wishes 12"). */
export function UnderlineTabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="grid border-b" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)}
          className={cn('relative flex items-center justify-center gap-2 py-3 text-[15px] font-semibold outline-none focus-visible:bg-accent', value === t.key ? 'text-foreground' : 'text-muted-foreground')}>
          {t.label}{t.count != null && <span className="rounded-full bg-sun px-2 py-0.5 text-xs font-bold text-[#1d1a3d]">{t.count}</span>}
          {value === t.key && <span className="absolute inset-x-6 -bottom-px h-1 rounded-full bg-ink" />}
        </button>))}
    </div>
  );
}
export function InfoItem({ icon: Icon, title, sub }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Icon className="size-4" /></span>
      <div className="min-w-0 leading-tight"><b className="block truncate text-sm font-semibold">{title}</b><span className="block truncate text-xs text-muted-foreground">{sub}</span></div>
    </div>
  );
}
