import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/** Swipeable image carousel (CSS scroll-snap) with dots and a counter. */
export default function Carousel({ images, className, imgClass = 'aspect-[4/3]', children }) {
  const ref = useRef();
  const [i, setI] = useState(0);
  const onScroll = () => { const el = ref.current; if (el) setI(Math.round(el.scrollLeft / el.clientWidth)); };
  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      <div ref={ref} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {images.map((u, n) => <img key={u} src={u} alt={`Photo ${n + 1} of ${images.length}`} loading={n ? 'lazy' : 'eager'} className={cn('w-full shrink-0 snap-center object-cover', imgClass)} />)}
      </div>
      {images.length > 1 && (<>
        <span className="absolute right-3 bottom-3 rounded-full bg-black/55 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur">{i + 1}/{images.length}</span>
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>{images.map((_, n) => <span key={n} className={cn('size-1.5 rounded-full bg-white/60 transition-all', n === i && 'w-4 bg-white')} />)}</div>
      </>)}
      {children}
    </div>
  );
}
