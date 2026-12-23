import type { ReactNode } from 'react';

interface ScreenHeaderProps {
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  /** Buttons at the right end. */
  actions?: ReactNode;
}

/** The band at the top of a page. The page scrolls below it. */
export function ScreenHeader({ title, subtitle, icon, actions }: ScreenHeaderProps) {
  return (
    <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-lg font-bold tracking-tight sm:text-xl">
          {icon && (
            <span className="shrink-0 text-primary [&>svg]:size-5" aria-hidden>
              {icon}
            </span>
          )}
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}
