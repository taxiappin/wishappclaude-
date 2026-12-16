import { Avatar as AvatarPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Avatar = ({ className, ...props }) => <AvatarPrimitive.Root data-slot="avatar" className={cn('relative flex size-10 shrink-0 overflow-hidden rounded-full', className)} {...props} />;
export const AvatarImage = ({ className, ...props }) => <AvatarPrimitive.Image className={cn('aspect-square size-full', className)} {...props} />;
export const AvatarFallback = ({ className, ...props }) => <AvatarPrimitive.Fallback className={cn('flex size-full items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground', className)} {...props} />;
