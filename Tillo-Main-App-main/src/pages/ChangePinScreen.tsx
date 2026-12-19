import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import './ChangePinScreen.css';
import './AccountMotion.css';

const PinProgress = ({ count }: { count: number }) => (
  <span className="pin-progress" aria-hidden="true">
    {[0, 1, 2, 3, 4, 5].map(i => <span key={i} data-filled={i < count} />)}
  </span>
);

const ChangePinScreen: React.FC = () => {
  const navigate = useNavigate();
  const { changePin } = useAuth();
  
  const [step, setStep] = useState<'current' | 'new' | 'success'>('current');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (step !== 'success') return;
    const timer = window.setTimeout(() => navigate('/profile'), 2000);
    return () => window.clearTimeout(timer);
  }, [step, navigate]);

  const updateDigits = (value: string, setPin: (digits: string) => void) => {
    setError(null);
    setPin(value.replace(/[^0-9]/g, '').slice(0, 6));
  };

  const handleVerifyCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPin.length !== 6) {
      setError('PIN must be 6 digits');
      return;
    }
    setError(null);
    setStep('new');
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPin.length !== 6) {
      setError('New PIN must be 6 digits');
      return;
    }
    if (newPin !== confirmPin) {
      setError('New PINs do not match');
      return;
    }
    if (newPin === currentPin) {
      setError('New PIN cannot be the same as current PIN');
      return;
    }

    setIsLoading(true);
    setError(null);
    
    const result = await changePin(currentPin, newPin);
    setIsLoading(false);

    if (result.success) {
      setStep('success');
    } else {
      setError(result.message);
      // If "incorrect current PIN", go back to step 1
      if (result.message.toLowerCase().includes('current pin')) {
        setStep('current');
        setCurrentPin('');
      }
    }
  };

  return (
    <div className="container change-pin-page">
      <Header title="Change Security PIN" onBack={() => navigate('/profile')} showCart={false} />
      
      <main className="change-pin-content">
        <div className="change-pin-card animate-slideUp" data-step={step}>
          {step === 'current' && (
            <>
              <div className="step-indicator" aria-live="polite">Step 1 of 2</div>
              <h2 className="step-title">Verify your PIN</h2>
              <p className="step-desc">Please enter your current 6-digit PIN to continue.</p>
              
              <form onSubmit={handleVerifyCurrent} className="pin-form">
                <div className="form-group">
                  <div className="input-wrapper">
                    <Lock size={18} className="input-icon" />
                    <input 
                      id="currentPin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="current-password"
                      aria-label="Current PIN"
                      placeholder="Current PIN" 
                      value={currentPin}
                      disabled={isLoading}
                      onChange={(e) => updateDigits(e.target.value, setCurrentPin)}
                      autoFocus
                    />
                    <PinProgress count={currentPin.length} />
                  </div>
                </div>
                <div className="account-error-slot">
                  {error && <div className="error-message" role="alert">{error}</div>}
                </div>
                <button 
                  className="primary-button" 
                  type="submit" 
                  disabled={currentPin.length !== 6}
                >
                  Verify PIN
                </button>
              </form>
            </>
          )}

          {step === 'new' && (
            <>
              <button className="back-link" disabled={isLoading} onClick={() => { setError(null); setStep('current'); }}>
                <ChevronLeft size={16} /> Back
              </button>
              <div className="step-indicator" aria-live="polite">Step 2 of 2</div>
              <h2 className="step-title">Choose a new PIN</h2>
              <p className="step-desc">Create a new 6-digit security PIN for your account.</p>
              
              <form onSubmit={handleChangePin} className="pin-form">
                <div className="form-group">
                  <label htmlFor="newPin">New PIN</label>
                  <div className="input-wrapper">
                    <Lock size={18} className="input-icon" />
                    <input 
                      id="newPin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      placeholder="Enter new 6-digit PIN" 
                      value={newPin}
                      disabled={isLoading}
                      onChange={(e) => updateDigits(e.target.value, setNewPin)}
                      autoFocus
                    />
                    <PinProgress count={newPin.length} />
                  </div>
                </div>
                
                <div className="form-group">
                  <label htmlFor="confirmPin">Confirm New PIN</label>
                  <div className="input-wrapper">
                    <Lock size={18} className="input-icon" />
                    <input 
                      id="confirmPin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      placeholder="Confirm new PIN" 
                      value={confirmPin}
                      disabled={isLoading}
                      onChange={(e) => updateDigits(e.target.value, setConfirmPin)}
                    />
                    <PinProgress count={confirmPin.length} />
                  </div>
                </div>

                <div className="account-error-slot">
                  {error && <div className="error-message" role="alert">{error}</div>}
                </div>
                
                <button 
                  className="primary-button" 
                  type="submit" 
                  aria-busy={isLoading}
                  disabled={isLoading || newPin.length !== 6 || confirmPin.length !== 6}
                >
                  {isLoading ? 'Updating...' : 'Update Security PIN'}
                </button>
              </form>
            </>
          )}

          {step === 'success' && (
            <div className="success-state" role="status">
              <CheckCircle2 size={64} className="success-check" />
              <h2 className="step-title">PIN Updated!</h2>
              <p className="step-desc">Your security PIN has been changed successfully. Redirecting you to profile...</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ChangePinScreen;
