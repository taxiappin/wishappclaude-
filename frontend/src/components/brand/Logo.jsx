import { cn } from '@/lib/utils';

/** Wishapp mark: sun-yellow disc, navy "w" and a spark. */
export function LogoMark({ className, size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Wishapp" className={className}>
      <circle cx="24" cy="24" r="23" fill="#ffcb2e" stroke="#1d1a3d" strokeWidth="2.5" />
      <path d="M11 18l6 15 7-12 7 12 6-15" fill="none" stroke="#1d1a3d" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M37 6.5l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#ff5a3c" stroke="#1d1a3d" strokeWidth="1" />
    </svg>
  );
}
export function Logo({ className, size = 36, wordmark = true }) {
  return <span className={cn('inline-flex items-center gap-2', className)}><LogoMark size={size} />{wordmark && <span className="display text-[1.7rem] tracking-wide">Wishapp</span>}</span>;
}
