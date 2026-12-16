import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Native <select> styled like shadcn's Select: best mobile UX, zero JS. */
export const NativeSelect = ({ className, children, ...p }) => (
  <div className="relative"><select className={cn('h-12 w-full appearance-none rounded-full border-[1.5px] border-input bg-card pr-10 pl-5 text-base shadow-xs outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring md:text-sm', className)} {...p}>{children}</select>
    <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" /></div>
);
