import { Check, ChevronDown, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const RADII = [[10, 'Nearby streets'], [20, 'Your area'], [50, 'Across the city']];

/** Where I am and how far I look. Tap to change the distance or open settings to move. */
export default function LocationChip({ className, compact = false }) {
  const { user, setUser } = useAuth(); const nav = useNavigate(); const [open, setOpen] = useState(false);
  const pick = async (radiusKm) => { try { setUser((await api.patch('/users/me', { radiusKm })).user); setOpen(false); } catch (e) { toast.error(e.message); } };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Change location or distance" className={cn('press flex min-w-0 items-center gap-2 text-left', compact ? 'flex-1' : 'h-11 shrink-0 rounded-full border bg-card px-3.5 shadow-sm', className)}>
          {!compact && <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-primary"><MapPin className="size-3.5" /></span>}
          <span className="min-w-0 leading-tight"><span className="flex items-center gap-1 text-[15px] font-semibold"><span className="max-w-[10rem] truncate">{user.areaLabel || 'Set location'}</span><ChevronDown className="size-4 shrink-0 text-muted-foreground" /></span>
            <span className="block text-[12px] text-muted-foreground">within {user.radiusKm} km</span></span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-3">
        <p className="mb-2 text-sm font-bold">Show wishes within</p>
        <div className="grid gap-1.5">{RADII.map(([r, l]) => (
          <button key={r} onClick={() => pick(r)} aria-pressed={user.radiusKm === r} className={cn('press flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left', user.radiusKm === r ? 'border-primary bg-accent' : 'hover:bg-secondary')}>
            <b className="w-14 font-display text-lg">{r} km</b><span className="flex-1 text-sm text-muted-foreground">{l}</span>{user.radiusKm === r && <Check className="size-4 text-primary" strokeWidth={3} />}</button>))}</div>
        <button onClick={() => { setOpen(false); nav('/profile'); }} className="mt-3 w-full rounded-xl border px-3 py-2.5 text-sm font-semibold text-primary hover:bg-secondary">Change my location</button>
      </PopoverContent>
    </Popover>
  );
}
