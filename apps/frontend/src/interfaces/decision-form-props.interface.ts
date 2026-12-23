export interface DecisionFormProps {
  threadId: string;
  seq: number;
  agent: string;
  onDecided: () => Promise<void>;
}
