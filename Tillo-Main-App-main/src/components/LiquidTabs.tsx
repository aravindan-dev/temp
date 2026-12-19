import { useId, useLayoutEffect, useRef } from 'react';

type Variant = 'dock' | 'desk';

interface Target { x: number; y: number; w: number; h: number }

/** Spring state of the liquid: a head that chases the tab, a tail and a droplet that lag behind. */
interface Body {
  x: number; vx: number;      // head centre
  w: number; vw: number;      // head width
  h: number; vh: number;      // head height (squash on arrival)
  y: number;                  // vertical centre (follows the target directly)
  tx: number; vtx: number;    // tail centre
  dx: number; vdx: number;    // droplet centre
}

// Stiffness / damping per unit mass. The head is slightly under-damped so it overshoots and
// settles; the tail and droplet are softer, so a moving blob stretches into a liquid neck and
// sheds a droplet that rejoins it.
const HEAD = { k: 430, c: 25 };
const WIDTH = { k: 520, c: 30 };
const HEIGHT = { k: 680, c: 17 };
const TAIL = { k: 175, c: 19 };
const DROP = { k: 88, c: 13 };

// Survives page remounts, so the liquid flows from the previous tab to the new one.
const bodies = new Map<Variant, Body>();

function spring(pos: number, vel: number, goal: number, { k, c }: { k: number; c: number }, dt: number) {
  const nextVel = vel + (-k * (pos - goal) - c * vel) * dt;
  return [pos + nextVel * dt, nextVel] as const;
}

interface LiquidTabsProps {
  /** Selector for the tab elements inside the parent element; the liquid is drawn in its coordinate space. */
  selector: string;
  /** Index of the active tab, or -1 for none. */
  activeIndex: number;
  variant: Variant;
}

/**
 * The active-tab indicator of the floating bars: a gooey blob that springs between tabs.
 * Shapes are merged by an SVG blur + alpha-threshold filter, so while the head races ahead
 * the lagging tail and droplet stay joined to it by a liquid neck, then pinch off and rejoin.
 */
export default function LiquidTabs({ selector, activeIndex, variant }: LiquidTabsProps) {
  const svg = useRef<SVGSVGElement>(null);
  const head = useRef<SVGRectElement>(null);
  const tail = useRef<SVGRectElement>(null);
  const drop = useRef<SVGCircleElement>(null);
  const mark = useRef<SVGRectElement>(null);
  const filterId = 'liquid-' + useId().replace(/[^a-zA-Z0-9]/g, '');

  useLayoutEffect(() => {
    // The parent's own ref is not attached yet when a child's layout effect runs, so use the DOM parent.
    const root = svg.current?.parentElement;
    if (!root || activeIndex < 0) {
      bodies.delete(variant);
      return;
    }

    const measure = (): Target | null => {
      const item = root.querySelectorAll<HTMLElement>(selector)[activeIndex];
      if (!item) return null;
      const base = root.getBoundingClientRect();
      const box = item.getBoundingClientRect();
      if (!box.width) return null;
      if (variant === 'dock') {
        // Full capsule enclosing both the icon and label inside the bottom tab bar.
        return {
          x: box.left - base.left + box.width / 2,
          y: box.top - base.top + box.height / 2,
          w: Math.max(82, box.width - 14),
          h: Math.max(46, box.height - 10),
        };
      }
      return { x: box.left - base.left + box.width / 2, y: box.top - base.top + box.height / 2, w: box.width, h: box.height };
    };

    let target = measure();

    let body = bodies.get(variant);
    if (target) {
      if (!body) {
        // First appearance: a drop that swells into the pill.
        body = { x: target.x, vx: 0, w: 0, vw: 0, h: target.h * .4, vh: 0, y: target.y, tx: target.x, vtx: 0, dx: target.x, vdx: 0 };
        bodies.set(variant, body);
      } else if (Math.abs(body.x - target.x) > 1) {
        body.vh -= 150; // a soft squash as it leaves
      }
    }

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = 0;

    const ensureBody = (t: Target): Body => {
      let existing = bodies.get(variant);
      if (!existing) {
        existing = { x: t.x, vx: 0, w: t.w, vw: 0, h: t.h, vh: 0, y: t.y, tx: t.x, vtx: 0, dx: t.x, vdx: 0 };
        bodies.set(variant, existing);
      }
      return existing;
    };

    const render = () => {
      const t = target;
      const b = bodies.get(variant);
      if (!t || !b) return;
      b.y = t.y;
      // Speed stretches the head along its path and thins it; volume is roughly kept.
      const stretch = Math.min(.55, Math.abs(b.vx) / 1500);
      const hw = Math.max(0, b.w * (1 + stretch));
      const hh = Math.max(0, b.h / (1 + stretch * .55));
      head.current?.setAttribute('x', String(b.x - hw / 2));
      head.current?.setAttribute('y', String(b.y - hh / 2));
      head.current?.setAttribute('width', String(hw));
      head.current?.setAttribute('height', String(hh));
      head.current?.setAttribute('rx', String(Math.min(hh, hw) / 2));
      const tw = b.w * .56;
      const th = t.h * .74;
      tail.current?.setAttribute('x', String(b.tx - tw / 2));
      tail.current?.setAttribute('y', String(b.y - th / 2));
      tail.current?.setAttribute('width', String(Math.max(0, tw)));
      tail.current?.setAttribute('height', String(th));
      tail.current?.setAttribute('rx', String(Math.min(th, tw) / 2));
      drop.current?.setAttribute('cx', String(b.dx));
      drop.current?.setAttribute('cy', String(b.y));
      drop.current?.setAttribute('r', String(Math.max(0, Math.min(t.h * .24, b.w * .3))));
      // Website tabs: the accent underline rides on the blob and stretches with it.
      if (mark.current) {
        const mw = Math.max(0, hw - 32);
        mark.current.setAttribute('x', String(b.x - mw / 2));
        mark.current.setAttribute('y', String(b.y + hh / 2 - 4.5));
        mark.current.setAttribute('width', String(mw));
      }
    };

    const settle = () => {
      if (!target) return;
      const b = ensureBody(target);
      Object.assign(b, { x: target.x, vx: 0, w: target.w, vw: 0, h: target.h, vh: 0, tx: target.x, vtx: 0, dx: target.x, vdx: 0 });
      render();
    };

    const tick = (now: number) => {
      const t = target;
      const b = bodies.get(variant);
      if (!t || !b) {
        frame = 0;
        return;
      }
      const elapsed = Math.min(.034, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      // Fixed sub-steps keep the springs stable on slow frames.
      const steps = 4;
      const dt = elapsed / steps;
      for (let i = 0; i < steps; i++) {
        [b.x, b.vx] = spring(b.x, b.vx, t.x, HEAD, dt);
        [b.w, b.vw] = spring(b.w, b.vw, t.w, WIDTH, dt);
        [b.h, b.vh] = spring(b.h, b.vh, t.h, HEIGHT, dt);
        [b.tx, b.vtx] = spring(b.tx, b.vtx, b.x, TAIL, dt);
        [b.dx, b.vdx] = spring(b.dx, b.vdx, b.tx, DROP, dt);
      }
      render();
      const moving = Math.abs(b.vx) + Math.abs(b.vw) + Math.abs(b.vh) + Math.abs(b.vtx) + Math.abs(b.vdx) > 1.2
        || Math.abs(b.x - t.x) + Math.abs(b.w - t.w) + Math.abs(b.h - t.h) + Math.abs(b.dx - t.x) > .6;
      if (moving) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        settle();
      }
    };

    if (target) {
      if (reduced) settle();
      else frame = requestAnimationFrame(tick);
    }

    // Fonts loading or a viewport resize move the tabs: always attach ResizeObserver even if initially hidden.
    const observer = new ResizeObserver(() => {
      const next = measure();
      if (!next) return;
      target = next;
      ensureBody(next);
      if (reduced || !frame) settle();
    });
    observer.observe(root);

    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      observer.disconnect();
    };
  }, [selector, activeIndex, variant]);

  return (
    <svg ref={svg} className={`liquid-tabs liquid-${variant}`} aria-hidden="true">
      <defs>
        <filter id={filterId} x="-40%" y="-80%" width="180%" height="260%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation={variant === 'dock' ? 5 : 4.5} result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 21 -8.5" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
      <g className="liquid-body" filter={`url(#${filterId})`}>
        <circle ref={drop} />
        <rect ref={tail} />
        <rect ref={head} />
      </g>
      {variant === 'desk' && <rect ref={mark} className="liquid-mark" height="2.5" rx="1.25" />}
    </svg>
  );
}
