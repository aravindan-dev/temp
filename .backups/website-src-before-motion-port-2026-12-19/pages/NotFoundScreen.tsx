import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Home } from 'lucide-react';
import ritSpotLogo from '../assets/rit-spot-logo.png';

const NotFoundScreen: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px 20px', textAlign: 'center' }}>
      <img src={ritSpotLogo} alt="RIT Canteen" style={{ height: '48px', width: 'auto', marginBottom: '24px', objectFit: 'contain', borderRadius: '10px' }} />

      <div style={{ width: '72px', height: '72px', borderRadius: '22px', backgroundColor: '#fef3c7', border: '1.5px solid #fcd34d', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b45309', marginBottom: '20px', boxShadow: '0 8px 20px rgba(245, 158, 11, 0.2)' }}>
        <AlertCircle size={36} />
      </div>
      
      <h1 style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-dark)', marginBottom: '8px' }}>
        404 — Page Not Found
      </h1>
      
      <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', maxWidth: '300px', marginBottom: '28px', lineHeight: 1.45 }}>
        The page you are looking for doesn't exist or has been moved.
      </p>
      
      <button
        onClick={() => navigate('/')}
        style={{
          background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)',
          color: '#ffffff',
          padding: '12px 24px',
          borderRadius: '999px',
          fontWeight: 800,
          fontSize: '0.95rem',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          border: 'none',
          cursor: 'pointer',
          boxShadow: 'var(--shadow-pill)'
        }}
      >
        <Home size={18} />
        <span>Back to Food Ordering</span>
      </button>
    </div>
  );
};

export default NotFoundScreen;
