import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * The width of the element the returned ref is attached to, kept up to date as
 * it resizes (charts need a pixel width). 0 until measured. `active` re-attaches
 * once the element is on screen, e.g. after loading.
 */
export function useElementWidth<T extends HTMLElement>(active = true): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const observer = new ResizeObserver((entries) => setWidth(Math.floor(entries[0].contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [active]);

  return [ref, width];
}
