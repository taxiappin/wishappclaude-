import { cn } from '@/lib/utils';

/** Per-category palette: [tile background, ink, accent]. Flat sticker colours from the Wishapp palette. */
export const ART = {
  service: { c: ['#ffe9a8', '#1d1a3d', '#2f4bff'], label: 'Service' }, job: { c: ['#e6e0ff', '#2f4bff', '#1d1a3d'], label: 'Job' },
  buy: { c: ['#ffe1d9', '#ff5a3c', '#1d1a3d'], label: 'Buy' }, sell: { c: ['#d9f0df', '#1a6d43', '#ffcb2e'], label: 'Sell' },
  match: { c: ['#ffe9a8', '#ff5a3c', '#2f4bff'], label: 'Match' }, task: { c: ['#e6e0ff', '#1d1a3d', '#ffcb2e'], label: 'Task' },
  event: { c: ['#d9f0df', '#2f4bff', '#ffcb2e'], label: 'Event' }, news: { c: ['#ffe1d9', '#1d1a3d', '#ff5a3c'], label: 'News' },
  donation: { c: ['#ffe1d9', '#ff5a3c', '#ffcb2e'], label: 'Donation' },
};
const vars = (cat) => { const [t, i1, i2] = (ART[cat] ?? ART.service).c; return { '--tile': t, '--ink': i1, '--ink2': i2 }; };
const w = (c) => <rect {...c} fill="#fff" opacity=".92" />;

/** Hand-built duotone illustrations. `ink` and `ink2` come from CSS variables set by <ArtTile>. */
const SHAPES = {
  service: (<g><rect x="29" y="22" width="8" height="30" rx="4" transform="rotate(-35 33 37)" fill="var(--ink)" /><circle cx="22" cy="19" r="11" fill="var(--ink2)" /><rect x="16" y="9" width="8" height="9" rx="2" transform="rotate(-35 20 14)" fill="var(--tile)" /><circle cx="46" cy="46" r="5" fill="var(--ink2)" opacity=".5" /></g>),
  job: (<g><rect x="9" y="23" width="46" height="29" rx="7" fill="var(--ink)" /><path d="M23 23v-5a4 4 0 014-4h10a4 4 0 014 4v5" fill="none" stroke="var(--ink2)" strokeWidth="4" /><rect x="9" y="34" width="46" height="5" fill="var(--ink2)" /><rect x="28" y="32" width="8" height="9" rx="2" fill="var(--tile)" /></g>),
  buy: (<g><path d="M14 22h36l-3 30H17z" fill="var(--ink)" /><path d="M23 28v-6a9 9 0 0118 0v6" fill="none" stroke="var(--ink2)" strokeWidth="4" strokeLinecap="round" /><path d="M25 38c2 3 12 3 14 0" fill="none" stroke="var(--tile)" strokeWidth="3" strokeLinecap="round" /></g>),
  sell: (<g><path d="M10 12h22l22 22-18 18L14 30z" fill="var(--ink)" /><circle cx="22" cy="23" r="4.5" fill="var(--tile)" /><text x="36" y="42" fontSize="17" fontWeight="800" fill="var(--tile)" textAnchor="middle" transform="rotate(45 36 38)">₹</text><circle cx="50" cy="14" r="5" fill="var(--ink2)" /></g>),
  match: (<g><circle cx="23" cy="22" r="8.5" fill="var(--ink)" /><path d="M8 50c0-10 7-16 15-16s15 6 15 16z" fill="var(--ink)" /><circle cx="43" cy="26" r="7" fill="var(--ink2)" /><path d="M31 52c0-8 5-13 12-13s12 5 12 13z" fill="var(--ink2)" /></g>),
  task: (<g><rect x="12" y="10" width="40" height="46" rx="7" fill="var(--ink)" /><rect x="24" y="6" width="16" height="9" rx="3" fill="var(--ink2)" /><path d="M20 28l4 4 8-9M20 44l4 4 8-9" fill="none" stroke="var(--tile)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /><rect x="36" y="27" width="10" height="4" rx="2" fill="var(--tile)" /><rect x="36" y="43" width="10" height="4" rx="2" fill="var(--tile)" /></g>),
  event: (<g><rect x="9" y="14" width="46" height="40" rx="8" fill="var(--ink)" /><rect x="9" y="14" width="46" height="13" rx="8" fill="var(--ink2)" /><rect x="19" y="8" width="5" height="12" rx="2.5" fill="var(--ink)" /><rect x="40" y="8" width="5" height="12" rx="2.5" fill="var(--ink)" />{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={17 + c * 12} y={33 + r * 7} width="7" height="4" rx="1.5" fill="var(--tile)" opacity={r === 1 && c === 1 ? 1 : 0.65} />))}</g>),
  news: (<g><rect x="8" y="12" width="40" height="42" rx="6" fill="var(--ink)" /><rect x="40" y="22" width="16" height="32" rx="5" fill="var(--ink2)" /><rect x="14" y="19" width="22" height="8" rx="2" fill="var(--tile)" /><rect x="14" y="32" width="26" height="3.5" rx="1.75" fill="var(--tile)" opacity=".8" /><rect x="14" y="40" width="26" height="3.5" rx="1.75" fill="var(--tile)" opacity=".8" /><rect x="14" y="48" width="16" height="3.5" rx="1.75" fill="var(--tile)" opacity=".8" /></g>),
  donation: (<g><path d="M32 40C14 28 14 14 24 12c5-1 8 2 8 5 0-3 3-6 8-5 10 2 10 16-8 28z" fill="var(--ink)" /><path d="M6 44l10-3 12 3 14-6c3-1 5 2 3 4l-15 9-14 2-8-3z" fill="var(--ink2)" /></g>),
};

export function ArtTile({ cat, className, size = 64, fluid = false }) {
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-2xl', fluid && 'aspect-square w-full', className)}
      style={{ ...(fluid ? {} : { width: size, height: size }), ...vars(cat), background: 'var(--tile)' }}>
      <svg viewBox="0 0 64 64" className={fluid ? 'w-[72%]' : undefined} width={fluid ? undefined : size * 0.78} height={fluid ? undefined : size * 0.78} aria-hidden>{SHAPES[cat] ?? SHAPES.service}</svg>
    </span>
  );
}

/** Full-width cover used when a post has no photo, so every card has imagery. */
export function ArtCover({ cat, className, children }) {
  return (
    <div className={cn('relative overflow-hidden', className)} style={{ ...vars(cat), background: 'var(--tile)' }}>
      <span className="absolute -right-10 -bottom-16 size-56 rounded-full bg-black/5" aria-hidden />
      <svg viewBox="0 0 64 64" aria-hidden className="float absolute right-6 bottom-3 h-[78%] w-auto drop-shadow-[0_6px_0_rgb(29_26_61/.12)]">{SHAPES[cat] ?? SHAPES.service}</svg>
      <svg viewBox="0 0 64 64" aria-hidden className="absolute top-12 left-[42%] w-9 -rotate-12 opacity-25">{SHAPES[cat] ?? SHAPES.service}</svg>
      {children}
    </div>
  );
}
