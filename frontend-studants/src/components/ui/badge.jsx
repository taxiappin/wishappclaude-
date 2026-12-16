import { cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

const badgeVariants = cva('inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap [&>svg]:size-3 [&>svg]:pointer-events-none', {
  variants: {
    variant: {
      default: 'border-transparent bg-primary text-primary-foreground',
      secondary: 'border-transparent bg-secondary text-secondary-foreground',
      outline: 'text-foreground',
      accent: 'border-transparent bg-accent text-accent-foreground',
      sun: 'border-transparent bg-lime text-navy',
      ink: 'border-transparent bg-navy text-white',
      success: 'border-transparent bg-lime-soft text-lime-ink',
      warning: 'border-transparent bg-secondary text-muted-foreground',
      destructive: 'border-transparent bg-destructive/10 text-destructive',
    },
  },
  defaultVariants: { variant: 'secondary' },
});
export function Badge({ className, variant, asChild = false, ...props }) {
  const Comp = asChild ? Slot.Root : 'span';
  return <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}
