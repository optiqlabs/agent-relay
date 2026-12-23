import { TriangleAlert } from 'lucide-react';
import { cn } from '../utils/cn.util';
import { Button } from './button';

interface InlineErrorProps {
  message: string;
  onRetry?: (() => void) | undefined;
  className?: string;
}

/** Something that failed, above whatever is still on the screen. */
export function InlineError({ message, onRetry, className }: InlineErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-center gap-2.5 rounded-xl border border-foreground bg-card px-4 py-2.5 text-sm',
        className,
      )}
    >
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 [overflow-wrap:anywhere]">{message}</p>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
