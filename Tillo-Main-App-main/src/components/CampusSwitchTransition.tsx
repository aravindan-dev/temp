import React from 'react';
import { getCampusApp } from '../config/campusApps';
import { CampusAppIcon } from './CampusAppsBar';
import './CampusSwitchTransition.css';

interface CampusSwitchTransitionProps {
  targetId: string | null;
}

/**
 * Full-viewport 4-layer staggered curtain wipe modeled after the reference
 * campus-switch transition, rendered above all navigation chrome while switching apps.
 */
const CampusSwitchTransition: React.FC<CampusSwitchTransitionProps> = ({ targetId }) => {
  if (!targetId) return null;

  const targetApp = getCampusApp(targetId);
  const label = targetApp?.id === 'food' ? 'Canteen Ordering' : targetApp?.fullName || 'RIT ONE';
  const kicker = targetApp?.categoryBadge || 'Campus Service';

  return (
    <div className="campus-curtain-overlay" aria-live="polite" aria-label={`Switching to ${label}`}>
      <div className="campus-curtain-layer layer-1" />
      <div className="campus-curtain-layer layer-2" />
      <div className="campus-curtain-layer layer-3" />
      <div className="campus-curtain-layer layer-4" />

      <div className="campus-curtain-center">
        <div className="campus-curtain-badge">
          <span className="campus-curtain-icon">
            <CampusAppIcon id={targetId} size={34} />
          </span>
          <div className="campus-curtain-copy">
            <span className="campus-curtain-kicker">{kicker}</span>
            <strong className="campus-curtain-title">{label}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CampusSwitchTransition;
