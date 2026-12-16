import { Progress as P } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Progress = ({ className, value, ...p }) => (
  <P.Root value={value} className={cn('relative h-2 w-full overflow-hidden rounded-full bg-secondary', className)} {...p}>
    <P.Indicator className="h-full w-full flex-1 bg-primary transition-all" style={{ transform: `translateX(-${100 - (value || 0)}%)` }} />
  </P.Root>
);
