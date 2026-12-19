import { useEffect, useState } from 'react';
import { shouldShowSplash, SPLASH_MS } from './motionTimeline';

// Plays the lid-lift splash once per browser session (decided in motionTimeline.ts).

export default function MorningSplash(){
  const [visible,setVisible]=useState(shouldShowSplash);
  useEffect(()=>{
    if(!visible) return;
    const finish=window.setTimeout(()=>setVisible(false), SPLASH_MS);
    return ()=>window.clearTimeout(finish);
  },[visible]);
  if(!visible) return null;
  return <div aria-hidden="true" className="morning-splash">
    <svg viewBox="0 0 240 200" width="205" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
      <circle cx="120" cy="96" r="88" fill="var(--accent-soft)" stroke="none"/>
      <ellipse cx="120" cy="168" rx="82" ry="6" fill="var(--accent)" opacity=".2" stroke="none"/>
      <path d="M46 132H194Q187 157 151 157H89Q53 157 46 132Z" fill="var(--surface)"/>
      <path d="M64 132Q77 68 120 95Q163 68 176 132Z" fill="#ffb435"/>
      <path d="M95 124Q112 86 146 92Q137 112 95 124" fill="#7fbd64" stroke="#337b51"/>
      <path className="steam" d="M100 94q-9-7 0-15t0-15m20 30q-9-7 0-15t0-15m20 30q-9-7 0-15t0-15" strokeLinecap="round" strokeWidth="3"/>
      <g className="cover">
        <circle cx="120" cy="59" r="9" fill="#f8b52f"/>
        <path d="M50 127a70 60 0 0 1 140 0Z" fill="#2865b7"/>
        <path d="M71 109q8-16 29-23" stroke="white" strokeLinecap="round" strokeWidth="6"/>
        <path d="M44 123h152v9H44Z" fill="var(--surface)"/>
      </g>
    </svg>
    <b>RIT ONE</b>
  </div>
}
