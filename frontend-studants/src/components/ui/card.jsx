import { cn } from '@/lib/utils';

export const Card = ({ className, ...p }) => <div data-slot="card" className={cn('flex flex-col gap-4 rounded-xl border bg-card py-4 text-card-foreground shadow-xs', className)} {...p} />;
export const CardHeader = ({ className, ...p }) => <div data-slot="card-header" className={cn('flex items-start gap-3 px-4', className)} {...p} />;
export const CardTitle = ({ className, ...p }) => <h3 data-slot="card-title" className={cn('leading-snug font-semibold', className)} {...p} />;
export const CardDescription = ({ className, ...p }) => <p className={cn('text-sm text-muted-foreground', className)} {...p} />;
export const CardContent = ({ className, ...p }) => <div data-slot="card-content" className={cn('px-4', className)} {...p} />;
export const CardFooter = ({ className, ...p }) => <div data-slot="card-footer" className={cn('flex items-center px-4', className)} {...p} />;
