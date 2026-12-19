import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Utensils,
  X,
} from 'lucide-react';
import { CAMPUS_APPS, getCampusApp } from '../config/campusApps';
import canteenSvg from '../assets/apps/canteen.svg';
import smartPrintSvg from '../assets/apps/smartprint.svg';
import gatePassSvg from '../assets/apps/gatepass.svg';
import complixSvg from '../assets/apps/complix.svg';
import busTrackerSvg from '../assets/apps/bustracker.svg';
import vcConnectSvg from '../assets/apps/vcconnect.svg';
import freshersHubSvg from '../assets/apps/freshershub.svg';
import './CampusAppsBar.css';

interface CampusAppsBarProps {
  activeModule: string;
  onSelectModule: (moduleId: string) => void;
  bloomOpen?: boolean;
  onBloomOpenChange?: (open: boolean) => void;
}

const APP_SVG_MAP: Record<string, string> = {
  food: canteenSvg,
  smartprint: smartPrintSvg,
  gatepass: gatePassSvg,
  complix: complixSvg,
  bustracker: busTrackerSvg,
  vcconnect: vcConnectSvg,
  freshershub: freshersHubSvg,
};

export const CampusAppIcon: React.FC<{ id: string; size?: number }> = ({ id, size = 28 }) => {
  const src = APP_SVG_MAP[id];
  if (!src) {
    return <LayoutGrid size={size * 0.75} aria-hidden="true" />;
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className="campus-app-svg-img"
      draggable={false}
    />
  );
};

const OTHER_CAMPUS_APPS = CAMPUS_APPS.filter((app) => app.id !== 'food');
// 4 visible curved slots on screen; scrolling shifts across the 6 apps (max index offset = 2)
const MAX_DIAL_OFFSET = Math.max(0, OTHER_CAMPUS_APPS.length - 4);

const CampusAppsBar: React.FC<CampusAppsBarProps> = ({
  activeModule,
  onSelectModule,
  bloomOpen,
  onBloomOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [dialOffset, setDialOffset] = useState(0);
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const closeTimerRef = useRef<number | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const touchStartYRef = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);

  const isOpen = bloomOpen !== undefined ? bloomOpen : internalOpen;
  const rendered = isOpen || closing;

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsCompactViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const openBloom = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setClosing(false);
    setInternalOpen(true);
    onBloomOpenChange?.(true);
  }, [onBloomOpenChange]);

  const closeBloom = useCallback(() => {
    onBloomOpenChange?.(false);
    if (!isOpen && !closing) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setInternalOpen(false);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setClosing(false);
      return;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setClosing(false);
      closeTimerRef.current = null;
    }, 260);
  }, [onBloomOpenChange, isOpen, closing]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!rendered) return;
    const onPointerDown = (event: PointerEvent) => {
      if (anchorRef.current && !anchorRef.current.contains(event.target as Node)) {
        closeBloom();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeBloom();
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        setDialOffset((prev) => Math.min(MAX_DIAL_OFFSET, prev + 1));
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        setDialOffset((prev) => Math.max(0, prev - 1));
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [rendered, closeBloom]);

  const activeApp = getCampusApp(activeModule);
  const isFoodActive = activeModule === 'food';

  const handleChooseApp = (appId: string) => {
    closeBloom();
    onSelectModule(appId);
  };

  const stepDial = (delta: number) => {
    setDialOffset((prev) => Math.min(MAX_DIAL_OFFSET, Math.max(0, prev + delta)));
  };

  const handleWheelRotate = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const now = Date.now();
    if (now - wheelLockRef.current < 160) return;
    const dominant = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (Math.abs(dominant) < 6) return;
    wheelLockRef.current = now;
    stepDial(dominant > 0 ? 1 : -1);
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = event.touches[0].clientY - event.touches[0].clientX;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const current = event.changedTouches[0].clientY - event.changedTouches[0].clientX;
    const delta = current - touchStartYRef.current;
    touchStartYRef.current = null;
    if (Math.abs(delta) > 22) {
      stepDial(delta < 0 ? 1 : -1);
    }
  };

  // Polar coordinates around top-right pivot inside the clean white quarter-circle quadrant
  const sectorSize = isCompactViewport ? 342 : 406;
  const orbitRadius = isCompactViewport ? 216 : 254;
  const pivotX = sectorSize - 28;
  const pivotY = 28;

  return (
    <section className="campus-apps-compact-bar" aria-label="RIT ONE App Switcher">
      <div className="compact-bar-left">
        {!isFoodActive ? (
          <button
            type="button"
            className="compact-canteen-back"
            onClick={() => onSelectModule('food')}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <Utensils size={14} aria-hidden="true" />
            <span>Canteen</span>
          </button>
        ) : (
          <div className="compact-active-pill">
            <span className="compact-active-dot" aria-hidden="true" />
            <span className="compact-active-label">Canteen Ordering</span>
          </div>
        )}

        {!isFoodActive && activeApp && (
          <span className="compact-current-app">
            <span className="compact-sep" aria-hidden="true">/</span>
            <span className="compact-current-name">{activeApp.name}</span>
          </span>
        )}
      </div>

      {/* Fixed button anchor with growing white quarter-circle rotary dial */}
      <div ref={anchorRef} className="other-apps-anchor">
        <button
          type="button"
          className={`other-apps-bloom-trigger ${rendered && !closing ? 'is-expanded' : ''}`}
          aria-expanded={rendered && !closing}
          aria-haspopup="menu"
          onClick={() => (rendered && !closing ? closeBloom() : openBloom())}
        >
          {rendered && !closing ? (
            <>
              <X size={15} aria-hidden="true" />
              <span className="trigger-label">Close</span>
            </>
          ) : (
            <>
              <span className="trigger-mini-orbs" aria-hidden="true">
                <span style={{ background: '#0284c7' }} />
                <span style={{ background: '#7c3aed' }} />
                <span style={{ background: '#ea580c' }} />
                <span style={{ background: '#059669' }} />
              </span>
              <span className="trigger-label">Other Apps</span>
              <span className="trigger-count">{OTHER_CAMPUS_APPS.length}</span>
              <ChevronDown size={14} className="trigger-chevron" aria-hidden="true" />
            </>
          )}
        </button>

        {rendered && (
          <div
            className={`rotary-dial-quadrant ${closing ? 'is-closing' : 'is-open'}`}
            style={{ width: `${sectorSize}px`, height: `${sectorSize}px` }}
            role="menu"
            aria-label="Other RIT ONE Apps Rotary Dial"
            onWheel={handleWheelRotate}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Rotary dial scroll controls inside the top-right hub below Close */}
            <div className="rotary-dial-controls" aria-label="Rotate app dial">
              <button
                type="button"
                className="rotary-step-btn"
                onClick={() => stepDial(-1)}
                disabled={dialOffset <= 0}
                aria-label="Previous apps"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <span className="rotary-dots" aria-hidden="true">
                {[0, 1, 2].map((dot) => (
                  <span key={dot} className={dialOffset === dot ? 'active' : ''} />
                ))}
              </span>
              <button
                type="button"
                className="rotary-step-btn"
                onClick={() => stepDial(1)}
                disabled={dialOffset >= MAX_DIAL_OFFSET}
                aria-label="More apps"
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>

            {/* Apps spread radially outward from the button corner along the 90° arc */}
            {OTHER_CAMPUS_APPS.map((app, index) => {
              const relativeSlot = index - dialOffset;
              const clampedSlot = Math.max(-1.1, Math.min(4.1, relativeSlot));
              const angleDeg = 10 + clampedSlot * 24;
              const rad = (angleDeg * Math.PI) / 180;
              const x = pivotX - orbitRadius * Math.cos(rad);
              const y = pivotY + orbitRadius * Math.sin(rad);
              const fromDx = pivotX - x;
              const fromDy = pivotY - y;
              const isVisible = relativeSlot >= -0.2 && relativeSlot <= 3.2;
              const isActive = activeModule === app.id;
              const slotIdx = Math.max(0, Math.round(relativeSlot));

              return (
                <button
                  key={app.id}
                  type="button"
                  role="menuitem"
                  tabIndex={isVisible ? 0 : -1}
                  aria-hidden={!isVisible}
                  className={`rotary-app-node ${isVisible ? 'visible' : 'hidden-slot'} ${isActive ? 'active' : ''}`}
                  style={
                    {
                      transform: `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) scale(${isVisible ? 1 : 0.42})`,
                      '--from-dx': `${fromDx.toFixed(2)}px`,
                      '--from-dy': `${fromDy.toFixed(2)}px`,
                      '--slot-idx': slotIdx,
                    } as React.CSSProperties
                  }
                  onClick={() => handleChooseApp(app.id)}
                >
                  <span className="rotary-app-spread">
                    <span className="rotary-app-inner">
                      <span className="rotary-app-disc">
                        <CampusAppIcon id={app.id} size={isCompactViewport ? 26 : 30} />
                      </span>
                      <span className="rotary-app-label">{app.name}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default CampusAppsBar;
