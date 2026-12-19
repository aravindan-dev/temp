import React from 'react';
import { 
  ArrowLeft, 
  Construction, 
  Sparkles, 
  Printer, 
  ShieldCheck, 
  AlertCircle, 
  Bus, 
  GraduationCap, 
  Compass, 
  Utensils 
} from 'lucide-react';
import ritSpotLogo from '../assets/rit-spot-logo.png';
import './ModulePortalView.css';

interface ModulePortalViewProps {
  moduleId: string;
  onBackToFood: () => void;
}

interface ModuleMeta {
  title: string;
  subtitle: string;
  badge: string;
  icon: React.ReactNode;
}

const MODULE_DATA: Record<string, ModuleMeta> = {
  smartprint: {
    title: 'Smart Print',
    subtitle: 'High-speed automated document printing kiosks across campus',
    badge: 'Campus Printing',
    icon: <Printer size={24} />,
  },
  gatepass: {
    title: 'Gate Pass',
    subtitle: 'Digital student outpass and gate clearance verification system',
    badge: 'Campus Clearance',
    icon: <ShieldCheck size={24} />,
  },
  complix: {
    title: 'Complix',
    subtitle: '24/7 campus maintenance and facility complaint resolution',
    badge: 'Campus Care',
    icon: <AlertCircle size={24} />,
  },
  bustracker: {
    title: 'Bus Tracker',
    subtitle: 'Real-time GPS tracking and schedule updates for all college bus routes',
    badge: 'Live Transit',
    icon: <Bus size={24} />,
  },
  vcconnect: {
    title: 'VC Connect',
    subtitle: 'Direct communication channel between students and the Vice Chancellor office',
    badge: 'Leadership',
    icon: <GraduationCap size={24} />,
  },
  freshershub: {
    title: 'Freshers Hub',
    subtitle: 'The ultimate orientation, campus map, and clubs directory for newcomers',
    badge: 'Orientation',
    icon: <Compass size={24} />,
  },
};

const ModulePortalView: React.FC<ModulePortalViewProps> = ({ moduleId, onBackToFood }) => {
  const meta = MODULE_DATA[moduleId] || {
    title: 'Campus Service',
    subtitle: 'This digital campus service is coming soon to your portal',
    badge: 'Digital Campus',
    icon: <Sparkles size={24} />,
  };

  return (
    <div className="module-portal-container">
      <div className="under-construction-card">
        {/* RIT Spot Brand Logo Header */}
        <div className="construction-logo-wrapper">
          <img src={ritSpotLogo} alt="RIT Spot" className="construction-tillo-logo" style={{ borderRadius: '12px' }} />
          <span className="construction-brand-tagline">Campus Utility Platform</span>
        </div>

        {/* Animated Construction Visual */}
        <div className="construction-visual-wrap">
          <div className="construction-glow-ring" />
          <div className="construction-icon-bubble">
            <Construction size={36} className="construction-icon-svg" />
          </div>
          <div className="construction-sub-badge">
            <span className="construction-pulse-dot" />
            Under Construction
          </div>
        </div>

        {/* Service Details */}
        <div className="construction-details">
          <div className="service-chip">
            <span className="service-chip-icon">{meta.icon}</span>
            <span className="service-chip-name">{meta.title}</span>
          </div>
          
          <h2 className="construction-headline">Under Construction</h2>
          
          <p className="construction-description">
            {meta.subtitle}. We are working hard to launch this service on RIT Spot soon!
          </p>

          <div className="construction-progress-bar-wrap">
            <div className="construction-progress-label">
              <span>Status</span>
              <span className="progress-pct">Coming Soon</span>
            </div>
            <div className="construction-progress-track">
              <div className="construction-progress-bar" />
            </div>
          </div>
        </div>

        {/* Back to Food Ordering Action Button */}
        <button className="construction-back-btn" onClick={onBackToFood}>
          <Utensils size={18} />
          <span>Back to Food Ordering</span>
          <ArrowLeft size={16} style={{ marginLeft: 'auto', transform: 'rotate(180deg)' }} />
        </button>

        <div className="construction-footer-note">
          <span>Need food or snacks? Visit the <strong>Food</strong> tab to order anytime.</span>
        </div>
      </div>
    </div>
  );
};

export default ModulePortalView;
