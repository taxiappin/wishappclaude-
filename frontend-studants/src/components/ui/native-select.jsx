import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Native <select> styled like shadcn's Select: best mobile UX, zero JS. */
export const NativeSelect = ({ className, children, ...p }) => (
  <div className="relative"><select className={cn('h-11 w-full appearance-none rounded-xl border border-input bg-card pr-10 pl-4 text-[15px] outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring', className)} {...p}>{children}</select>
    <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" /></div>
);
