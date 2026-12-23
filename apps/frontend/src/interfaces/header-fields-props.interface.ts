import type { HeaderDraft } from './header-draft.interface';

export interface HeaderFieldsProps {
  headers: HeaderDraft[];
  onChange: (headers: HeaderDraft[]) => void;
}
