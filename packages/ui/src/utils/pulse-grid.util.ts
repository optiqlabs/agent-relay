/** How many squares fit, and the distance between them. */
export function gridSpec(width: number, height: number, pitch: number) {
  return { cols: Math.ceil(width / pitch), rows: Math.ceil(height / pitch) };
}

/** Reads the colour and the strongest opacity from the design tokens. */
export function readGridTokens(element: Element) {
  const styles = getComputedStyle(element);
  return {
    ink: styles.getPropertyValue('--grid-ink').trim(),
    peak: Number.parseFloat(styles.getPropertyValue('--grid-opacity')) || 0,
  };
}
