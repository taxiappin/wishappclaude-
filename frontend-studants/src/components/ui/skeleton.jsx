import { cn } from '@/lib/utils';
export const Skeleton = ({ className, ...p }) => <div className={cn('animate-pulse rounded-lg bg-muted', className)} {...p} />;
