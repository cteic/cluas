import { useEffect, useRef } from 'react';

/**
 * Moves keyboard and screen reader focus to an element when it first renders,
 * so moving between steps announces the new step.
 * Pass active=false on first page load, so focus starts at the top of the page.
 * The element needs tabIndex={-1} to accept focus without joining the tab order.
 */
export function useFocusOnMount<T extends HTMLElement>(active: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (active) {
      ref.current?.focus();
    }
    // Only on mount: each step mounts afresh when the teacher moves to it.
  }, []);
  return ref;
}
