import { AgentKind } from '@agentrelay/shared';
import { AGENT_KIND_LABELS } from '../constants/agent-kinds';
import type { KindPickerProps } from '../interfaces/kind-picker-props.interface';
import { AgentLogo } from './agent-logo';

/** Picks the app that an agent runs in, by its logo. */
export function KindPicker({ value, onChange }: KindPickerProps) {
  return (
    <fieldset className="grid grid-cols-3 gap-2">
      <legend className="pb-2 text-xs font-bold text-foreground/80">App</legend>
      {Object.values(AgentKind).map((kind) => (
        <label
          key={kind}
          className="flex cursor-pointer items-center gap-2 rounded-xl border bg-card p-3 font-medium transition-colors hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-1"
        >
          <input
            type="radio"
            className="sr-only"
            name="agent-kind"
            value={kind}
            checked={kind === value}
            onChange={() => onChange(kind)}
          />
          <AgentLogo kind={kind} className="size-5" />
          {AGENT_KIND_LABELS[kind]}
        </label>
      ))}
    </fieldset>
  );
}
