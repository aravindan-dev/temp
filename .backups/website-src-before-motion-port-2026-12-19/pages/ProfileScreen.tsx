import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  Settings, 
  LogOut, 
  ChevronRight,
  Phone,
  Mail,
  Clock,
  X,
  User as UserIcon,
  Wallet
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { ProfileChangeRequest } from '../types';
import { WALLET_ENABLED } from '../config/features';
import Header from '../components/Header';
import DesktopNav from '../components/DesktopNav';
import BottomNav from '../components/BottomNav';
import ritDtLogo from '../assets/rit-dt-logo.png';
import './ProfileScreen.css';

const ProfileScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, updateProfile, requestProfileChange, getMyProfileChangeRequest } = useAuth();
  const isGuestUser = user?.membership?.toLowerCase().includes('guest') ?? false;

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editMobile, setEditMobile] = useState(user?.mobileNumber || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editCollegeId, setEditCollegeId] = useState(user?.collegeId || '');
  const [rollNumber, setRollNumber] = useState(() => localStorage.getItem('tillo_roll_number') || '');
  const [editRollNumber, setEditRollNumber] = useState(() => localStorage.getItem('tillo_roll_number') || '');
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pendingRequest, setPendingRequest] = useState<ProfileChangeRequest | null>(null);

  useEffect(() => {
    if (!user || isGuestUser) {
      setPendingRequest(null);
      return;
    }
    getMyProfileChangeRequest().then(({ pendingRequest: pending }) => {
      setPendingRequest(pending);
    });
  }, [user, isGuestUser]);

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
      navigate('/login');
    }
  };

  const handleEditClick = () => {
    setEditName(pendingRequest?.requestedName || user?.name || '');
    setEditMobile(pendingRequest?.requestedMobileNumber || user?.mobileNumber || '');
    setEditEmail(pendingRequest?.requestedEmail || user?.email || '');
    setEditCollegeId(pendingRequest?.requestedCollegeId || user?.collegeId || rollNumber || '');
    setEditRollNumber(rollNumber);
    setError(null);
    setSuccessMsg(null);
    setIsEditModalOpen(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editMobile.trim()) {
      setError('Name and mobile number are required');
      return;
    }

    if (!/^[0-9]{10}$/.test(editMobile.trim())) {
      setError('Mobile number must be 10 digits');
      return;
    }

    if (!isGuestUser) {
      const cleanedEmail = editEmail.trim().toLowerCase();
      const cleanedCollegeId = editCollegeId.trim().toUpperCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
        setError('Please enter a valid email address');
        return;
      }
      if (!cleanedCollegeId) {
        setError(user?.membership === 'Faculty' ? 'Staff ID is required' : 'Roll Number is required');
        return;
      }

      setIsUpdating(true);
      setError(null);

      const result = await requestProfileChange(editName.trim(), editMobile.trim(), cleanedEmail, cleanedCollegeId);
      setIsUpdating(false);

      if (result.success) {
        if (result.request) {
          setPendingRequest(result.request);
        }
        setSuccessMsg(result.message || 'Profile change request submitted for admin approval.');
        setIsEditModalOpen(false);
      } else {
        setError(result.message || 'Failed to submit profile change request');
      }
      return;
    }

    setIsUpdating(true);
    setError(null);

    const result = await updateProfile(editName, editMobile);
    setIsUpdating(false);

    if (result.success) {
      const cleanedRoll = editRollNumber.trim().toUpperCase();
      setRollNumber(cleanedRoll);
      if (cleanedRoll) {
        localStorage.setItem('tillo_roll_number', cleanedRoll);
      } else {
        localStorage.removeItem('tillo_roll_number');
      }
      setIsEditModalOpen(false);
    } else {
      setError(result.message);
    }
  };

  const menuItems = [
    { icon: ShoppingBag, label: 'My Orders', sub: 'View order history', path: '/orders' },
    ...(WALLET_ENABLED ? [{ icon: Wallet, label: 'My Wallet', sub: 'Wallet & History', path: '/wallet' }] : []),
    { icon: Settings, label: 'Preferences', sub: 'Dark Mode, Language', path: '/preferences' }
  ];

  return (
    <div className="container profile-page">
      <DesktopNav />
      <Header title="My Profile" showCart={false} />
      
      <main className="profile-content safe-area-bottom">
        {/* User Profile Card */}
        <section className="profile-card-section">
          <div className="profile-card">
            <div className="profile-avatar-wrapper">
              <div className="profile-avatar">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            </div>
            <div className="profile-info">
              <div className="profile-name-row">
                <h2 className="user-name">{user?.name || 'User Name'}</h2>
                <span className={`membership-tag ${
                  user?.membership === 'Faculty'
                    ? 'faculty'
                    : user?.membership?.toLowerCase().includes('guest')
                    ? 'guest'
                    : 'regular'
                }`}>
                  {user?.membership || 'Member'}
                </span>
              </div>
              <div className="user-contact">
                <span className="contact-item"><Phone size={14} /> {user?.mobileNumber || '+91 XXXXX XXXXX'}</span>
              </div>
            </div>
            <button className="edit-btn" onClick={handleEditClick}>Edit</button>
          </div>
        </section>

        {/* Account Details Grid */}
        {successMsg && (
          <div style={{
            margin: '0 0 16px',
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#065f46',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}>
            {successMsg}
          </div>
        )}

        {pendingRequest && (
          <div style={{
            margin: '0 0 16px',
            padding: '12px 16px',
            borderRadius: '12px',
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            color: '#92400e',
            fontSize: '0.82rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
              <Clock size={15} />
              <span>Profile Change Pending Admin Approval</span>
            </div>
            <div>
              Requested: <strong>{pendingRequest.requestedName}</strong> · {pendingRequest.requestedMobileNumber} · {pendingRequest.requestedEmail}
              {pendingRequest.requestedCollegeId ? ` · ${user?.membership === 'Faculty' ? 'Staff ID' : 'Roll No'}: ${pendingRequest.requestedCollegeId}` : ''}
            </div>
          </div>
        )}

        <section className="profile-details-grid">
          <div className="profile-detail-card">
            <span className="detail-label">{user?.membership === 'Faculty' ? 'STAFF ID' : 'ROLL NUMBER'}</span>
            <span className="detail-value">{user?.collegeId || rollNumber || 'N/A'}</span>
          </div>
          <div className="profile-detail-card">
            <span className="detail-label">EMAIL</span>
            <span className="detail-value">{(user as { email?: string } | null)?.email || 'Not provided'}</span>
          </div>
          <div className="profile-detail-card">
            <span className="detail-label">PHONE NUMBER</span>
            <span className="detail-value">{user?.mobileNumber || 'Not provided'}</span>
          </div>
          <div className="profile-detail-card">
            <span className="detail-label">ACCOUNT STATUS</span>
            <span className="detail-value">
              {user?.membership?.toLowerCase().includes('guest') ? 'Guest Visitor' : 'Verified'}
            </span>
          </div>
        </section>

        {/* Menu Section */}
        <section className="profile-menu">
          {menuItems.map((item, index) => (
            <div key={index} className="menu-item" onClick={() => item.path !== '#' && navigate(item.path)}>
              <div className="menu-icon-bg">
                <item.icon size={20} />
              </div>
              <div className="menu-text">
                <span className="menu-label">{item.label}</span>
                <span className="menu-sub">{item.sub}</span>
              </div>
              <ChevronRight size={20} className="menu-chevron" />
            </div>
          ))}
        </section>

        {/* Logout Button */}
        <section className="logout-section">
          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Logout</span>
          </button>
          <p className="app-version">Version 1.0.4 (Stable)</p>
        </section>

        <footer style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px 16px 16px',
          gap: '8px',
        }}>
          <span style={{
            fontSize: '0.78rem',
            fontWeight: 600,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: '#9ca3af',
          }}>
            Brought to you by
          </span>
          <img
            src={ritDtLogo}
            alt="RIT Digital Transformations"
            style={{
              height: '106px',
              width: 'auto',
              maxWidth: '436px',
              objectFit: 'contain',
            }}
          />
        </footer>
      </main>

        {isEditModalOpen && (
          <div className="modal-overlay">
            <div className="modal-container">
              <div className="modal-header">
                <h2>Edit Profile</h2>
                <button type="button" className="close-btn" onClick={() => setIsEditModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleUpdateProfile}>
                <div className="modal-body">
                  {error && <div className="error-message" style={{ color: '#ff4d4f', fontSize: '0.85rem', marginBottom: '16px', fontWeight: '600' }}>{error}</div>}
                  
                  <div className="form-group">
                    <label>Full Name</label>
                    <div className="input-wrapper">
                      <UserIcon className="input-icon" size={20} />
                      <input 
                        type="text" 
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Enter your name"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Mobile Number</label>
                    <div className="input-wrapper">
                      <Phone className="input-icon" size={20} />
                      <input 
                        type="tel" 
                        value={editMobile}
                        onChange={(e) => setEditMobile(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                        placeholder="10-digit mobile number"
                        maxLength={10}
                      />
                    </div>
                  </div>

                  {!isGuestUser && (
                    <>
                      <div className="form-group">
                        <label>Email Address</label>
                        <div className="input-wrapper">
                          <Mail className="input-icon" size={20} />
                          <input
                            type="email"
                            value={editEmail}
                            onChange={(e) => setEditEmail(e.target.value)}
                            placeholder="your.email@ritchennai.edu.in"
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>{user?.membership === 'Faculty' ? 'Staff ID' : 'Roll Number'}</label>
                        <div className="input-wrapper">
                          <UserIcon className="input-icon" size={20} />
                          <input
                            type="text"
                            value={editCollegeId}
                            onChange={(e) => setEditCollegeId(e.target.value.toUpperCase())}
                            placeholder={user?.membership === 'Faculty' ? 'Enter your Staff ID' : 'Enter your Roll Number'}
                          />
                        </div>
                      </div>
                      <p style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: '4px', lineHeight: 1.4 }}>
                        Changes to verified RIT Student / Faculty profiles require admin approval before taking effect.
                      </p>
                    </>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-cancel" onClick={() => setIsEditModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-save" disabled={isUpdating}>
                    {isUpdating ? 'Submitting...' : isGuestUser ? 'Save Changes' : 'Request Approval'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      <BottomNav />
    </div>
  );
};

export default ProfileScreen;
