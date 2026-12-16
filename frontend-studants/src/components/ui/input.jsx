import { cn } from '@/lib/utils';

export function Input({ className, type, ...props }) {
  return <input type={type} data-slot="input" className={cn(
    'h-11 w-full min-w-0 rounded-xl border border-input bg-card px-4 py-2 text-[15px] transition-colors outline-none placeholder:text-muted-foreground',
    'focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:border-destructive disabled:opacity-50', className)} {...props} />;
}
