import { useLayoutEffect, useRef } from 'react';

/* ─── Morning splash ───────────────────────────────────────────── */

const SEEN_KEY = 'tillo_splash_seen';
export const SPLASH_MS = 1150;

// The splash plays once per browser session (phone and website layouts alike), so refreshes
// and in-app navigation are never held up by it. Decided once per page load: StrictMode runs
// state initializers twice in development.
let splashDecision: boolean | undefined;
let splashShownAt = 0;

export function shouldShowSplash() {
  if (splashDecision !== undefined) return splashDecision;
  splashDecision = false;
  if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return splashDecision;
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return splashDecision;
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage can be blocked (private mode); showing the splash is still fine.
  }
  splashDecision = true;
  splashShownAt = performance.now();
  return splashDecision;
}

/** Time left before the splash finishes, so other entrance motion can wait for it. */
export function splashRemainingMs() {
  return splashDecision ? Math.max(0, splashShownAt + SPLASH_MS - performance.now()) : 0;
}

/* ─── Floating bar construction ────────────────────────────────── */

/** How long the wireframe build-in runs, excluding the start delay. Matches floatingBars.css. */
const BUILD_MS = 1500;

// Each bar builds itself once per browser session. Decisions are cached per page load so
// StrictMode's repeated effects and quick remounts reuse the same timeline.
const claims = new Map<string, { start: number; end: number }>();

function claimBuild(key: string): { delay: number; left: number } | null {
  const now = performance.now();
  const known = claims.get(key);
  // A bar remounted mid-build (a page change) resumes at the same point: the delay can be negative.
  if (known) return now < known.end ? { delay: known.start - now, left: known.end - now } : null;
  if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return null;
  try {
    const storageKey = 'tillo_built_' + key;
    if (sessionStorage.getItem(storageKey)) return null;
    sessionStorage.setItem(storageKey, '1');
  } catch {
    // Storage blocked (private mode): building once per page load is still fine.
  }
  // Start while the splash fades, so the bar is drawn as the page appears.
  const delay = Math.max(0, splashRemainingMs() - 260);
  claims.set(key, { start: now + delay, end: now + delay + BUILD_MS });
  return { delay, left: delay + BUILD_MS };
}

/**
 * Plays the wireframe construction of a floating bar the first time it is shown in a session:
 * the cut-corner outline draws itself with construction guides, the glass fills, then the
 * controls rise in. Attach the returned ref to the bar (the element holding its CutFrame);
 * while building it carries data-building and --build-delay, which floatingBars.css animates.
 */
export function useConstruction<T extends HTMLElement>(key: string, enabled = true) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    // A bar hidden at this width (the phone header on desktop) does not use up its build.
    if (!enabled || !el || !el.getClientRects().length) return;
    const claim = claimBuild(key);
    if (!claim) return;
    const finish = () => {
      el.removeAttribute('data-building');
      el.style.removeProperty('--build-delay');
    };
    el.setAttribute('data-building', '');
    el.style.setProperty('--build-delay', `${Math.round(claim.delay)}ms`);
    const done = window.setTimeout(finish, claim.left);
    return () => {
      window.clearTimeout(done);
      finish();
    };
  }, [key, enabled]);
  return ref;
}
