import type { Transition } from 'motion/react';

/** How things move: `snap` for a press, `panel` for something that changes its place. */
export const SPRING: Record<'snap' | 'panel', Transition> = {
  snap: { type: 'spring', stiffness: 520, damping: 34, mass: 0.7 },
  panel: { type: 'spring', stiffness: 320, damping: 32 },
};
