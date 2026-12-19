import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Lock, 
  ShieldCheck, 
  Save, 
  CheckCircle2, 
  AlertCircle,
  Shield,
  Key,
  Users,
  UserPlus,
  ArrowRight,
  ShieldAlert,
  Database,
  RefreshCw,
  Play,
  Calendar,
  FileSpreadsheet,
  Download,
  Cloud,
  HardDrive,
  FileText,
  CreditCard,
  FlaskConical,
  Radio
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface GatewayStatus {
  testMode: boolean;
  mode: 'TEST' | 'LIVE';
  activeKeyId: string | null;
  configured: boolean;
  testConfigured: boolean;
  liveConfigured: boolean;
  testKeyId: string | null;
  liveKeyId: string | null;
  updatedBy: string | null;
  updatedAt: string | null;
}

const Settings = () => {
  const [activeTab, setActiveTab] = useState<'profile' | 'team' | 'backup' | 'payments'>('profile');
  const [currentUser, setCurrentUser] = useState(() => {
    if (import.meta.env.MODE === 'showcase') return { id:0, name:'RIT Canteen', role:'MASTER', email:'preview@example.invalid' };
    const saved = localStorage.getItem('systemUser');
    return saved ? JSON.parse(saved) : null;
  });

  // Profile Form State
  const [profileData, setProfileData] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    password: '',
    confirmPassword: ''
  });

  // Team State
  const [admins, setAdmins] = useState<any[]>([]);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '', role: 'MASTER' });
  const [showAddModal, setShowAddModal] = useState(false);

  // Backup State
  const [backupConfig, setBackupConfig] = useState<any>(null);
  const [backupFiles, setBackupFiles] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  // Payment Gateway State
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatus | null>(null);
  const [gatewayLoading, setGatewayLoading] = useState(false);
  const [gatewaySaving, setGatewaySaving] = useState(false);

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (activeTab === 'team') {
      fetchAdmins();
    } else if (activeTab === 'backup') {
      fetchBackupStatus(false);
      const interval = setInterval(() => fetchBackupStatus(true), 5000);
      return () => clearInterval(interval);
    } else if (activeTab === 'payments') {
      fetchGatewayStatus();
    }
  }, [activeTab]);

  const fetchGatewayStatus = async () => {
    setGatewayLoading(true);
    try {
      const res = await apiFetch('/api/admin/payments/gateway');
      if (res.ok) {
        const data: GatewayStatus = await res.json();
        setGatewayStatus(data);
      } else {
        setStatus('error');
        setMessage('Failed to load payment gateway status');
      }
    } catch (err) {
      console.error('Failed to fetch payment gateway status:', err);
      setStatus('error');
      setMessage('Connection error while fetching gateway status');
    } finally {
      setGatewayLoading(false);
    }
  };

  const handleToggleTestMode = async () => {
    if (!gatewayStatus || gatewaySaving) return;
    const targetTestMode = !gatewayStatus.testMode;

    if (targetTestMode && !gatewayStatus.testConfigured) {
      setStatus('error');
      setMessage('Razorpay Test keys are not configured on the server.');
      return;
    }
    if (!targetTestMode && !gatewayStatus.liveConfigured) {
      setStatus('error');
      setMessage('Razorpay Live keys are not configured on the server.');
      return;
    }

    setGatewaySaving(true);
    setStatus('idle');
    try {
      const res = await apiFetch('/api/admin/payments/gateway/mode', {
        method: 'PUT',
        body: JSON.stringify({ testMode: targetTestMode })
      });
      const data = await res.json();
      if (res.ok) {
        setGatewayStatus(data);
        setStatus('success');
        setMessage(
          data.testMode
            ? `Switched to Razorpay TEST mode (${data.activeKeyId})`
            : `Switched to Razorpay LIVE production mode (${data.activeKeyId})`
        );
        setTimeout(() => setStatus('idle'), 4000);
      } else {
        setStatus('error');
        setMessage(data.message || 'Failed to switch payment gateway mode');
      }
    } catch (err) {
      setStatus('error');
      setMessage('Connection error while switching gateway mode');
    } finally {
      setGatewaySaving(false);
    }
  };

  const fetchAdmins = async () => {
    try {
      const [adminsRes, managersRes] = await Promise.all([
        apiFetch('/api/system/admins'),
        apiFetch('/api/system/managers')
      ]);
      const adminsData = await adminsRes.json();
      const managersData = await managersRes.json();
      const merged = [
        ...adminsData.map((a: any) => ({ ...a, role: 'MASTER' })),
        ...managersData.map((m: any) => ({ ...m, role: 'MANAGER' }))
      ];
      setAdmins(merged);
    } catch (err) {
      console.error('Failed to fetch team members:', err);
    }
  };

  const fetchBackupStatus = async (silent = false) => {
    if (!silent) setListLoading(true);
    try {
      const [statusRes, filesRes] = await Promise.all([
        apiFetch('/api/admin/backup/b2/status'),
        apiFetch('/api/admin/backup/b2/files')
      ]);
      if (statusRes.ok) {
        const data = await statusRes.json();
        setBackupConfig(data);
        setIsSyncing(data.isSyncing);
      }
      if (filesRes.ok) {
        const files = await filesRes.json();
        setBackupFiles(files);
      }
    } catch (err) {
      console.error('Failed to fetch Backblaze B2 status:', err);
    } finally {
      if (!silent) setListLoading(false);
    }
  };

  const handleUpdateInterval = async (interval: string) => {
    setBackupLoading(true);
    try {
      const res = await apiFetch(`/api/admin/backup/b2/interval?interval=${interval}`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        setBackupConfig((prev: any) => ({ ...prev, backupInterval: data.interval }));
        setStatus('success');
        setMessage(`Backup interval updated to ${interval}`);
        setTimeout(() => setStatus('idle'), 3000);
      } else {
        setStatus('error');
        setMessage('Failed to update backup interval');
      }
    } catch (err) {
      setStatus('error');
      setMessage('Connection error');
    } finally {
      setBackupLoading(false);
    }
  };

  const handleTriggerBackup = async () => {
    setIsSyncing(true);
    try {
      const res = await apiFetch('/api/admin/backup/b2/start', {
        method: 'POST'
      });
      if (res.ok) {
        setStatus('success');
        setMessage('3-Day Backblaze B2 backup process triggered');
        setTimeout(() => setStatus('idle'), 3000);
        fetchBackupStatus();
      } else {
        setStatus('error');
        setMessage('Failed to trigger backup');
        setIsSyncing(false);
      }
    } catch (err) {
      setStatus('error');
      setMessage('Connection error');
      setIsSyncing(false);
    }
  };

  const handleEraseBackups = async () => {
    if (!window.confirm('Are you absolutely sure you want to delete all cloud backups? This will permanently clear your Backblaze B2 storage and cannot be undone.')) {
      return;
    }
    setBackupLoading(true);
    try {
      const res = await apiFetch('/api/admin/backup/b2/clear', {
        method: 'DELETE'
      });
      if (res.ok) {
        setStatus('success');
        setMessage('All cloud backups erased and storage cleared.');
        setTimeout(() => setStatus('idle'), 3000);
        fetchBackupStatus();
      } else {
        setStatus('error');
        setMessage('Failed to erase backups');
      }
    } catch (err) {
      setStatus('error');
      setMessage('Connection error');
    } finally {
      setBackupLoading(false);
    }
  };

  const handleDownloadBackup = async (fileName: string) => {
    try {
      setStatus('loading');
      setMessage(`Downloading ${fileName}...`);
      const res = await apiFetch(`/api/admin/backup/b2/download?fileName=${encodeURIComponent(fileName)}`);
      if (res.ok) {
        const blob = await res.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
        setStatus('success');
        setMessage('Download complete.');
        setTimeout(() => setStatus('idle'), 2000);
      } else {
        setStatus('error');
        setMessage('Failed to download file');
      }
    } catch (err) {
      console.error(err);
      setStatus('error');
      setMessage('Connection error during download');
    }
  };

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setProfileData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileData.password && profileData.password !== profileData.confirmPassword) {
      setStatus('error');
      setMessage('Passwords do not match');
      return;
    }

    setStatus('loading');
    try {
      const response = await apiFetch('/api/system/update-master', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentUser?.id,
          name: profileData.name,
          email: profileData.email,
          password: profileData.password || null
        })
      });

      const data = await response.json();
      if (data.success) {
        setStatus('success');
        setMessage(data.message);
        const updatedUser = { ...currentUser, name: profileData.name, email: profileData.email };
        localStorage.setItem('systemUser', JSON.stringify(updatedUser));
        setCurrentUser(updatedUser);
        setTimeout(() => setStatus('idle'), 3000);
      } else {
        setStatus('error');
        setMessage(data.message || 'Update failed');
      }
    } catch (err) {
      setStatus('error');
      setMessage('Connection error');
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    try {
      const endpoint = newAdmin.role === 'MANAGER' ? '/api/system/managers' : '/api/system/admins';
      const payload = newAdmin.role === 'MANAGER' 
        ? {
            name: newAdmin.name,
            email: newAdmin.email,
            password: newAdmin.password,
            viewOnly: false,
            permissions: ["dashboard", "sale", "customers", "purchases", "inventory", "expense", "reports", "stores", "table", "wallet", "promotions", "feedback"]
          }
        : {
            name: newAdmin.name,
            email: newAdmin.email,
            password: newAdmin.password
          };
      const response = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setStatus('success');
        setMessage(newAdmin.role === 'MANAGER' ? 'New manager added' : 'New administrator added');
        setNewAdmin({ name: '', email: '', password: '', role: 'MASTER' });
        setShowAddModal(false);
        fetchAdmins();
        setTimeout(() => setStatus('idle'), 3000);
      } else {
        setStatus('error');
        setMessage('Failed to add user');
      }
    } catch (err) {
      setStatus('error');
      setMessage('Connection error');
    }
  };

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return 'Never';
    try {
      const date = new Date(dateStr);
      return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
    } catch (e) {
      return dateStr;
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const totalSizeBytes = backupFiles.reduce((acc: number, file: any) => acc + (file.sizeBytes || 0), 0);
  const totalLimitBytes = 10 * 1024 * 1024 * 1024; // 10 GB
  const usedPercentage = Math.min((totalSizeBytes / totalLimitBytes) * 100, 100);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#001828] mb-2">Settings & Security</h1>
          <p className="text-[#64748b]">Manage your account, team, and automated backups</p>
        </div>
        
        <div className="flex bg-gray-100 p-1.5 rounded-2xl w-fit">
          <button 
            onClick={() => setActiveTab('profile')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'profile' ? 'bg-white text-[#001828] shadow-sm' : 'text-[#64748b] hover:text-[#001828]'}`}
          >
            <User size={18} />
            My Account
          </button>
          <button 
            onClick={() => setActiveTab('team')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'team' ? 'bg-white text-[#001828] shadow-sm' : 'text-[#64748b] hover:text-[#001828]'}`}
          >
            <Users size={18} />
            Team Management
          </button>
          <button 
            onClick={() => setActiveTab('backup')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'backup' ? 'bg-white text-[#001828] shadow-sm' : 'text-[#64748b] hover:text-[#001828]'}`}
          >
            <Database size={18} />
            Data Backup
          </button>
          <button 
            onClick={() => setActiveTab('payments')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'payments' ? 'bg-white text-[#001828] shadow-sm' : 'text-[#64748b] hover:text-[#001828]'}`}
          >
            <CreditCard size={18} />
            Payment Gateway
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'profile' && (
          <motion.div 
            key="profile"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Left Card: Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-3xl p-6 border border-[#e2e8f0] shadow-sm text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-[#001828] to-[#6366f1] rounded-full mx-auto mb-4 flex items-center justify-center text-white shadow-xl shadow-indigo-100">
                  <User size={40} />
                </div>
                <h3 className="text-xl font-bold text-[#1e293b]">{currentUser?.name}</h3>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold mt-2 uppercase tracking-wider">
                  <Shield size={12} />
                  {currentUser?.role}
                </div>
                
                <div className="mt-8 pt-8 border-t border-gray-100 text-left">
                  <div className="flex items-center gap-3 text-sm text-[#64748b] mb-4">
                    <Mail size={16} className="text-indigo-500" />
                    <span className="truncate">{currentUser?.email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-[#64748b]">
                    <ShieldCheck size={16} className="text-green-500" />
                    <span>Full System Access</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Card: Form */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-3xl p-8 border border-[#e2e8f0] shadow-sm">
                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-[#64748b] mb-2 uppercase tracking-wide">Display Name</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input disabled={import.meta.env.MODE === 'showcase'} 
                          type="text" 
                          name="name"
                          value={profileData.name}
                          onChange={handleProfileChange}
                          className="w-full bg-gray-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-xl py-3 pl-12 pr-4 outline-none transition-all font-medium"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#64748b] mb-2 uppercase tracking-wide">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input disabled={import.meta.env.MODE === 'showcase'} 
                          type="email" 
                          name="email"
                          value={profileData.email}
                          onChange={handleProfileChange}
                          className="w-full bg-gray-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-xl py-3 pl-12 pr-4 outline-none transition-all font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-gray-100 my-4" />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-[#64748b] mb-2 uppercase tracking-wide">New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input disabled={import.meta.env.MODE === 'showcase'} 
                          type="password" 
                          name="password"
                          value={profileData.password}
                          onChange={handleProfileChange}
                          className="w-full bg-gray-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-xl py-3 pl-12 pr-4 outline-none transition-all font-medium"
                          placeholder="••••••••"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#64748b] mb-2 uppercase tracking-wide">Confirm New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input disabled={import.meta.env.MODE === 'showcase'} 
                          type="password" 
                          name="confirmPassword"
                          value={profileData.confirmPassword}
                          onChange={handleProfileChange}
                          className="w-full bg-gray-50 border border-transparent focus:border-indigo-500 focus:bg-white rounded-xl py-3 pl-12 pr-4 outline-none transition-all font-medium"
                          placeholder="••••••••"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-6 border-t border-gray-50">
                    <div className="flex-1">
                      <AnimatePresence mode="wait">
                        {status === 'success' && (
                          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-green-600 font-bold text-sm">
                            <CheckCircle2 size={16} /> {message}
                          </motion.div>
                        )}
                        {status === 'error' && (
                          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-red-600 font-bold text-sm">
                            <AlertCircle size={16} /> {message}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                    
                    <button type="submit" disabled={import.meta.env.MODE === 'showcase' || status === 'loading'} className="bg-[#001828] text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-opacity-90 transition-all disabled:opacity-50">
                      <Save size={18} /> Save Profile
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'team' && (
          <motion.div 
            key="team"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center bg-white p-6 rounded-3xl border border-[#e2e8f0] shadow-sm">
               <div>
                  <h3 className="text-xl font-bold text-[#001828]">Team Directory</h3>
                  <p className="text-sm text-[#64748b]">Found {admins.length} active system members</p>
               </div>
               <button 
                onClick={() => setShowAddModal(true)}
                className="bg-gradient-to-r from-[#001828] to-[#6366f1] text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-indigo-100 hover:scale-[1.02] transition-all"
               >
                 <UserPlus size={18} />
                 Add Team Member
               </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {admins.map((admin) => (
                <div key={admin.id} className="bg-white p-6 rounded-3xl border border-[#e2e8f0] shadow-sm hover:shadow-md transition-all group">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center text-[#001828] group-hover:bg-[#001828] group-hover:text-white transition-colors">
                      <User size={24} />
                    </div>
                    {admin.id === currentUser?.id && (
                      <span className="text-[10px] bg-green-100 text-green-700 font-black px-2 py-1 rounded-md uppercase">You</span>
                    )}
                  </div>
                  <h4 className="font-bold text-[#1e293b] truncate border-b border-gray-50 pb-2 mb-3">{admin.name}</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#64748b]">
                      <Mail size={14} className="text-indigo-400" />
                      <span className="truncate">{admin.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#64748b]">
                      <ShieldCheck size={14} className="text-green-500" />
                      <span>{admin.role || 'MASTER'} ACCESS</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'backup' && (
          <motion.div
            key="backup"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            {/* Header Description */}
            <div className="bg-gradient-to-r from-[#001828] to-[#1e3a8a] p-8 rounded-3xl text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="z-10 max-w-2xl">
                <div className="flex items-center gap-2.5 mb-3">
                  <span className="p-2 bg-white/10 rounded-xl">
                    <Cloud className="text-cyan-300" size={24} />
                  </span>
                  <span className="text-xs uppercase font-extrabold tracking-widest text-cyan-200">BACKBLAZE B2 OBJECT STORAGE</span>
                </div>
                <h3 className="text-2xl font-black text-[#FFFFFF] mb-2">Cloud Storage Data Backups</h3>
                <p className="text-sm text-cyan-100/90 leading-relaxed">
                 RIT Canteen can take automated backups of your system data and store them securely in your Backblaze B2 cloud bucket. You can also manually trigger a backup at any time, and download archived CSV reports for your records.
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-3">
                <button
                  onClick={handleTriggerBackup}
                  disabled={isSyncing || backupLoading}
                  className="bg-white text-[#001828] px-6 py-3.5 rounded-xl font-bold flex items-center gap-2 hover:bg-cyan-50 active:scale-95 transition-all shadow-md disabled:opacity-50"
                >
                  {isSyncing ? (
                    <>
                      <RefreshCw size={18} className="animate-spin text-[#001828]" />
                      Backing Up...
                    </>
                  ) : (
                    <>
                      <Play size={18} fill="#001828" className="text-[#001828]" />
                      Backup Now
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-[#e2e8f0] shadow-sm">
                <p className="text-xs font-bold text-[#64748b] mb-1.5 uppercase tracking-wide">Backup Status</p>
                <div className="flex items-center gap-2.5">
                  <span className={`w-3 h-3 rounded-full ${isSyncing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
                  <span className="text-lg font-black text-[#1e293b]">
                    {isSyncing ? 'Creating Backup' : 'Active & Secured'}
                  </span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-[#e2e8f0] shadow-sm">
                <p className="text-xs font-bold text-[#64748b] mb-1.5 uppercase tracking-wide">Schedule Interval</p>
                <div className="flex items-center gap-2">
                  <Calendar className="text-indigo-600" size={18} />
                  <span className="text-lg font-black text-[#1e293b]">
                    {backupConfig?.backupInterval || '3DAYS'}
                  </span>
                </div>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-[#e2e8f0] shadow-sm">
                <p className="text-xs font-bold text-[#64748b] mb-1.5 uppercase tracking-wide">Last Executed</p>
                <span className="text-sm font-bold text-[#1e293b]">
                  {formatDateTime(backupConfig?.lastBackupTime)}
                </span>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-[#e2e8f0] shadow-sm flex flex-col justify-between">
                <div>
                  <p className="text-xs font-bold text-[#64748b] mb-1.5 uppercase tracking-wide">Cloud Storage Space</p>
                  <div className="flex items-baseline justify-between mb-2">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-indigo-600">
                        {formatBytes(totalSizeBytes)}
                      </span>
                      <span className="text-xs text-[#64748b] font-semibold">/ 10 GB</span>
                    </div>
                    <span className="text-xs font-bold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded">
                      {backupFiles.length} files
                    </span>
                  </div>
                  {/* Progress Line */}
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-2">
                    <div 
                      className="bg-indigo-600 h-full rounded-full transition-all duration-500" 
                      style={{ width: `${Math.max(usedPercentage, 0.5)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold text-[#64748b]">
                    <span>{usedPercentage.toFixed(4)}% Filled</span>
                    <span>{formatBytes(Math.max(totalLimitBytes - totalSizeBytes, 0))} Available</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Read-Only Backups File Explorer */}
            <div className="bg-white rounded-3xl border border-[#e2e8f0] shadow-sm overflow-hidden p-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h4 className="text-xl font-black text-[#001828] flex items-center gap-2">
                    <HardDrive size={22} className="text-indigo-600" />
                    Available Cloud Backups (Read-Only)
                  </h4>
                  <p className="text-xs text-[#64748b] mt-0.5">
                    Browse and download archived CSV reports stored in your Backblaze B2 bucket.
                  </p>
                </div>
                <button 
                  onClick={() => fetchBackupStatus()}
                  disabled={listLoading}
                  className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-[#001828] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all w-fit"
                >
                  <RefreshCw size={14} className={listLoading ? 'animate-spin' : ''} /> Refresh List
                </button>
              </div>

              {listLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <RefreshCw className="animate-spin text-indigo-600" size={32} />
                  <p className="text-sm font-bold text-[#64748b]">Loading backups from cloud...</p>
                </div>
              ) : backupFiles.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                  <FileText className="mx-auto text-gray-300 mb-2" size={40} />
                  <p className="text-sm font-bold text-[#64748b]">No cloud backup files found in bucket</p>
                  <p className="text-xs text-gray-400 mt-1">Click 'Backup Now' above to generate your first 3-day backup.</p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-gray-100 rounded-2xl">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-gray-50/80 border-b border-gray-100 text-[11px] font-black text-[#64748b] uppercase tracking-wider">
                        <th className="py-3.5 px-6">File Name</th>
                        <th className="py-3.5 px-4">Category</th>
                        <th className="py-3.5 px-4">Date Uploaded</th>
                        <th className="py-3.5 px-4">Size</th>
                        <th className="py-3.5 px-6 text-right">Download (Read-Only)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {backupFiles.map((file) => (
                        <tr key={file.fileId || file.fileName} className="hover:bg-indigo-50/30 transition-colors group">
                          <td className="py-4 px-6 font-bold text-[#1e293b]">
                            <div className="flex items-center gap-2.5">
                              <FileSpreadsheet className="text-indigo-500 shrink-0" size={18} />
                              <span className="truncate max-w-xs">{file.fileName}</span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              file.type === 'System Backup' ? 'bg-indigo-50 text-indigo-700' :
                              file.type === 'User Wallets' ? 'bg-blue-50 text-blue-700' :
                              file.type === 'Token Transactions' ? 'bg-emerald-50 text-emerald-700' :
                              file.type === 'Canteen Orders' ? 'bg-cyan-50 text-cyan-700' :
                              file.type === 'Counter Orders' ? 'bg-sky-50 text-sky-700' :
                              file.type === 'Food Menu' ? 'bg-amber-50 text-amber-700' :
                              file.type === 'Stalls' ? 'bg-orange-50 text-orange-700' :
                              file.type === 'Terminals' ? 'bg-purple-50 text-purple-700' :
                              'bg-gray-50 text-gray-700'
                            }`}>
                              {file.type || 'Data Dump'}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-xs font-medium text-[#64748b]">
                            {file.uploadTimestamp ? new Date(file.uploadTimestamp).toLocaleString('en-IN') : 'N/A'}
                          </td>
                          <td className="py-4 px-4 text-xs font-bold text-[#1e293b]">
                            {file.sizeBytes ? `${(file.sizeBytes / 1024).toFixed(1)} KB` : 'N/A'}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              onClick={() => handleDownloadBackup(file.fileName)}
                              className="inline-flex items-center gap-1.5 bg-[#001828] hover:bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95"
                            >
                              <Download size={14} /> {file.fileName.endsWith('.zip') ? 'Download ZIP' : 'Download CSV'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Interval Selection */}
            <div className="bg-white p-8 rounded-3xl border border-[#e2e8f0] shadow-sm space-y-6">
              <div>
                <h4 className="text-lg font-extrabold text-[#001828] mb-1">Backup Schedule Interval</h4>
                <p className="text-xs text-[#64748b]">Select the frequency of automated Backblaze B2 executions.</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {['3DAYS', 'WEEKLY', 'MONTHLY', 'OFF'].map((interval) => {
                  const isActive = (backupConfig?.backupInterval || '3DAYS') === interval;
                  return (
                    <button
                      key={interval}
                      onClick={() => handleUpdateInterval(interval)}
                      disabled={backupLoading}
                      className={`p-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 font-bold text-sm transition-all ${
                        isActive
                          ? 'border-indigo-600 bg-indigo-50/40 text-indigo-700'
                          : 'border-gray-100 hover:border-gray-200 text-[#64748b] hover:text-indigo-600'
                      }`}
                    >
                      <Calendar size={20} className={isActive ? 'text-indigo-600' : 'text-gray-400'} />
                      {interval === '3DAYS' ? 'Every 3 Days' : interval}
                    </button>
                  );
                })}
              </div>

              <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 text-xs text-[#64748b] leading-relaxed flex items-center justify-between">
                <div>
                  <strong>Read-Only Compliance:</strong> Backups downloaded from this interface are read-only downloads. No individual files can be modified or deleted from this web dashboard.
                </div>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="bg-red-50/50 rounded-3xl border border-red-100 p-8 space-y-6">
              <div>
                <h4 className="text-lg font-extrabold text-red-950 flex items-center gap-2">
                  <ShieldAlert className="text-red-600" size={22} />
                  Danger Zone
                </h4>
                <p className="text-xs text-red-700 mt-0.5">
                  Irreversible actions. Please proceed with caution.
                </p>
              </div>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-red-100/80 shadow-sm">
                <div>
                  <p className="text-sm font-bold text-red-950">Erase All Cloud Backups</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Permanently delete all CSV backups stored in Backblaze B2. This will free up all storage and cannot be undone.
                  </p>
                </div>
                <button
                  onClick={handleEraseBackups}
                  disabled={backupLoading || isSyncing}
                  className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-5 py-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all w-fit shrink-0 shadow-sm"
                >
                  Erase Storage
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'payments' && (
          <motion.div
            key="payments"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Main Toggle Card */}
            <div className="bg-white rounded-3xl p-8 border border-[#e2e8f0] shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-gray-100">
                <div className="flex items-start gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                    gatewayStatus?.testMode
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {gatewayStatus?.testMode ? <FlaskConical size={26} /> : <Radio size={26} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="text-xl font-black text-[#001828]">Razorpay Payment Gateway</h3>
                      {gatewayStatus && (
                        <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                          gatewayStatus.testMode
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {gatewayStatus.testMode ? 'TEST MODE ACTIVE' : 'LIVE PRODUCTION'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#64748b] mt-1">
                      Toggle between Razorpay Test (sandbox) and Live (production) API keys. Changes apply immediately without restarting the server.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={fetchGatewayStatus}
                    disabled={gatewayLoading || gatewaySaving}
                    className="p-2.5 rounded-xl border border-gray-200 text-gray-500 hover:text-[#001828] hover:bg-gray-50 transition-all disabled:opacity-50"
                    title="Refresh gateway status"
                  >
                    <RefreshCw size={18} className={gatewayLoading ? 'animate-spin' : ''} />
                  </button>

                  <div className="flex items-center gap-3 bg-gray-50 px-4 py-2.5 rounded-2xl border border-gray-200">
                    <span className="text-xs font-black uppercase tracking-wider text-[#001828]">
                      Test Mode
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(gatewayStatus?.testMode)}
                      aria-label="Enable Razorpay Test Mode"
                      disabled={import.meta.env.MODE === 'showcase' || gatewayLoading || gatewaySaving || !gatewayStatus}
                      onClick={handleToggleTestMode}
                      className={`relative inline-flex h-7 w-13 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 ${
                        gatewayStatus?.testMode ? 'bg-amber-500' : 'bg-emerald-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                          gatewayStatus?.testMode ? 'translate-x-7' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Status feedback */}
              <AnimatePresence mode="wait">
                {status !== 'idle' && message && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`mt-5 p-4 rounded-2xl flex items-center gap-3 text-sm font-bold ${
                      status === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {status === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                    <span>{message}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Environment Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div className={`rounded-2xl p-6 border-2 transition-all ${
                  gatewayStatus?.testMode
                    ? 'border-amber-400 bg-amber-50/40'
                    : 'border-gray-100 bg-gray-50/60'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FlaskConical size={18} className="text-amber-600" />
                      <h4 className="font-bold text-[#001828]">Test Environment</h4>
                    </div>
                    {gatewayStatus?.testMode ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-500 text-white uppercase tracking-wider">
                        Active
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-200 text-gray-600 uppercase tracking-wider">
                        Standby
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748b] mb-4">
                    Uses sandbox credentials for testing checkout flows without charging real money.
                  </p>
                  <div className="bg-white rounded-xl p-3 border border-gray-200/80 flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-500 uppercase">Key ID</span>
                    <code className="text-xs font-mono font-bold text-[#001828]">
                      {gatewayStatus?.testKeyId || 'Not configured'}
                    </code>
                  </div>
                </div>

                <div className={`rounded-2xl p-6 border-2 transition-all ${
                  gatewayStatus && !gatewayStatus.testMode
                    ? 'border-emerald-500 bg-emerald-50/40'
                    : 'border-gray-100 bg-gray-50/60'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={18} className="text-emerald-600" />
                      <h4 className="font-bold text-[#001828]">Live Production</h4>
                    </div>
                    {gatewayStatus && !gatewayStatus.testMode ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-600 text-white uppercase tracking-wider">
                        Active
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-200 text-gray-600 uppercase tracking-wider">
                        Standby
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748b] mb-4">
                    Uses production credentials to process real customer UPI, card, and netbanking payments.
                  </p>
                  <div className="bg-white rounded-xl p-3 border border-gray-200/80 flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-500 uppercase">Key ID</span>
                    <code className="text-xs font-mono font-bold text-[#001828]">
                      {gatewayStatus?.liveKeyId || 'Not configured'}
                    </code>
                  </div>
                </div>
              </div>

              {/* Footer metadata */}
              <div className="mt-6 pt-5 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748b]">
                <div className="flex items-center gap-2">
                  <Key size={14} className="text-indigo-500" />
                  <span>
                    In-flight payment sessions automatically verify against the mode they were created in.
                  </span>
                </div>
                {gatewayStatus?.updatedBy && (
                  <span className="font-medium">
                    Last updated by <strong>{gatewayStatus.updatedBy}</strong>
                    {gatewayStatus.updatedAt ? ` on ${new Date(gatewayStatus.updatedAt).toLocaleString()}` : ''}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Admin Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAddModal(false)} className="absolute inset-0 bg-[#001828]/20 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white w-full max-w-md rounded-[32px] overflow-hidden shadow-2xl relative z-10">
              <div className="bg-[#001828] p-6 text-white text-center">
                 <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <UserPlus size={32} />
                 </div>
                 <h3 className="text-xl font-bold">New Team Member</h3>
                 <p className="text-sm text-indigo-200">Grant system access to a team member</p>
              </div>
              <form onSubmit={handleAddAdmin} className="p-8 space-y-5">
                 <div>
                    <label className="block text-xs font-black text-[#64748b] mb-2 uppercase tracking-widest">Role</label>
                    <select
                      value={newAdmin.role}
                      onChange={(e) => setNewAdmin({...newAdmin, role: e.target.value})}
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 outline-none focus:border-indigo-500 transition-all font-semibold text-sm text-[#1e293b] appearance-none"
                    >
                      <option value="MASTER">Administrator (Full Access)</option>
                      <option value="MANAGER">Manager (Counter & Management Access)</option>
                    </select>
                 </div>
                 <div>
                    <label className="block text-xs font-black text-[#64748b] mb-2 uppercase tracking-widest">Full Name</label>
                    <input disabled={import.meta.env.MODE === 'showcase'} 
                      required
                      type="text" 
                      value={newAdmin.name}
                      onChange={(e) => setNewAdmin({...newAdmin, name: e.target.value})}
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 outline-none focus:border-indigo-500 transition-all font-medium"
                      placeholder="e.g. John Doe"
                    />
                 </div>
                 <div>
                    <label className="block text-xs font-black text-[#64748b] mb-2 uppercase tracking-widest">Login Email</label>
                    <input disabled={import.meta.env.MODE === 'showcase'} 
                      required
                      type="email" 
                      value={newAdmin.email}
                      onChange={(e) => setNewAdmin({...newAdmin, email: e.target.value})}
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 outline-none focus:border-indigo-500 transition-all font-medium"
                      placeholder="john@example.com"
                    />
                 </div>
                 <div>
                    <label className="block text-xs font-black text-[#64748b] mb-2 uppercase tracking-widest">Initial Password</label>
                    <input disabled={import.meta.env.MODE === 'showcase'} 
                      required
                      type="password" 
                      value={newAdmin.password}
                      onChange={(e) => setNewAdmin({...newAdmin, password: e.target.value})}
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl py-3 px-4 outline-none focus:border-indigo-500 transition-all font-medium"
                      placeholder="••••••••"
                    />
                 </div>
                 
                 {newAdmin.role === 'MASTER' ? (
                   <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl flex gap-3 text-amber-700">
                      <ShieldAlert size={20} className="shrink-0" />
                      <p className="text-[10px] leading-relaxed font-bold">
                         CRITICAL: This user will have full MASTER privileges. They can manage sales, tokens, and other administrators.
                      </p>
                   </div>
                 ) : (
                   <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl flex gap-3 text-indigo-700">
                      <ShieldCheck size={20} className="shrink-0" />
                      <p className="text-[10px] leading-relaxed font-bold">
                         INFO: This user will have MANAGER privileges. They will have access to the Counter Dashboard and other management tasks.
                      </p>
                   </div>
                 )}

                 <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 rounded-xl font-bold text-gray-500 hover:bg-gray-50 transition-all">Cancel</button>
                    <button type="submit" disabled={import.meta.env.MODE === 'showcase' || status === 'loading'} className="flex-1 bg-[#001828] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all disabled:opacity-50">
                       {status === 'loading' ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Create User <ArrowRight size={16} /></>}
                    </button>
                 </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Settings;
