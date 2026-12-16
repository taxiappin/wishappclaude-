import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { CATS } from '@/meta';

export function Chips({ options, value, selected, onChange, className }) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)} role="group">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={selected ? selected.includes(o.value) : value === o.value} onClick={() => onChange(o.value)}
          className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring',
            (selected ? selected.includes(o.value) : value === o.value) ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-accent')}>{o.icon && <o.icon className="size-4" />}{o.label}</button>))}
    </div>
  );
}
export const catOptions = Object.entries(CATS).map(([value, c]) => ({ value, label: c.label, icon: c.icon }));

export default function FilterSheet({ open, onOpenChange, value, onChange, radiusKm, onRadius }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetTitle>Filters</SheetTitle>
        <div className="grid gap-5">
          <div className="grid gap-1.5"><Label htmlFor="q">Search</Label><Input id="q" placeholder="Plumber, iPhone, tuition" value={value.q} onChange={(e) => set('q', e.target.value)} /></div>
          <div className="grid gap-2"><Label>Category</Label><Chips value={value.category} onChange={(v) => set('category', v)} options={[{ value: '', label: 'All' }, ...catOptions]} /></div>
          <div className="grid gap-2"><Label>Distance</Label><Chips value={radiusKm} onChange={onRadius} options={[10, 20, 50].map((r) => ({ value: r, label: `${r} km` }))} /></div>
          <div className="flex items-center gap-2"><Checkbox id="all" checked={value.all} onCheckedChange={(c) => set('all', !!c)} /><Label htmlFor="all" className="font-normal">Ignore my saved topics</Label></div>
          <div className="flex gap-2"><Button variant="outline" onClick={() => onChange({ q: '', category: '', all: false })}>Reset</Button><Button className="flex-1" onClick={() => onOpenChange(false)}>Show results</Button></div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
