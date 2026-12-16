import { Tabs as TabsPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Tabs = ({ className, ...p }) => <TabsPrimitive.Root className={cn('flex flex-col gap-3', className)} {...p} />;
export const TabsList = ({ className, ...p }) => <TabsPrimitive.List className={cn('inline-flex h-12 w-full items-center rounded-full bg-secondary p-1 text-muted-foreground', className)} {...p} />;
export const TabsTrigger = ({ className, ...p }) => <TabsPrimitive.Trigger className={cn('inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring data-[state=active]:bg-ink data-[state=active]:text-background', className)} {...p} />;
export const TabsContent = ({ className, ...p }) => <TabsPrimitive.Content className={cn('outline-none', className)} {...p} />;
