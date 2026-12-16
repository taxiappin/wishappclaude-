import { cn } from '@/lib/utils';

export function Textarea({ className, ...props }) {
  return <textarea data-slot="textarea" className={cn(
    'flex min-h-24 w-full rounded-3xl border-[1.5px] border-input bg-card px-5 py-3 text-base shadow-xs outline-none placeholder:text-muted-foreground md:text-sm',
    'focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:border-destructive disabled:opacity-50', className)} {...props} />;
}
