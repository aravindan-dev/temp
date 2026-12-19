import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { CAMPUS_APPS, getCampusApp } from '../config/campusApps';
import { CampusAppIcon } from './CampusAppsBar';
import ritOneEmblem from '../assets/rit-one-emblem.png';
import './ModulePortalView.css';

interface ModulePortalViewProps {
  moduleId: string;
  onSelectModule?: (moduleId: string) => void;
}

const OTHER_APPS = CAMPUS_APPS.filter((item) => item.id !== 'food');

const ModulePortalView: React.FC<ModulePortalViewProps> = ({
  moduleId,
  onSelectModule,
}) => {
  const [copied, setCopied] = useState(false);

  const app = getCampusApp(moduleId) || {
    id: moduleId,
    name: 'Campus Service',
    fullName: 'RIT ONE Campus Portal',
    categoryBadge: 'Digital Campus',
    subtitle: 'Access official Rajalakshmi Institute of Technology student and campus web services.',
    url: 'https://www.ritchennai.org',
    urlLabel: 'ritchennai.org',
    highlights: [
      'Official campus web portal access',
      'Unified RIT ONE navigation',
      'Quick redirect in browser',
    ],
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(app.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be restricted on non-HTTPS previews; ignore gracefully
    }
  };

  const siblingApps = OTHER_APPS.filter((item) => item.id !== app.id);

  return (
    <section className="module-portal-shell" aria-labelledby="portal-app-title">
      {/* Hero Stage */}
      <div className="portal-hero-banner">
        <div className="portal-hero-glow" aria-hidden="true" />

        <div className="portal-hero-top">
          <span className="portal-brand-badge">
            <img src={ritOneEmblem} alt="" className="portal-brand-emblem" />
            <span>RIT ONE · Campus Platform</span>
          </span>
          <span className="portal-status-pill">
            {app.categoryBadge}
            {app.badge ? ` · ${app.badge}` : ''}
          </span>
        </div>

        <div className="portal-hero-main">
          <div className="portal-hero-plinth" aria-hidden="true">
            <CampusAppIcon id={app.id} size={44} />
          </div>

          <div className="portal-hero-copy">
            <h1 id="portal-app-title" className="portal-hero-title">
              {app.fullName}
            </h1>
            <p className="portal-hero-subtitle">{app.subtitle}</p>
          </div>
        </div>

        <div className="portal-hero-actions">
          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className="portal-primary-cta"
          >
            <span>Open {app.name} Website</span>
            <ExternalLink size={16} aria-hidden="true" />
          </a>

          <button
            type="button"
            className="portal-secondary-cta"
            onClick={() => window.location.assign(app.url)}
          >
            <span>Open in This Tab</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Structured Details + Website Card */}
      <div className="portal-detail-grid">
        <div className="portal-panel">
          <div className="portal-panel-header">
            <span className="portal-panel-kicker">Service Highlights</span>
            <span className="portal-panel-tag">{app.highlights.length} features</span>
          </div>

          <ol className="portal-feature-rows">
            {app.highlights.map((point, index) => (
              <li key={point} className="portal-feature-row">
                <span className="portal-feature-num">0{index + 1}</span>
                <span className="portal-feature-text">{point}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="portal-panel portal-destination-panel">
          <div className="portal-panel-header">
            <span className="portal-panel-kicker">Official Web Address</span>
            <span className="portal-verified-badge">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>Verified</span>
            </span>
          </div>

          <p className="portal-destination-hint">
            Use the official RIT ONE service link below or copy it for quick sharing.
          </p>

          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className="portal-url-tile"
          >
            <Globe size={17} aria-hidden="true" />
            <span className="portal-url-value">{app.url}</span>
            <ExternalLink size={15} className="portal-url-external" aria-hidden="true" />
          </a>

          <div className="portal-url-footer">
            <span className="portal-domain-note">{app.urlLabel}</span>
            <button type="button" className="portal-copy-pill" onClick={handleCopyUrl}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copied ? 'Copied URL' : 'Copy link'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Switch Sibling Apps */}
      {onSelectModule && (
        <div className="portal-siblings-section">
          <div className="portal-siblings-header">
            <span className="portal-panel-kicker">Explore More RIT ONE Apps</span>
          </div>
          <div className="portal-siblings-grid">
            {siblingApps.map((item) => (
              <button
                key={item.id}
                type="button"
                className="portal-sibling-card"
                onClick={() => onSelectModule(item.id)}
              >
                <span className="portal-sibling-icon" aria-hidden="true">
                  <CampusAppIcon id={item.id} size={26} />
                </span>
                <span className="portal-sibling-meta">
                  <span className="portal-sibling-name">{item.name}</span>
                  <span className="portal-sibling-badge">{item.badge || item.categoryBadge}</span>
                </span>
                <ArrowUpRight size={15} className="portal-sibling-arrow" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default ModulePortalView;
