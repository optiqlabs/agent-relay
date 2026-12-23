import type { ReactNode } from 'react';
import { cn } from '../utils/cn.util';
import { PulseGrid } from './pulse-grid';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** Draws the squares behind it. For a page that holds nothing else. */
  artwork?: boolean;
  className?: string;
}

/** What a list or a page shows while it holds nothing. */
export function EmptyState(props: EmptyStateProps) {
  const { icon, title, description, action, artwork = false, className } = props;
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input px-6 py-10 text-center',
        artwork && 'relative isolate overflow-hidden',
        className,
      )}
    >
      {artwork && <PulseGrid />}
      {icon && (
        <span
          aria-hidden
          className="mb-1 flex size-9 items-center justify-center rounded-full bg-accent text-primary [&_svg]:size-4"
        >
          {icon}
        </span>
      )}
      <p className="text-sm font-semibold">{title}</p>
      {description && (
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
