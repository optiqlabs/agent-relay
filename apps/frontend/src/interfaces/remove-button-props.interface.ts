export interface RemoveButtonProps {
  /** For screen readers, such as "Remove notes.md". */
  label: string;
  title: string;
  /** What is lost. */
  text: string;
  onRemove: () => Promise<void>;
}
