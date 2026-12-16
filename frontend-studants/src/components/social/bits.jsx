import { BadgeCheck, Check, Star } from 'lucide-react';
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
const STATUS = { active: ['accent', 'Active'], fulfilled: ['success', 'Fulfilled'], pending_review: ['secondary', 'In review'], flagged: ['secondary', 'Flagged'], expired: ['secondary', 'Expired'], closed: ['secondary', 'Closed'], pending: ['secondary', 'Pending'], shortlisted: ['accent', 'Shortlisted'], rejected: ['destructive', 'Declined'] };
export function StatusBadge({ status }) { const [v, l] = STATUS[status] ?? ['secondary', status]; return <Badge variant={v} className="uppercase tracking-wide">{status === 'fulfilled' && <Check />}{l}</Badge>; }
export function Empty({ icon: Icon, cat, title, children, action }) {
  return (
    <div className="grid justify-items-center gap-2 px-6 py-12 text-center">
      {cat ? <ArtTile cat={cat} size={88} /> : <span className="grid size-20 place-items-center rounded-full bg-accent text-primary"><Icon className="size-9" /></span>}
      <h3 className="title-3 mt-2">{title}</h3><p className="subhead max-w-xs text-muted-foreground">{children}</p>{action}
    </div>
  );
}

/** iOS segmented control with optional counts. Same API as before: tabs [{key,label,count}], value, onChange. */
/** Blue-underline tabs with count pills, as in the live app ("Wishes 37 | My Wishes 12"). */
export function UnderlineTabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className={cn('rounded-xl border bg-card', tabs.length > 2 ? 'noscroll flex overflow-x-auto' : 'grid overflow-hidden')} style={tabs.length > 2 ? undefined : { gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)} className={cn('relative flex h-12 items-center justify-center gap-2 whitespace-nowrap text-[15px] font-semibold outline-none focus-visible:bg-muted', tabs.length > 2 && 'min-w-fit flex-1 px-4', value === t.key ? 'text-foreground' : 'text-muted-foreground')}>
          {t.label}{t.count != null && <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', value === t.key ? 'bg-accent text-accent-foreground' : 'bg-secondary text-muted-foreground')}>{t.count}</span>}
          {value === t.key && <span className="absolute inset-x-6 -bottom-px h-[3px] rounded-full bg-primary" />}</button>))}
    </div>
  );
}
export function InfoItem({ icon: Icon, title, sub }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Icon className="size-5 shrink-0 text-foreground" strokeWidth={1.8} />
      <div className="min-w-0 leading-tight"><b className="block truncate text-[15px] font-semibold">{title}</b><span className="block truncate text-[13px] text-muted-foreground">{sub}</span></div>
    </div>
  );
}
