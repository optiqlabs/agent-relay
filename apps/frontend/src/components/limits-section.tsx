import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import { useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { LimitsSectionProps } from '../interfaces/limits-section-props.interface';
import { saveLimits } from '../services/threads.service';
import { ErrorNotice } from './error-notice';
import { Field } from './field';

export function LimitsSection({ detail, onChanged }: LimitsSectionProps) {
  const { threadId, limits, used } = detail;
  const [turns, setTurns] = useState(String(limits.turns));
  const [tokens, setTokens] = useState(String(limits.tokens));
  const { busy, error, run } = useAction();
  const changed = Number(turns) !== limits.turns || Number(tokens) !== limits.tokens;

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void run(async () => {
      await saveLimits(threadId, {
        turns: Number(turns),
        tokens: Number(tokens),
      });
      await onChanged();
    });
  }

  return (
    <section className="details__section">
      <h2 className="details__title">Limits</h2>
      <p>
        The thread pauses when it reaches either one. Continuing it starts both again from zero.
      </p>
      <form className="form" onSubmit={onSubmit}>
        <Field
          id="limit-turns"
          label="Agent turns"
          hint={`${used.turns} of ${limits.turns} used. Two agents use two turns a round.`}
        >
          <InputText
            id="limit-turns"
            type="number"
            required
            min={1}
            max={100}
            value={turns}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setTurns(event.currentTarget.value)}
          />
        </Field>
        <Field
          id="limit-tokens"
          label="Tokens sent to agents"
          hint={`About ${used.tokens.toLocaleString()} used. This is an estimate of what agents read here, not of their own thinking.`}
        >
          <InputText
            id="limit-tokens"
            type="number"
            required
            min={1}
            max={10_000_000}
            value={tokens}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              setTokens(event.currentTarget.value)
            }
          />
        </Field>
        <ErrorNotice message={error} />
        {changed && (
          <div className="form__actions">
            <Button type="submit" size="small" disabled={busy}>
              Save limits
            </Button>
          </div>
        )}
      </form>
    </section>
  );
}
