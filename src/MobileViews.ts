import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { TouchEvent } from 'react';

const mobileQuery = '(max-width: 42rem), (max-width: 960px) and (pointer: coarse)';
export const views = [
  { id: 'plan-walk', label: 'Plan' },
  { id: 'route-map', label: 'Map' },
  { id: 'compare-routes', label: 'Routes' },
  { id: 'route-insights', label: 'Insights' },
] as const;
type View = typeof views[number]['id'];

function subscribeMobile(callback: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function subscribeView(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function readView(): View {
  const hash = window.location.hash.slice(1);
  return views.find(({ id }) => id === hash)?.id ?? 'route-map';
}

export function useViews() {
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(mobileQuery).matches);
  const view = useSyncExternalStore(subscribeView, readView);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const index = views.findIndex(({ id }) => id === view);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (window.location.hash) {
      document.getElementById(view)?.focus({ preventScroll: true });
    }
  }, [view]);

  function clearSwipe() {
    start.current = null;
  }

  function beginSwipe(event: TouchEvent<HTMLElement>) {
    clearSwipe();
    if (!mobile || event.touches.length !== 1 || !(event.target instanceof Element)) return;
    if (event.target.closest('.leaflet-container, nav, input, textarea, select, button, a, [contenteditable]')) return;
    const touch = event.touches[0];
    if (touch.clientX < 20 || touch.clientX > window.innerWidth - 20) return;
    start.current = { x: touch.clientX, y: touch.clientY, id: touch.identifier };
  }

  function endSwipe(event: TouchEvent<HTMLElement>) {
    const origin = start.current;
    clearSwipe();
    if (!origin || event.touches.length > 0) return;
    const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === origin.id);
    if (!touch) return;
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const target = views[index + (dx < 0 ? 1 : -1)];
    if (target) window.location.hash = target.id;
  }

  return {
    mobile,
    view,
    previous: views[index - 1],
    next: views[index + 1],
    swipe: { onTouchStart: beginSwipe, onTouchEnd: endSwipe, onTouchCancel: clearSwipe },
  };
}
