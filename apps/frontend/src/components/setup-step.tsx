import type { SetupStepProps } from '../interfaces/setup-step-props.interface';

/** One numbered step. The list around it does the counting. */
export function SetupStep({ title, children }: SetupStepProps) {
  return (
    <li className="relative pl-9 [counter-increment:step] before:absolute before:left-0 before:top-0 before:grid before:size-6 before:place-items-center before:rounded-full before:bg-accent before:text-xs before:font-bold before:text-primary before:content-[counter(step)]">
      <h3 className="pb-1 font-bold leading-6">{title}</h3>
      <div className="grid gap-2.5">{children}</div>
    </li>
  );
}
