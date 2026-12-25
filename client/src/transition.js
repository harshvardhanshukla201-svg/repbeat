import { flushSync } from 'react-dom';

/**
 * Runs a state change and lets the browser animate from the old screen to the
 * new one. Parts that share a view-transition-name glide between the two.
 * Resolves once the page shows the new state.
 */
export function withTransition(update) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    update();
    return Promise.resolve();
  }
  // flushSync makes React update the page now, so the browser can compare.
  const transition = document.startViewTransition(() => flushSync(update));
  transition.ready.catch(() => {}); // a newer change can cut this one short
  return transition.updateCallbackDone;
}
