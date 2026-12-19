import type { ReactNode } from 'react';

const tiles=Array.from({length:64},(_,i)=>{
  const row=Math.floor(i/8), col=i%8;
  return <i key={i} style={{animationDelay:(330-(Math.abs(3.5-row)+Math.abs(3.5-col))*41+(i*3%4)*18)+'ms'}}/>;
});

/** The canvas stays intact so the final frame matches the encoded payment receipt. */
export default function QrShutters({children}:{children:ReactNode}) {
  return <div className="code-stage">{children}<div aria-hidden="true" className="code-shutters">{tiles}</div></div>;
}
