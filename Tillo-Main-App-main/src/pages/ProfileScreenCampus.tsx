/* Animated, shaded sketch of the RIT campus pavilion for the profile card.
   - Entrance (every time the profile page opens): treeline + plaza rise, the white
     Y-columns grow out of the ground, the slanted steel roof drops onto them, the
     "BELIEVE IN POSSIBILITIES" banner unrolls and the rit logo spins in.
   - Tap / click on the card: ripple from the tap point, sparks off the roof, light sweep,
     roof bounce, lamps flash, banner flash, logo spin, trees shake, flock flies by.
   - Idle loop: drifting clouds, flapping birds, swaying trees, spinning logo dots,
     glowing lamps, breathing sun (moon + stars in dark mode).
   Rendering: gradients for light/shade, small tiled patterns for concrete grain, leaves,
   grass and paving, and blurred cast shadows. Palette follows the app theme through the
   --campus-* variables (light + dark, see ProfileScreenCampus.css). */
import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import './ProfileScreenCampus.css';

const v = (o: Record<string, string | number>) => o as CSSProperties;

type Pt = [number, number];
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const r1 = (n: number) => Math.round(n * 10) / 10;
const pt = (p: Pt) => `${r1(p[0])} ${r1(p[1])}`;

/* ---------- roof geometry (seen from below, rising to the right like the real pavilion) ---------- */
const TOP_L: Pt = [100, 96];
const TOP_R: Pt = [306, 20];
const FRONT_L: Pt = [101, 103];
const FRONT_R: Pt = [308, 27];
const BACK_L: Pt = [136, 112];
const BACK_R: Pt = [292, 64];
/** point on the underside: s = 0..1 left→right, t = 0..1 front→back */
const soffit = (s: number, t: number) => lerp(lerp(FRONT_L, FRONT_R, s), lerp(BACK_L, BACK_R, s), t);

const COL_S = [0.18, 0.36, 0.74, 0.9];
const RAFTERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `M${pt(soffit(i / 12, 0))}L${pt(soffit(i / 12, 1))}`).join('');
const MAIN_BEAMS = COL_S.map((s) => `M${pt(soffit(s, 0))}L${pt(soffit(s, 1))}`).join('');
const PURLINS = [0.22, 0.45, 0.72].map((t) => `M${pt(soffit(0, t))}L${pt(soffit(1, t))}`).join('');
const COLUMNS = COL_S.map((s) => {
  const top = soffit(s, 0.6);
  const jy = r1(top[1] + 11);
  const x = r1(top[0]);
  return { x, d: `M${x} 158V${jy}L${pt(soffit(s - 0.05, 0.6))}M${x} ${jy}L${pt(soffit(s + 0.05, 0.6))}` };
});
const LAMPS = [0.3, 0.5, 0.7].map((s) => soffit(s, 0.3));
const ROOF_UNDER = `M${pt(FRONT_L)}L${pt(FRONT_R)}L${pt(BACK_R)}L${pt(BACK_L)}Z`;
const ROOF_EDGE = `M${pt(TOP_L)}L${pt(TOP_R)}L${pt(FRONT_R)}L${pt(FRONT_L)}Z`;
const RIB_LINE = `M${pt(lerp(TOP_L, FRONT_L, .5))}L${pt(lerp(TOP_R, FRONT_R, .5))}`;

/* ---------- paving joints converging on a vanishing point behind the pavilion ---------- */
const VP: Pt = [220, 140];
const PAVE_JOINTS = [-60, 0, 60, 120, 180, 240, 300, 360, 420, 480]
  .map((x) => `M${pt(lerp(VP, [x, 181], (158 - 140) / 41))}L${x} 181`).join('')
  + 'M-5 161H365M-5 164.6H365M-5 169.4H365M-5 175.6H365';

/* ---------- trees ---------- */
type Circle = [number, number, number];
const LEFT_TREE: Circle[] = [[2, 92, 18], [20, 70, 24], [48, 56, 26], [78, 70, 22], [34, 94, 20], [64, 94, 20], [98, 88, 15], [86, 50, 12], [-6, 66, 14]];
const RIGHT_TREE: Circle[] = [[300, 70, 14], [314, 46, 22], [341, 34, 26], [368, 50, 22], [322, 74, 20], [352, 76, 22], [326, 18, 12], [298, 50, 10]];
const LEFT_TRUNK = 'M33 163C36 140 38 122 39 102L44 102C44 124 45 142 49 163ZM40 118Q30 108 21 104L22 101.5Q33 105 42 113ZM43 110Q52 98 65 92L66 94.5Q55 100 45 115Z';
const RIGHT_TRUNK = 'M327 163C331 140 331 115 330 92L336 92C336 116 337 140 341 163ZM333 112Q343 100 353 97L353.5 99.5Q344 104 335 117ZM332 108Q320 98 307 95L307 97.5Q320 101 331.5 113Z';

function Tree({ circles, trunk, delay, url }: { circles: Circle[]; trunk: string; delay: number; url: (n: string) => string }) {
  return (
    <g className="cs-tree-in" style={v({ '--d': `${delay}s` })}>
      <path d={trunk} fill={url('bark')} strokeWidth=".8" />
      <g className="cs-canopy" style={v({ '--d': `${-delay * 6}s` })} stroke="none">
        {circles.map(([x, y, r]) => <circle key={`d${x}`} cx={x} cy={y} r={r} fill="var(--campus-leaf-dk)" />)}
        {circles.map(([x, y, r]) => <circle key={`m${x}`} cx={x - r * 0.16} cy={y - r * 0.2} r={r * 0.8} fill="var(--campus-leaf)" />)}
        {circles.map(([x, y, r]) => <circle key={`h${x}`} cx={x - r * 0.34} cy={y - r * 0.4} r={r * 0.46} fill="var(--campus-leaf-hi)" opacity=".85" />)}
        {circles.map(([x, y, r]) => <circle key={`t${x}`} cx={x} cy={y} r={r} fill={url('leafTex')} />)}
        {circles.map(([x, y, r]) => <circle key={`s${x}`} cx={x + r * 0.3} cy={y + r * 0.42} r={r * 0.5} fill="var(--campus-shadow)" opacity=".16" />)}
      </g>
    </g>
  );
}

/* Four-point sparkle shape reused for stars + burst confetti. */
const STAR = 'M0-5Q0 0 4 0Q0 0 0 5Q0 0-4 0Q0 0 0-5Z';

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const a = (-Math.PI * 0.95) + (i / 13) * Math.PI * 0.9 + (i % 2 ? 0.08 : -0.08); // fan above the roof
  const r = 40 + (i % 3) * 15;
  return { dx: Math.cos(a) * r * 1.5, dy: Math.sin(a) * r * 0.8, s: 1.15 + (i % 3) * 0.4, d: (i % 5) * 0.035, red: i % 4 === 3 };
});

type Ripple = { id: number; x: number; y: number };

export default function CampusScene() {
  const svgRef = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `cs${uid}-${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const timers = useRef<number[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const card = (svg.closest('.profile-card') as HTMLElement | null) ?? svg.parentElement;
    if (!card) return;

    const fire = (clientX?: number, clientY?: number) => {
      svg.classList.remove('is-burst');
      void svg.getBoundingClientRect(); // restart the CSS animations
      svg.classList.add('is-burst');
      timers.current.push(window.setTimeout(() => svg.classList.remove('is-burst'), 2400));
      if (clientX !== undefined && clientY !== undefined) {
        const r = svg.getBoundingClientRect();
        if (r.width > 0) {
          const rid = nextId.current++;
          const x = ((clientX - r.left) / r.width) * 360;
          const y = ((clientY - r.top) / r.width) * 360; // keep square units, may be above the svg
          setRipples((list) => [...list.slice(-3), { id: rid, x, y }]);
          timers.current.push(window.setTimeout(() => setRipples((list) => list.filter((q) => q.id !== rid)), 1100));
        }
      }
    };

    const onClick = (e: Event) => {
      const ev = e as MouseEvent;
      if ((ev.target as HTMLElement).closest('button, a, input')) return; // Edit button etc.
      fire(ev.clientX, ev.clientY);
    };
    card.addEventListener('click', onClick);

    // Welcome burst once the build-up has finished.
    timers.current.push(window.setTimeout(() => fire(), 1800));

    const pending = timers.current;
    return () => {
      card.removeEventListener('click', onClick);
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <svg ref={svgRef} className="campus-scene" viewBox="0 0 360 180" aria-hidden="true" focusable="false" fill="none"
      stroke="var(--campus-ink)" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id={id('sweep')} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id('haze')}>
          <stop offset="0" stopColor="var(--campus-gold)" stopOpacity=".45" />
          <stop offset="1" stopColor="var(--campus-gold)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('sun')} cx=".38" cy=".36" r=".7">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".55" stopColor="var(--campus-gold)" />
          <stop offset="1" stopColor="#f6a23a" />
        </radialGradient>
        {/* steel fascia: light along the top edge, darker at the bottom lip */}
        <linearGradient id={id('fascia')} gradientUnits="userSpaceOnUse" x1="203" y1="58" x2="205.4" y2="64.6">
          <stop offset="0" stopColor="var(--campus-steel-hi)" />
          <stop offset=".55" stopColor="var(--campus-steel)" />
          <stop offset="1" stopColor="var(--campus-steel-dk)" />
        </linearGradient>
        {/* underside: lit at the front edge, deep shade towards the back */}
        <linearGradient id={id('soffit')} gradientUnits="userSpaceOnUse" x1="204" y1="64" x2="216" y2="92">
          <stop offset="0" stopColor="var(--campus-soffit-lt)" />
          <stop offset="1" stopColor="var(--campus-soffit)" />
        </linearGradient>
        <linearGradient id={id('concrete')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--campus-concrete-lt)" />
          <stop offset="1" stopColor="var(--campus-concrete)" />
        </linearGradient>
        <linearGradient id={id('concreteSide')} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--campus-concrete)" />
          <stop offset="1" stopColor="var(--campus-steel-dk)" />
        </linearGradient>
        <linearGradient id={id('wallShade')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--campus-shadow)" stopOpacity=".5" />
          <stop offset=".6" stopColor="var(--campus-shadow)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('door')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--campus-shadow)" stopOpacity=".95" />
          <stop offset="1" stopColor="var(--campus-soffit)" />
        </linearGradient>
        <linearGradient id={id('red')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--campus-red-hi)" />
          <stop offset="1" stopColor="var(--campus-red)" />
        </linearGradient>
        <linearGradient id={id('bark')} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--campus-bark)" />
          <stop offset="1" stopColor="var(--campus-bark-dk)" />
        </linearGradient>
        <linearGradient id={id('grass')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--campus-grass)" />
          <stop offset="1" stopColor="var(--campus-grass-dk)" />
        </linearGradient>
        <linearGradient id={id('pave')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--campus-pave)" />
          <stop offset="1" stopColor="var(--campus-pave-lt)" />
        </linearGradient>
        <linearGradient id={id('far')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--campus-leaf)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--campus-hill)" stopOpacity=".9" />
        </linearGradient>
        {/* tiny tiled textures */}
        <pattern id={id('grain')} width="7" height="6" patternUnits="userSpaceOnUse">
          <g fill="var(--campus-shadow)" opacity=".2">
            <circle cx="1" cy="1.2" r=".16" /><circle cx="4.3" cy="2.1" r=".12" /><circle cx="2.4" cy="4.6" r=".14" /><circle cx="6.1" cy="5.2" r=".1" />
          </g>
          <g fill="#fff" opacity=".22">
            <circle cx="3.1" cy=".5" r=".14" /><circle cx="5.6" cy="3.6" r=".12" /><circle cx=".5" cy="3.4" r=".1" />
          </g>
        </pattern>
        <pattern id={id('leafTex')} width="11" height="9" patternUnits="userSpaceOnUse">
          <g fill="var(--campus-leaf-dk)" opacity=".32">
            <ellipse cx="1.6" cy="2" rx=".9" ry=".5" transform="rotate(-30 1.6 2)" />
            <ellipse cx="6.2" cy="1.1" rx=".8" ry=".45" transform="rotate(25 6.2 1.1)" />
            <ellipse cx="9.4" cy="4.6" rx=".9" ry=".5" transform="rotate(-50 9.4 4.6)" />
            <ellipse cx="4" cy="6.4" rx=".85" ry=".45" transform="rotate(40 4 6.4)" />
            <ellipse cx="7.6" cy="8" rx=".7" ry=".4" transform="rotate(-15 7.6 8)" />
          </g>
          <g fill="var(--campus-leaf-hi)" opacity=".35">
            <ellipse cx="3.6" cy="3.2" rx=".75" ry=".4" transform="rotate(20 3.6 3.2)" />
            <ellipse cx="8.4" cy="2.4" rx=".6" ry=".35" transform="rotate(-35 8.4 2.4)" />
            <ellipse cx="1.4" cy="7.4" rx=".7" ry=".38" transform="rotate(10 1.4 7.4)" />
          </g>
        </pattern>
        <pattern id={id('grassTex')} width="4" height="3.5" patternUnits="userSpaceOnUse">
          <path d="M.6 3.5l.4-2M2.4 3.5l-.3-1.6M3.4 3.5l.3-2.2" stroke="var(--campus-grass-dk)" strokeWidth=".45" />
          <path d="M1.6 3.3l.2-1.3" stroke="var(--campus-leaf-hi)" strokeWidth=".4" opacity=".8" />
        </pattern>
        <filter id={id('soft')} x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
      </defs>

      {/* ---------- sky ---------- */}
      <g className="campus-day">
        <g className="cs-sun-wrap">
          <circle cx="150" cy="46" r="58" fill={url('haze')} stroke="none" />
          <g className="campus-sun">
            <circle className="cs-sun-pulse" cx="150" cy="46" r="20" stroke="var(--campus-gold)" strokeWidth="2" />
            <circle className="cs-sun-core" cx="150" cy="46" r="20" fill={url('sun')} stroke="none" />
            <circle className="cs-ring" cx="150" cy="46" r="24" stroke="var(--campus-gold)" strokeWidth="1" opacity=".8" />
            <circle className="cs-ring-dots" cx="150" cy="46" r="29" stroke="var(--campus-gold)" strokeDasharray="1 5" />
          </g>
        </g>
        <g className="campus-clouds">
          <g className="cs-cloud-a">
            <g fill="#fff" stroke="none" opacity=".75">
              <ellipse cx="116" cy="17" rx="22" ry="5" />
              <circle cx="108" cy="13" r="6" /><circle cx="118" cy="9" r="8" /><circle cx="128" cy="13" r="6" />
            </g>
            <path d="M94 20h46m-22 4h14" stroke="var(--campus-steel-dk)" strokeWidth=".8" opacity=".6" />
          </g>
          <g className="cs-cloud-b">
            <g fill="#fff" stroke="none" opacity=".7">
              <ellipse cx="232" cy="13" rx="17" ry="4" />
              <circle cx="226" cy="10" r="4.5" /><circle cx="234" cy="7" r="6" /><circle cx="241" cy="10" r="4.2" />
              <ellipse cx="215" cy="37" rx="14" ry="2.6" />
            </g>
            <path d="M216 16h32M202 40h26" stroke="var(--campus-steel-dk)" strokeWidth=".8" opacity=".6" />
          </g>
        </g>
        <g className="campus-birds" strokeWidth="1">
          <path className="cs-bird" style={v({ '--i': 0 })} d="M232 34q5-1 8 4q2-5 8-6" />
          <path className="cs-bird" style={v({ '--i': 1 })} d="M220 42q4 0 6 3q2-4 6-4" />
          <path className="cs-bird" style={v({ '--i': 2 })} d="M248 46q4 0 6 3q2-4 6-4" />
          <path className="cs-bird" style={v({ '--i': 3 })} d="M188 24q4-1 6 3q2-4 5-4" />
        </g>
      </g>
      <g className="campus-night" fill="var(--campus-gold)" stroke="none">
        <circle cx="150" cy="44" r="40" fill={url('haze')} opacity=".6" />
        <path className="campus-sun cs-moon" d="M154 26a20 20 0 1 0 15 29a20 20 0 0 1-15-29Z" />
        {[[120, 22], [186, 40], [204, 16], [232, 30], [258, 12], [112, 60], [176, 70], [270, 44]].map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${i % 2 ? .55 : 1})`}>
            <path className="campus-star" style={v({ '--i': i })} d={STAR} />
          </g>
        ))}
      </g>

      {/* flock that crosses the whole sky on a tap */}
      <g className="cs-flock" strokeWidth="1.2">
        <path className="cs-bird" style={v({ '--i': 0 })} d="M-30 34q5-1 8 4q2-5 8-6" />
        <path className="cs-bird" style={v({ '--i': 2 })} d="M-46 44q4 0 6 3q2-4 6-4" />
        <path className="cs-bird" style={v({ '--i': 1 })} d="M-18 48q4 0 6 3q2-4 6-4" />
        <path className="cs-bird" style={v({ '--i': 3 })} d="M-60 30q4-1 6 3q2-4 5-4" />
      </g>

      {/* ---------- distant treeline (two depths) ---------- */}
      <g className="cs-hill-in" stroke="none">
        <path d="M60 140Q70 122 84 130Q92 114 108 124Q118 112 132 122Q146 108 160 122Q176 112 190 124Q206 110 222 124Q238 114 252 124Q266 108 282 124Q296 114 316 132V160H60Z" fill={url('far')} />
        <path d="M70 146Q78 132 90 138Q98 126 110 134Q120 124 132 132Q144 122 156 132Q170 124 182 134Q196 126 208 136Q222 128 236 136Q250 126 262 134Q276 124 290 136Q300 130 312 140V160H70Z" fill="var(--campus-hill)" />
        <path d="M70 146Q78 132 90 138Q98 126 110 134Q120 124 132 132Q144 122 156 132Q170 124 182 134Q196 126 208 136Q222 128 236 136Q250 126 262 134Q276 124 290 136Q300 130 312 140V160H70Z" fill={url('leafTex')} opacity=".6" />
      </g>

      {/* ---------- paved plaza ---------- */}
      <g className="cs-ground-in">
        <path d="M-5 158H365V181H-5Z" fill={url('pave')} stroke="none" />
        <path d="M194 158h46l62 23H178Z" fill="var(--campus-path)" stroke="none" />
        <path d={PAVE_JOINTS} stroke="var(--campus-steel-dk)" strokeWidth=".45" opacity=".35" />
        <path d="M-5 158H365V181H-5Z" fill={url('grain')} stroke="none" />
        <path d="M194 158l-16 23M240 158l62 23" stroke="var(--campus-steel-dk)" strokeWidth=".7" opacity=".55" />
      </g>

      {/* ---------- soft cast shadows on the plaza (light comes from the upper left) ---------- */}
      <g className="cs-ground-in" fill="var(--campus-shadow)" stroke="none" filter={url('soft')}>
        <path d="M128 158.5H322L346 168.5L162 171Z" opacity=".3" />
        <path d="M144 159.5H160L186 166H150Z" opacity=".3" />
        <path d="M326 158.5H340L356 164.5H334Z" opacity=".32" />
        <ellipse cx="56" cy="163" rx="40" ry="3.6" opacity=".26" />
        <ellipse cx="338" cy="162.5" rx="32" ry="3.2" opacity=".26" />
      </g>

      {/* ---------- back wall with the banner ---------- */}
      <g className="cs-wall-in">
        <path d="M146 158V118h118v40Z" fill={url('concrete')} />
        <path d="M146 158V118h118v40Z" fill={url('grain')} stroke="none" />
        <path d="M146 131h118M146 144.5h118M178 118v40M232 118v40" stroke="var(--campus-steel-dk)" strokeWidth=".4" opacity=".45" />
        <path d="M146 158V118h118v40Z" fill={url('wallShade')} stroke="none" />
        <path d="M154 158v-22h11v22ZM250 158v-25h10v25Z" fill={url('door')} />
        <path className="cs-door-glow" d="M154 158v-22h11v22ZM250 158v-25h10v25Z" fill="var(--campus-gold)" stroke="none" />
        <path d="M204 158v-20h32v20Z" fill="var(--campus-red-dk)" />
        <path d="M208 158v-17h24v17Z" fill={url('door')} stroke="none" opacity=".85" />
        <g className="cs-banner">
          <rect x="194.6" y="118.8" width="54" height="19" rx="1" fill="var(--campus-shadow)" opacity=".3" stroke="none" filter={url('soft')} />
          <rect className="cs-banner-face" x="193" y="117" width="54" height="19" rx="1" fill={url('red')} />
          <path d="M194 118.2h52" stroke="#fff" strokeWidth=".6" opacity=".45" />
          <g fill="#fff" stroke="none" fontFamily="inherit" fontWeight="800" fontSize="5" textAnchor="middle" letterSpacing=".2">
            <text x="220" y="125.3">BELIEVE IN</text>
            <text x="220" y="132.4">POSSIBILITIES</text>
          </g>
        </g>
        <path d="M146 158h118" stroke="var(--campus-shadow)" strokeWidth="1.6" opacity=".25" />
      </g>

      {/* ---------- white Y-columns (outlined, lit on the left, shaded on the right) ---------- */}
      <g className="cs-columns">
        {COLUMNS.map(({ x, d }, i) => (
          <g key={d} className="cs-col" style={v({ '--i': i })}>
            <ellipse cx={x + 3} cy="158.6" rx="5" ry="1" fill="var(--campus-shadow)" opacity=".25" stroke="none" />
            <path d={d} strokeWidth="3.4" />
            <path d={d} stroke="var(--campus-concrete-lt)" strokeWidth="1.9" />
            <path d={d} transform="translate(.55 0)" stroke="var(--campus-steel)" strokeWidth=".7" />
            <path d={`M${x - 2.4} 158h4.8v-2.2h-4.8Z`} fill="var(--campus-concrete)" strokeWidth=".6" />
          </g>
        ))}
      </g>

      {/* ---------- slanted steel roof ---------- */}
      <g className="cs-roof-in">
        <g className="cs-roof-pop">
          <path d={ROOF_UNDER} fill={url('soffit')} />
          <path d={RAFTERS} stroke="var(--campus-steel)" strokeWidth=".45" opacity=".45" />
          <path d={PURLINS} stroke="var(--campus-steel)" strokeWidth=".8" opacity=".75" />
          <path d={MAIN_BEAMS} stroke="var(--campus-steel-hi)" strokeWidth="1.5" opacity=".8" />
          <path d={MAIN_BEAMS} transform="translate(.7 .6)" stroke="var(--campus-shadow)" strokeWidth=".7" opacity=".45" />
          <path d={ROOF_UNDER} />
          <path d={ROOF_EDGE} fill={url('fascia')} />
          <path d={RIB_LINE} stroke="var(--campus-steel-dk)" strokeWidth="5.6" strokeDasharray="1.1 2" strokeLinecap="butt" />
          <path d={RIB_LINE} stroke="#fff" strokeWidth="5.6" strokeDasharray=".45 2.65" strokeDashoffset="-1.4" strokeLinecap="butt" opacity=".45" />
          <path d={ROOF_EDGE} />
          <path d={`M${pt(TOP_L)}L${pt(TOP_R)}`} stroke="#fff" strokeWidth=".7" opacity=".7" />
          {LAMPS.map((p, i) => (
            <g key={p[0]}>
              <path d={`M${pt(p)}v4`} strokeWidth=".6" />
              <circle cx={r1(p[0])} cy={r1(p[1] + 5.2)} r="4" fill={url('haze')} stroke="none" />
              <circle className="cs-lamp" style={v({ '--i': i })} cx={r1(p[0])} cy={r1(p[1] + 5.2)} r="1.5" fill="var(--campus-gold)" stroke="none" />
            </g>
          ))}
        </g>
      </g>

      {/* ---------- white block with the orange ramp ---------- */}
      <g className="cs-block-in" style={v({ '--d': '.3s' })}>
        <path d="M62 160V137h82v23Z" fill={url('concrete')} />
        <path d="M62 160V137h82v23Z" fill={url('grain')} stroke="none" />
        <path d="M144 160V137l4-1.6V159Z" fill={url('concreteSide')} strokeWidth=".8" />
        <path d="M63 138.4h80" stroke="var(--campus-shadow)" strokeWidth="1.6" opacity=".18" />
        <path d="M66 130H142L180 144L176 145.6L140 133H64Z" fill={url('red')} strokeWidth=".9" />
        <path d="M64 133H140L176 145.6V150L140 137.4H64Z" fill="var(--campus-red-dk)" strokeWidth=".9" />
        <path d="M67 130.8H141.5L178 144" stroke="#fff" strokeWidth=".55" opacity=".5" />
      </g>

      {/* ---------- concrete wall with the rit logo ---------- */}
      <g className="cs-block-in" style={v({ '--d': '.4s' })}>
        <path d="M256 158V117l6-3v44Z" fill={url('concreteSide')} />
        <path d="M262 158V114h64v44Z" fill={url('concrete')} />
        <path d="M262 158V114h64v44Z" fill={url('grain')} stroke="none" />
        <path d="M283.3 114v44M304.6 114v44M262 136h64" stroke="var(--campus-steel-dk)" strokeWidth=".4" opacity=".4" />
        <g fill="var(--campus-steel-dk)" stroke="none" opacity=".45">
          {[268, 277, 289, 298, 310, 319].flatMap((x) => [120, 130, 142, 152].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r=".45" />))}
        </g>
        <path d="M261 114.2h66" stroke="#fff" strokeWidth=".8" opacity=".7" />
        <path d="M254 158h80v4h-80Z" fill={url('concrete')} />
        <path d="M256 158h76" stroke="var(--campus-shadow)" strokeWidth="1.4" opacity=".2" />
        <g className="cs-logo"><g className="cs-logo-pop">
          <circle cx="279" cy="126" r="5.4" fill="var(--campus-blue)" stroke="none" />
          <circle cx="277.6" cy="124.4" r="2.6" fill="#fff" opacity=".18" stroke="none" />
          <g className="cs-logo-dots" fill="#fff" stroke="none">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <circle key={a} cx={r1(279 + Math.cos((a * Math.PI) / 180) * 3)} cy={r1(126 + Math.sin((a * Math.PI) / 180) * 3)} r=".75" />
            ))}
          </g>
          <text x="287" y="129.2" fill="var(--campus-logo-ink)" stroke="none" fontFamily="inherit" fontWeight="800" fontSize="9">rit</text>
        </g></g>
      </g>

      {/* ---------- trees ---------- */}
      <Tree circles={LEFT_TREE} trunk={LEFT_TRUNK} delay={0.15} url={url} />
      <Tree circles={RIGHT_TREE} trunk={RIGHT_TRUNK} delay={0.3} url={url} />

      {/* ---------- foreground grass + concrete bench ---------- */}
      <g className="cs-ground-in">
        <path d="M-5 167h172l-15 14H-5ZM300 165h65v16h-48Z" fill={url('grass')} stroke="none" />
        <path d="M-5 167h172l-15 14H-5ZM300 165h65v16h-48Z" fill={url('grassTex')} stroke="none" />
        <path d="M-5 167h172M300 165h65" stroke="var(--campus-grass-dk)" strokeWidth=".7" opacity=".6" />
        <path d="M-3 173h112l3 3H-3Z" fill="var(--campus-shadow)" opacity=".2" stroke="none" filter={url('soft')} />
        <path d="M-5 171h112v10H-5Z" fill={url('concrete')} />
        <path d="M-5 171h112v10H-5Z" fill={url('grain')} stroke="none" />
        <path d="M-4 171.8h110" stroke="#fff" strokeWidth=".8" opacity=".7" />
      </g>

      {/* ---------- motion-graphics overlay ---------- */}
      <g className="cs-sparks" stroke="none">
        {SPARKS.map((s, i) => (
          <g key={i} transform="translate(214 58)">
            <path className="cs-spark" d={STAR} fill={s.red ? 'var(--campus-red)' : 'var(--campus-gold)'}
              style={v({ '--dx': `${s.dx}px`, '--dy': `${s.dy}px`, '--s': s.s, '--sd': `${s.d}s` })} />
          </g>
        ))}
      </g>
      <rect className="cs-sweep" x="-120" y="-10" width="120" height="200" fill={url('sweep')} stroke="none" />
      <g className="cs-ripples" fill="none" stroke="var(--campus-gold)" strokeWidth="2">
        {ripples.map((r) => (
          <g key={r.id}>
            <circle className="cs-ripple" cx={r.x} cy={r.y} r="14" />
            <circle className="cs-ripple cs-ripple-2" cx={r.x} cy={r.y} r="14" stroke="var(--campus-ink)" strokeWidth=".8" strokeOpacity=".45" />
          </g>
        ))}
      </g>
    </svg>
  );
}
