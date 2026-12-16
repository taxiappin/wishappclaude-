import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { ArtTile } from '@/components/brand/CategoryArt';
import { cn } from '@/lib/utils';
import { CATS } from '@/meta';

/** Illustrated category tiles in the Shopy "shop card" style. Tapping one filters the feed. */
export default function CategoryGrid({ value, onChange }) {
  const [all, setAll] = useState(false);
  const keys = Object.keys(CATS);
  const shown = all ? keys : keys.slice(0, 6);
  return (
    <section aria-label="Browse by category" className="grid gap-4">
      <div className="flex items-end justify-between gap-3"><div><span className="eyebrow">On your street</span><h2 className="display tilt text-[2rem]">What do you need?</h2></div>
        {value && <button className="shrink-0 text-sm font-bold underline" onClick={() => onChange('')}>Clear</button>}</div>
      <div className="grid grid-cols-3 gap-3">
        {shown.map((k, i) => (
          <button key={k} aria-pressed={value === k} onClick={() => onChange(value === k ? '' : k)} style={{ '--i': i }}
            className={cn('press lift rise overflow-hidden rounded-[1.125rem] bg-card text-left', value === k && 'ring-[3px] ring-ink')}>
            <ArtTile cat={k} size={0} fluid className="rounded-none" />
            <span className="block px-3 py-2.5 text-[15px] font-bold">{CATS[k].label}</span></button>))}
      </div>
      <button onClick={() => setAll(!all)} className="mx-auto flex items-center gap-1 text-sm font-bold">{all ? 'Show less' : 'More categories'}<ChevronDown className={cn('size-4 transition-transform', all && 'rotate-180')} /></button>
    </section>
  );
}
