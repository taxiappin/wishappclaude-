import { cn } from '@/lib/utils';

export function Input({ className, type, ...props }) {
  return <input type={type} data-slot="input" className={cn(
    'h-12 w-full min-w-0 rounded-full border-[1.5px] border-input bg-card px-5 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground md:text-sm',
    'focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50', className)} {...props} />;
}
