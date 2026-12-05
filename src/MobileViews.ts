import { useEffect, useSyncExternalStore } from 'react';

const mobileQuery = '(max-width: 42rem), (max-width: 960px) and (pointer: coarse)';
const phoneViews = ['route-map', 'compare-routes', 'route-insights'] as const;
type PhoneView = typeof phoneViews[number];

function subscribeMobile(callback: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function subscribeView(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function readView(): PhoneView {
  const hash = window.location.hash.slice(1);
  return phoneViews.find((view) => view === hash) ?? 'route-map';
}

export function useMobileViews() {
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(mobileQuery).matches);
  const view = useSyncExternalStore(subscribeView, readView);
  useEffect(() => {
    if (!mobile) return;
    window.scrollTo(0, 0);
    document.getElementById(view)?.focus({ preventScroll: true });
  }, [mobile, view]);
  return { mobile, view };
}
