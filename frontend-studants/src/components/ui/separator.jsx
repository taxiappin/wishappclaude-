import { Separator as S } from 'radix-ui';
import { cn } from '@/lib/utils';
export const Separator = ({ className, orientation = 'horizontal', ...p }) => <S.Root orientation={orientation} decorative className={cn('shrink-0 bg-border', orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px', className)} {...p} />;
