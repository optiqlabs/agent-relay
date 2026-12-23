export interface NameChecksProps {
  legend: string;
  /** Agent IDs. */
  agentIds: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}
