import CampusScene from './ProfileScreenCampus';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Settings,
  LogOut,
  ChevronRight,
  Check,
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
import RitFooter from '../components/RitFooter';
import './AccountMotion.css';
import './ProfileScreen.css';

const ProfileScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, updateProfile, requestProfileChange, getMyProfileChangeRequest } = useAuth();
  const isGuestUser = user?.membership?.toLowerCase().includes('guest') ?? false;
  const isFaculty = user?.membership === 'Faculty';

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

  // Brief check mark on the avatar after a successful save.
  const [saved, setSaved] = useState(false);
  const displayName = user?.name?.trim() || 'User';

  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 2200);
    return () => window.clearTimeout(timer);
  }, [saved]);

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
    setSaved(false);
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
      if (!cleanedCollegeId && user?.membership !== 'Member') {
        setError(isFaculty ? 'Staff ID is required' : 'Roll Number is required');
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
      setSaved(true);
    } else {
      setError(result.message);
    }
  };

  const menuItems = [
    { icon: ShoppingBag, label: 'My Orders', sub: 'View order history', path: '/orders' },
    ...(WALLET_ENABLED ? [{ icon: Wallet, label: 'My Wallet', sub: 'Wallet & History', path: '/wallet' }] : []),
    { icon: Settings, label: 'Preferences', sub: 'Dark Mode', path: '/preferences' }
  ];

  const membershipClass = isFaculty ? 'faculty' : isGuestUser ? 'guest' : 'regular';

  return (
    <div className="container profile-page">
      <DesktopNav />
      <Header title="My Profile" showCart={false} />

      <main className="profile-content safe-area-bottom">
        {/* User Profile Card */}
        <section className="profile-card-section">
          <div className="profile-card">
            <CampusScene />
            <div className="profile-avatar-wrapper">
              <div className="profile-avatar" aria-hidden="true">
                {Array.from(displayName)[0].toLocaleUpperCase()}
              </div>
              {saved && (
                <span className="profile-save-mark" role="status" aria-label="Profile saved">
                  <Check size={15} strokeWidth={3} aria-hidden="true" />
                </span>
              )}
            </div>
            <div className="profile-info">
              <div className="profile-name-row">
                <h2 className="user-name" dir="auto">{displayName}</h2>
                <span className={`membership-tag ${membershipClass}`}>
                  {user?.membership || 'Member'}
                </span>
              </div>
              <div className="user-contact">
                <span className="contact-item"><Phone size={14} /> {user?.mobileNumber || '+91 XXXXX XXXXX'}</span>
              </div>
            </div>
            <button type="button" className="edit-btn" aria-label="Edit profile" onClick={handleEditClick}>Edit</button>
          </div>
        </section>

        {successMsg && (
          <div className="profile-banner success" role="status">{successMsg}</div>
        )}

        {pendingRequest && (
          <div className="profile-banner pending">
            <div className="profile-banner-title">
              <Clock size={15} aria-hidden="true" />
              <span>Profile Change Pending Admin Approval</span>
            </div>
            <div>
              Requested: <strong>{pendingRequest.requestedName}</strong> · {pendingRequest.requestedMobileNumber} · {pendingRequest.requestedEmail}
              {pendingRequest.requestedCollegeId ? ` · ${isFaculty ? 'Staff ID' : 'Roll No'}: ${pendingRequest.requestedCollegeId}` : ''}
            </div>
          </div>
        )}

        {/* Account Details Grid */}
        <section className="profile-details-grid" aria-label="Account details">
          <div className="profile-detail-card">
            <span className="detail-label">{isFaculty ? 'Staff ID' : 'Roll number'}</span>
            <span className="detail-value">{user?.collegeId || rollNumber || 'N/A'}</span>
          </div>
          <div className="profile-detail-card">
            <span className="detail-label">Email</span>
            <span className="detail-value">{user?.email || 'Not provided'}</span>
          </div>
          <div className="profile-detail-card">
            <span className="detail-label">Phone number</span>
            <span className="detail-value">{user?.mobileNumber || 'Not provided'}</span>
          </div>
          <div className="profile-detail-card">
            <span className="detail-label">Account status</span>
            <span className="detail-value">{isGuestUser ? 'Guest Visitor' : 'Verified'}</span>
          </div>
        </section>

        {/* Menu Section */}
        <section className="profile-menu">
          {menuItems.map((item) => (
            <button type="button" key={item.path} className="menu-item" onClick={() => navigate(item.path)}>
              <span className="menu-icon-bg" aria-hidden="true">
                <item.icon size={20} />
              </span>
              <span className="menu-text">
                <span className="menu-label">{item.label}</span>
                <span className="menu-sub">{item.sub}</span>
              </span>
              <ChevronRight size={20} className="menu-chevron" aria-hidden="true" />
            </button>
          ))}
        </section>

        {/* Logout Button */}
        <section className="logout-section">
          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Logout</span>
          </button>
          <p className="app-version">RIT ONE · 1.0.4</p>
        </section>

        <RitFooter />
      </main>

        {isEditModalOpen && (
          <div className="modal-overlay">
            <div className="modal-container" role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" onKeyDown={e => { if (e.key === 'Escape' && !isUpdating) setIsEditModalOpen(false); }}>
              <div className="modal-header">
                <h2 id="edit-profile-title">Edit Profile</h2>
                <button type="button" className="close-btn" aria-label="Close profile editor" disabled={isUpdating} onClick={() => setIsEditModalOpen(false)}>
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleUpdateProfile}>
                <div className="modal-body">
                  <div className="account-error-slot">
                    {error && <div role="alert" className="error-message">{error}</div>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="profile-name">Full Name</label>
                    <div className="input-wrapper">
                      <UserIcon className="input-icon" size={20} />
                      <input
                        id="profile-name"
                        autoComplete="name"
                        type="text"
                        disabled={isUpdating}
                        value={editName}
                        onChange={(e) => { setEditName(e.target.value); setError(null); }}
                        placeholder="Enter your name"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="profile-mobile">Mobile Number</label>
                    <div className="input-wrapper">
                      <Phone className="input-icon" size={20} />
                      <input
                        id="profile-mobile"
                        autoComplete="tel-national"
                        type="tel"
                        inputMode="numeric"
                        disabled={isUpdating}
                        value={editMobile}
                        onChange={(e) => { setEditMobile(e.target.value.replace(/[^0-9]/g, '').slice(0, 10)); setError(null); }}
                        placeholder="10-digit mobile number"
                        maxLength={10}
                      />
                    </div>
                  </div>

                  {!isGuestUser && (
                    <>
                      <div className="form-group">
                        <label htmlFor="profile-email">Email Address</label>
                        <div className="input-wrapper">
                          <Mail className="input-icon" size={20} />
                          <input
                            id="profile-email"
                            autoComplete="email"
                            type="email"
                            disabled={isUpdating}
                            value={editEmail}
                            onChange={(e) => { setEditEmail(e.target.value); setError(null); }}
                            placeholder="your.email@ritchennai.edu.in"
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label htmlFor="profile-college-id">{isFaculty ? 'Staff ID' : 'Roll Number'}</label>
                        <div className="input-wrapper">
                          <UserIcon className="input-icon" size={20} />
                          <input
                            id="profile-college-id"
                            type="text"
                            disabled={isUpdating}
                            value={editCollegeId}
                            onChange={(e) => { setEditCollegeId(e.target.value.toUpperCase()); setError(null); }}
                            placeholder={isFaculty ? 'Enter your Staff ID' : 'Enter your Roll Number'}
                          />
                        </div>
                      </div>
                      <p className="profile-approval-note">
                        Changes to verified RIT Student / Faculty profiles require admin approval before taking effect.
                      </p>
                    </>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-cancel" disabled={isUpdating} onClick={() => setIsEditModalOpen(false)}>Cancel</button>
                  <button type="submit" className="btn-save" aria-busy={isUpdating} disabled={isUpdating}>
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
