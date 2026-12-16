import { cn } from '@/lib/utils';

/** App icon: blue square with the white "W" mark. */
export function LogoMark({ className, size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" role="img" aria-label="Wishapp" className={cn(className)} style={{ borderRadius: '22.37%' }}>
      <rect width="512" height="512" fill="#0b4dff" />
      <g fill="none" stroke="#fff" strokeWidth="58" strokeLinecap="round"><path d="M123 172l59 168" /><path d="M391 172l-60 168" /></g>
      <circle cx="257" cy="258" r="52" fill="#fff" />
    </svg>
  );
}
/** The blue "W" glyph used in the app header. */
export function Glyph({ className, size = 40 }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="70 120 372 270" role="img" aria-label="Wishapp" className={cn(className)}>
      <g fill="none" stroke="#0b4dff" strokeWidth="58" strokeLinecap="round"><path d="M123 172l59 168" /><path d="M391 172l-60 168" /></g><circle cx="257" cy="258" r="52" fill="#0b4dff" />
    </svg>
  );
}
export function Logo({ className, size = 36 }) { return <span className={cn('inline-flex items-center gap-2.5', className)}><LogoMark size={size} /><span className="title-3">Wishapp</span></span>; }
