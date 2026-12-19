import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

interface CutFrameProps {
  /** Smooth corner radius in px (clamped to a pill on standard bars). */
  cut?: number;
  /** Where the blueprint size label sits during construction. */
  labelSide?: 'above' | 'below';
}

/**
 * The floating bar's body: a smooth rounded glass surface, soft shadow, and hairline outline.
 */
export default function CutFrame({ cut = 26, labelSide = 'below' }: CutFrameProps) {
  const frame = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setSize(prev => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const radius = size ? Math.min(Math.max(cut, 22), size.h / 2, size.w / 2) : 28;

  return (
    <span ref={frame} className="cut-frame" aria-hidden="true" style={{ '--cut': `${radius}px` } as CSSProperties}>
      {size && (
        <svg className="cut-shadow" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
          <rect x="0" y="0" width={size.w} height={size.h} rx={radius} ry={radius} />
        </svg>
      )}
      <span className="cut-surface" />
      {size && (
        <svg className="cut-line" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
          <g className="cut-guides">
            <path className="guide guide-x" d={`M-24 0.5H${size.w + 24}M-24 ${size.h - 0.5}H${size.w + 24}`} />
            <path className="guide guide-y" d={`M0.5 -14V${size.h + 14}M${size.w - 0.5} -14V${size.h + 14}`} />
            <text className="dimension" x={size.w - 8} y={labelSide === 'above' ? -8 : size.h + 15} textAnchor="end">
              {Math.round(size.w)} × {Math.round(size.h)}
            </text>
          </g>
          <rect
            className="cut-edge"
            x="0.75"
            y="0.75"
            width={Math.max(0, size.w - 1.5)}
            height={Math.max(0, size.h - 1.5)}
            rx={Math.max(0, radius - 0.75)}
            ry={Math.max(0, radius - 0.75)}
            pathLength={1}
          />
        </svg>
      )}
    </span>
  );
}
