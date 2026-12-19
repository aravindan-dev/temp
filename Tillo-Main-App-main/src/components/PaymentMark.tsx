import './PaymentMark.css';

export type PaymentOutcome = 'confirmed' | 'failed' | 'closed' | 'unconfirmed' | 'credited';

// The same parcel is traced at different scales in the receipt and recovery UI.
export default function PaymentMark({ outcome }: { outcome: PaymentOutcome }) {
  const success = outcome === 'confirmed';
  return (
    <svg className={`payment-mark mark-${outcome}`} viewBox="0 0 152 112" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      <g className="parcel-grid" strokeWidth="1" opacity=".18">
        <path d="M10 75L76 46l66 29-66 30zM24 69l66 30m-50-37 66 30M56 55l66 30M24 81l66-29M40 89l66-30M56 96l66-30" />
      </g>
      <g className="parcel-box">
        <path className="parcel-face" fill="currentColor" opacity=".09" stroke="none" d="M39 39l33 12 35-12-4 39-31 13-29-13Z" />
        <path className="parcel-side" fill="currentColor" opacity=".13" stroke="none" d="M72 51l35-12-4 39-31 13Z" />
        <path className="parcel-line" pathLength="1" d="M39 39l4 39 29 13 31-13 4-39-34-12-34 12Z" />
        <path className="parcel-line parcel-lid" pathLength="1" d="M39 39l33 12 35-12" />
        <path className="parcel-line parcel-fold" pathLength="1" d="M72 51v40" />
        <path className="parcel-line parcel-tape" pathLength="1" d="M56 33l34 12-1 12-5-1-4 4V48L47 36" />
        <path className="parcel-handle" pathLength="1" d="M61 38v-9a12 12 0 0 1 24 0v9" />
        <path className="parcel-line parcel-label" pathLength="1" d="M51 63l12 5m-11 1 7 3" />
      </g>
      <g className="parcel-seal">
        <circle cx="106" cy="77" r="20" fill="currentColor" stroke="var(--surface)" strokeWidth="4" />
        <path className="parcel-status" pathLength="1" stroke="white" strokeWidth="3.4"
          d={success ? 'M97 77l6 6 12-13' : outcome === 'failed' ? 'M100 71l12 12m0-12-12 12'
            : outcome === 'closed' ? 'M101 71v12m10-12v12'
            : outcome === 'credited' ? 'M99 77h14m-7-7v14' : 'M106 68v10m0 6v.2'} />
      </g>
      {success && (
        <g className="parcel-sparks" strokeWidth="2.5">
          <path d="M26 25l5 5M18 46h8M122 47h9M117 24l-5 5" />
          <path stroke="var(--accent)" d="M37 10v10m-5-5h10m66-10v10m-5-5h10M20 59v7m-3.5-3.5h7" />
        </g>
      )}
    </svg>
  );
}
