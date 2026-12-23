export interface NameChecksProps {
  legend: string;
  names: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}
