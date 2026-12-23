export interface ConfirmDialogProps {
  title: string;
  text: string;
  /** What the button does, such as "Revoke claude". */
  action: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}
