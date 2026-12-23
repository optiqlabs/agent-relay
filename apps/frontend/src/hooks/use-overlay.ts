import { usePresence } from 'motion/react';
import { useState } from 'react';

/**
 * Lets a dialog that is only rendered while it is open close with its animation. Inside
 * AnimatePresence it stays until it is gone, and then the focus returns to where it was.
 */
export function useOverlay() {
  const [isPresent, onGone] = usePresence();
  const [opener] = useState(() => document.activeElement);

  function onOpenAutoFocus(event: Event) {
    const field = (event.target as HTMLElement).querySelector<HTMLElement>('[data-autofocus]');
    if (!field) return;
    event.preventDefault();
    field.focus();
  }

  function onCloseAutoFocus(event: Event) {
    event.preventDefault();
    if (isPresent) return;
    if (opener instanceof HTMLElement) opener.focus();
    onGone();
  }

  return { isPresent, focus: { onOpenAutoFocus, onCloseAutoFocus } };
}
