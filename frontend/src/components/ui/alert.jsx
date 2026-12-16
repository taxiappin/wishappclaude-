import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva('relative grid w-full grid-cols-[auto_1fr] items-start gap-x-3 gap-y-0.5 rounded-lg border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4', {
  variants: { variant: {
    default: 'bg-card text-card-foreground', info: 'border-primary/25 bg-accent text-accent-foreground',
    success: 'border-success/30 bg-success/10 text-success', warning: 'border-warning/40 bg-warning/15 text-[oklch(0.45_0.1_70)] dark:text-warning',
    destructive: 'border-destructive/30 bg-destructive/10 text-destructive',
  } }, defaultVariants: { variant: 'default' },
});
export const Alert = ({ className, variant, ...p }) => <div role={variant === 'destructive' ? 'alert' : 'status'} className={cn(alertVariants({ variant }), className)} {...p} />;
export const AlertDescription = ({ className, ...p }) => <div className={cn('col-start-2 text-sm [&_p]:leading-relaxed', className)} {...p} />;
