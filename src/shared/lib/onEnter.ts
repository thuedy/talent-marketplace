import type { KeyboardEvent } from 'react';

/** Runs `action` instead of submitting the form when Enter is pressed in a field. */
export function onEnter(action: () => void) {
  return (e: KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    action();
  };
}
