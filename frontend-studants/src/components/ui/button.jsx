import { cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-[background-color,transform,opacity] duration-150 outline-none disabled:pointer-events-none disabled:opacity-45 active:scale-[.98] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-[#1f56dc]',
        sun: 'bg-lime text-[#1b2a00] hover:brightness-95',
        ink: 'bg-foreground text-white hover:opacity-90',
        tinted: 'bg-accent text-accent-foreground hover:brightness-95',
        gray: 'bg-secondary text-foreground hover:brightness-95',
        outline: 'border border-input bg-card text-foreground hover:bg-muted',
        destructive: 'bg-destructive text-white',
        ghost: 'text-primary hover:bg-accent',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: { default: 'h-11 px-5 text-[15px]', sm: 'h-9 gap-1.5 px-3.5 text-[13px]', lg: 'h-12 px-6 text-[16px]', icon: 'size-10 rounded-full', 'icon-sm': 'size-8 rounded-full' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot.Root : 'button';
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
export { Button, buttonVariants };
