import { useId } from 'react';
import { Label } from './label';
import { cn } from '@/lib/utils';

/** Label + control + hint/error. Pass a render function to receive the generated id. */
export function Field({ label, hint, error, optional, action, className, children }) {
  const id = useId();
  return (
    <div className={cn('grid gap-1.5', className)}>
      {label && <div className="flex items-center justify-between"><Label htmlFor={id}>{label}{optional && <span className="font-normal text-muted-foreground">optional</span>}</Label>{action}</div>}
      {children(id, !!error)}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
