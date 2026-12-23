import { ScreenHeader } from '@agentrelay/ui';
import type { PageProps } from '../interfaces/page-props.interface';

/** A header that stays, and the content over the full width below it. */
export function Page({ children, ...header }: PageProps) {
  return (
    <main className="flex h-full flex-col">
      <ScreenHeader {...header} />
      <div className="flex-1 overflow-y-auto">
        <div className="grid gap-5 p-4 sm:p-6 lg:px-8">{children}</div>
      </div>
    </main>
  );
}
