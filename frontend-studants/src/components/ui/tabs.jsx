import { Tabs as TabsPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Tabs = ({ className, ...p }) => <TabsPrimitive.Root className={cn('flex flex-col gap-3', className)} {...p} />;
export const TabsList = ({ className, ...p }) => <TabsPrimitive.List className={cn('grid w-full auto-cols-fr grid-flow-col border-b', className)} {...p} />;
export const TabsTrigger = ({ className, ...p }) => <TabsPrimitive.Trigger className={cn('relative inline-flex h-11 items-center justify-center gap-1.5 text-[15px] font-semibold text-muted-foreground transition-colors outline-none data-[state=active]:text-foreground data-[state=active]:after:absolute data-[state=active]:after:inset-x-6 data-[state=active]:after:-bottom-px data-[state=active]:after:h-[3px] data-[state=active]:after:rounded-full data-[state=active]:after:bg-primary', className)} {...p} />;
export const TabsContent = ({ className, ...p }) => <TabsPrimitive.Content className={cn('outline-none', className)} {...p} />;
