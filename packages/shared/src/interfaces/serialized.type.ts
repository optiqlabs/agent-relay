/** What a value looks like after it was sent as JSON: dates become text. */
export type Serialized<T> = T extends Date
  ? string
  : T extends object
    ? { [Key in keyof T]: Serialized<T[Key]> }
    : T;
