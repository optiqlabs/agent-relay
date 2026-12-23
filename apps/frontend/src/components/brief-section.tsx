import type { Brief, BriefVersion, Serialized } from '@agentrelay/shared';
import { Button, Textarea } from '@agentrelay/ui';
import { useState, type SyntheticEvent, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import { useAgents } from '../hooks/use-agents';
import type { BriefSectionProps } from '../interfaces/brief-section-props.interface';
import { fetchBriefs, removeBrief, saveBrief } from '../services/threads.service';
import { fullTime } from '../utils/time.util';
import { ErrorNotice } from './error-notice';
import { RemoveButton } from './remove-button';

/** The brief that every agent reads first, with a form to change it and its older versions. */
export function BriefSection({ threadId, brief, onChanged }: BriefSectionProps) {
  // Holds the version being edited, so that a newer one from an agent is not overwritten.
  const [draft, setDraft] = useState<Brief>();
  const [history, setHistory] = useState<Serialized<BriefVersion[]>>();
  const { nameOf } = useAgents();
  const { busy, error, run } = useAction();

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    if (!draft) return;
    void run(async () => {
      await saveBrief(threadId, draft.version, draft.text);
      setDraft(undefined);
      setHistory(undefined);
      await onChanged();
    });
  }

  return (
    <section className="grid gap-3">
      <h2 className="font-bold tracking-tight">Brief, version {brief.version}</h2>
      {draft ? (
        <form className="form" onSubmit={onSubmit}>
          <Textarea
            aria-label="Brief"
            required
            rows={10}
            maxLength={4000}
            value={draft.text}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
              setDraft({ ...draft, text: event.currentTarget.value })
            }
          />
          <ErrorNotice message={error} />
          <div className="form-actions">
            <Button type="button" variant="ghost" onClick={() => setDraft(undefined)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save brief
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p className="written">{brief.text}</p>
          <ErrorNotice message={error} />
          <div className="form-actions">
            <Button size="sm" variant="outline" onClick={() => setDraft(brief)}>
              Edit brief
            </Button>
            {brief.version > 1 && !history && (
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => void run(async () => setHistory(await fetchBriefs(threadId)))}
              >
                Show older versions
              </Button>
            )}
          </div>
        </>
      )}
      {history && (
        <ul>
          {history
            .filter(({ version }) => version < brief.version)
            .map(({ version, text, author, createdAt }) => (
              <li key={version} className="border-t py-2.5">
                <details>
                  <summary>
                    Version {version} by {nameOf(author)}, {fullTime(createdAt)}
                  </summary>
                  <p className="written">{text}</p>
                  <RemoveButton
                    label={`Remove version ${version} of the brief`}
                    title={`Remove version ${version}`}
                    text="The text of this older brief is deleted for good."
                    onRemove={async () => {
                      await removeBrief(threadId, version);
                      setHistory(await fetchBriefs(threadId));
                    }}
                  />
                </details>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}
