import type { AgentDraft } from './agent-draft.interface';

export interface AgentFieldsProps {
  draft: AgentDraft;
  onChange: (draft: AgentDraft) => void;
}
