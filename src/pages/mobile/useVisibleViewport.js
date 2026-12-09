import { useEffect, useState } from 'react';

/**
 * Tracks the visible area above the virtual phone keyboard via visualViewport.
 * Returns inline positioning styles for `.kglass`, or null when unavailable.
 */
export function useVisibleViewport() {
  const [box, setBox] = useState(null);

  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return undefined;

    const update = () => {
      setBox({
        top: `${Math.max(0, vv.offsetTop)}px`,
        height: `${vv.height}px`,
        bottom: 'auto',
      });
    };

    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  return box;
}

/**
 * Scrolls an active field into view after layout or software keyboard resize.
 */
export function scrollFieldIntoView(el) {
  if (!el || typeof el.scrollIntoView !== 'function') return undefined;
  let innerTimer = null;
  const raf = window.requestAnimationFrame(() => {
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    innerTimer = window.setTimeout(() => {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 260);
  });
  return () => {
    window.cancelAnimationFrame(raf);
    if (innerTimer) window.clearTimeout(innerTimer);
  };
}
