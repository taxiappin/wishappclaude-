import { cn } from '@/lib/utils';
import { CATS } from '@/meta';

/** One-colour category icons: blue on a soft blue circle. */
export function ArtTile({ cat, size = 44, className, fluid = false }) {
  const I = CATS[cat]?.icon ?? CATS.service.icon;
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-full bg-accent text-primary', fluid && 'aspect-square w-full', className)} style={fluid ? undefined : { width: size, height: size }}>
      <I style={fluid ? undefined : { width: size * 0.48, height: size * 0.48 }} className={fluid ? 'size-1/2' : undefined} strokeWidth={2} aria-hidden />
    </span>
  );
}
/** Cover used when a wish has no photo: soft blue field with a large icon. */
export function ArtCover({ cat, className, children }) {
  const I = CATS[cat]?.icon ?? CATS.service.icon;
  return <div className={cn('relative grid place-items-center overflow-hidden bg-accent text-primary', className)}><I className="size-20 opacity-60" strokeWidth={1.5} aria-hidden />{children}</div>;
}
