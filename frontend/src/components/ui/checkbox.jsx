import { Check } from 'lucide-react';
import { Checkbox as C } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Checkbox = ({ className, ...p }) => (
  <C.Root className={cn('peer size-5 shrink-0 rounded-md border border-input bg-card shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground', className)} {...p}>
    <C.Indicator className="flex items-center justify-center"><Check className="size-3.5" strokeWidth={3} /></C.Indicator>
  </C.Root>
);
