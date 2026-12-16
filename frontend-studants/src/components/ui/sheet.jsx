import { X } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;
export const SheetTitle = ({ className, ...p }) => <SheetPrimitive.Title className={cn('text-lg font-semibold', className)} {...p} />;
export const SheetDescription = ({ className, ...p }) => <SheetPrimitive.Description className={cn('text-sm text-muted-foreground', className)} {...p} />;
export function SheetContent({ className, children, side = 'bottom', ...p }) {
  const sides = { bottom: 'inset-x-0 bottom-0 mx-auto max-w-xl rounded-t-3xl data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom', right: 'inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right' };
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <SheetPrimitive.Content className={cn('fixed z-50 flex max-h-[88dvh] flex-col gap-4 overflow-auto bg-card px-5 pt-3 pb-8 shadow-2xl outline-none transition ease-in-out data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=open]:animate-in data-[state=open]:duration-300', sides[side], className)} {...p}>
        <span className="mx-auto -mb-1 h-[5px] w-9 rounded-full bg-[rgb(60_60_67/.3)]" aria-hidden />
        {children}
        <SheetPrimitive.Close className="absolute top-3.5 right-4 grid size-7 place-items-center rounded-full bg-secondary text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring"><X className="size-4" strokeWidth={2.5} /><span className="sr-only">Close</span></SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}
