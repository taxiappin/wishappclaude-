import { cn } from '@/lib/utils';

export function Textarea({ className, ...props }) {
  return <textarea data-slot="textarea" className={cn('flex min-h-24 w-full rounded-xl border border-input bg-card px-4 py-3 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:border-destructive disabled:opacity-50', className)} {...props} />;
}
