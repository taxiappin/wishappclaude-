import { DropdownMenu as M } from 'radix-ui';
import { cn } from '@/lib/utils';

export const DropdownMenu = M.Root;
export const DropdownMenuTrigger = M.Trigger;
export const DropdownMenuContent = ({ className, sideOffset = 6, align = 'end', ...p }) => (
  <M.Portal><M.Content sideOffset={sideOffset} align={align} className={cn('z-50 min-w-44 rounded-xl border bg-popover shadow-lg p-1.5 shadow-2xl backdrop-blur-xl text-popover-foreground shadow-lg data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0', className)} {...p} /></M.Portal>
);
export const DropdownMenuItem = ({ className, variant, ...p }) => <M.Item className={cn('flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none select-none focus:bg-accent focus:text-accent-foreground [&_svg]:size-4', variant === 'destructive' && 'text-destructive focus:bg-destructive/10 focus:text-destructive', className)} {...p} />;
export const DropdownMenuSeparator = ({ className, ...p }) => <M.Separator className={cn('-mx-1 my-1 h-px bg-border', className)} {...p} />;
export const DropdownMenuLabel = ({ className, ...p }) => <M.Label className={cn('px-3 py-1.5 text-xs font-semibold text-muted-foreground', className)} {...p} />;
