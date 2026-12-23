export interface TableColumn {
  label: string;
  /** The field that this column sorts by. Left out where sorting makes no sense. */
  sortBy?: string;
  /** The column of the buttons, at the right end. */
  hasButtons?: true;
}
