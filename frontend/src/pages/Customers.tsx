import { apiFetch } from '../api';
import { WALLET_ENABLED } from '../config/features';
import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { 
  Search, User, Phone, Tag, ChevronRight, UserCheck, UserMinus, 
  MoreVertical, LayoutGrid, List, Edit2, Trash2, Shield, X, 
  Eye, EyeOff, Loader2, AlertCircle, CheckCircle, CircleDollarSign,
  Coins, Plus, ArrowRight, CreditCard, Banknote, QrCode, Sparkles,
  ShoppingBag, Clock, RefreshCw
} from 'lucide-react';
import Pagination from '../components/Pagination';

interface UserDto {
  id: number;
  mobileNumber: string;
  name: string;
  loggedIn: boolean;
  isSuspended: boolean;
  ritzTokenBalance: number;
  membership?: string;
}

interface OrderItemDto {
  id?: number;
  productId?: number;
  productName: string;
  quantity: number;
  price: number;
  parcel?: boolean;
  isParcel?: boolean;
}

interface CustomerOrderDto {
  id: number;
  orderNumber: string;
  displayOrderId?: string;
  totalAmount: number;
  status: string;
  paymentMethod?: string;
  razorpayPaymentId?: string;
  orderType?: string;
  createdAt: string;
  items?: OrderItemDto[];
}

const Customers: React.FC = () => {
  const [users, setUsers] = useState<UserDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Pagination States
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  
  // Edit Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [editForm, setEditForm] = useState({ name: '', mobileNumber: '', pin: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  
  // Deposit Modal State
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositUser, setDepositUser] = useState<UserDto | null>(null);
  const [depositAmount, setDepositAmount] = useState<string>('100');

  // Order History Sidebar State
  const [showOrderHistory, setShowOrderHistory] = useState(false);
  const [historyUser, setHistoryUser] = useState<UserDto | null>(null);
  const [customerOrders, setCustomerOrders] = useState<CustomerOrderDto[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'PAID' | 'COMPLETED' | 'CANCELLED'>('ALL');

  const fetchCustomerOrders = async (targetUser: UserDto) => {
    setIsLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await apiFetch(`/api/orders/user/${targetUser.id}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch orders (HTTP ${res.status})`);
      }
      const data = await res.json();
      setCustomerOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Unable to load order history');
      setCustomerOrders([]);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  const handleViewOrderHistory = (targetUser: UserDto) => {
    setOpenMenuId(null);
    setHistoryUser(targetUser);
    setOrderStatusFilter('ALL');
    setShowOrderHistory(true);
    fetchCustomerOrders(targetUser);
  };
  const [depositMethod, setDepositMethod] = useState<'CASH' | 'UPI' | 'CARD' | 'ADMIN'>('CASH');
  const [depositNote, setDepositNote] = useState<string>('Counter Cash Deposit');
  const [customRef, setCustomRef] = useState<string>('');
  const [isDepositing, setIsDepositing] = useState(false);
  const [depositError, setDepositError] = useState<string | null>(null);
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  
  // Notification State
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  
  // Action Menu State
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    setCurrentPage(0);
  }, [debouncedSearchTerm]);

  useEffect(() => {
    fetchUsers();
  }, [currentPage, pageSize, debouncedSearchTerm]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const host = window.location.hostname;
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('size', pageSize.toString());
      if (debouncedSearchTerm) {
        params.append('search', debouncedSearchTerm);
      }

      const response = await apiFetch(`http://${host}:8080/api/auth/users?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        if (data && data.content) {
          // Normalize the data (backend sends 'suspended', frontend expects 'isSuspended')
          const normalizedUsers = data.content.map((u: any) => ({
            ...u,
            isSuspended: u.isSuspended !== undefined ? u.isSuspended : u.suspended,
            loggedIn: u.loggedIn !== undefined ? u.loggedIn : u.isLoggedIn
          }));
          setUsers(normalizedUsers);
          setTotalElements(data.totalElements);
        } else {
          setUsers([]);
          setTotalElements(0);
        }
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const showNotification = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const generateRefId = (method: string) => {
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `DEP-${method}-${randomSuffix}`;
  };

  const handleDepositClick = (user: UserDto) => {
    setDepositUser(user);
    setDepositAmount('100');
    setDepositMethod('CASH');
    setDepositNote('Counter Cash Deposit');
    setCustomRef(generateRefId('CASH'));
    setDepositError(null);
    setCustomerSearchTerm('');
    setShowDepositModal(true);
    setOpenMenuId(null);
  };

  const handleOpenGeneralDeposit = () => {
    setDepositUser(null);
    setDepositAmount('100');
    setDepositMethod('CASH');
    setDepositNote('Counter Cash Deposit');
    setCustomRef(generateRefId('CASH'));
    setDepositError(null);
    setCustomerSearchTerm('');
    setShowDepositModal(true);
  };

  const handleMethodChange = (method: 'CASH' | 'UPI' | 'CARD' | 'ADMIN') => {
    setDepositMethod(method);
    setCustomRef(generateRefId(method));
    if (method === 'CASH') setDepositNote('Counter Cash Deposit');
    else if (method === 'UPI') setDepositNote('Counter UPI / QR Deposit');
    else if (method === 'CARD') setDepositNote('Counter Card Deposit');
    else if (method === 'ADMIN') setDepositNote('Admin Promotional / Adjustment Credit');
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositUser) {
      setDepositError('Please select a customer to deposit tokens.');
      return;
    }

    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt < 1) {
      setDepositError('Please enter a valid deposit amount (minimum 1 token).');
      return;
    }
    if (amt > 50000) {
      setDepositError('Single transaction limit is 50,000 tokens.');
      return;
    }

    setIsDepositing(true);
    setDepositError(null);

    try {
      const response = await apiFetch('/api/wallet/topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: depositUser.id,
          amount: amt,
          referenceId: customRef.trim() || generateRefId(depositMethod),
          note: depositNote.trim() || `${depositMethod} Deposit`,
          paymentMethod: depositMethod
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        const finalBalance = data.newBalance !== undefined 
          ? Number(data.newBalance) 
          : (depositUser.ritzTokenBalance || 0) + amt;

        // Instant optimistic state update
        setUsers(prev => prev.map(u => u.id === depositUser.id ? { ...u, ritzTokenBalance: finalBalance } : u));

        showNotification(
          `Successfully deposited ₹${amt.toLocaleString()} to ${depositUser.name}. New Balance: ₹${finalBalance.toLocaleString()}`,
          'success'
        );
        setShowDepositModal(false);
        setDepositUser(null);
        setDepositAmount('100');

        // Background sync to ensure all data across pages is up-to-date
        fetchUsers();
      } else {
        setDepositError(data.error || data.message || 'Failed to deposit tokens. Please try again.');
      }
    } catch (err: any) {
      console.error('Error depositing tokens:', err);
      setDepositError(err.message || 'Connection error while communicating with server.');
    } finally {
      setIsDepositing(false);
    }
  };

  const handleEditClick = (user: UserDto) => {
    setEditingUser(user);
    setEditForm({ name: user.name, mobileNumber: user.mobileNumber, pin: '' });
    setShowEditModal(true);
    setOpenMenuId(null);
    setErrors({});
    setShowPin(false);
  };

  const handleDeleteClick = async (user: UserDto) => {
    if (!window.confirm(`Are you sure you want to permanently delete ${user.name}? This action cannot be undone.`)) return;
    
    try {
      const host = window.location.hostname;
      const response = await apiFetch(`http://${host}:8080/api/auth/users/${user.id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        showNotification(`${user.name} deleted successfully`, 'success');
        fetchUsers();
        setOpenMenuId(null);
      } else {
        showNotification('Failed to delete user', 'error');
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      showNotification('Error connecting to server', 'error');
    }
  };

  const handleSuspendToggle = async (user: UserDto) => {
    try {
      const host = window.location.hostname;
      const response = await apiFetch(`http://${host}:8080/api/auth/users/${user.id}/suspend`, {
        method: 'PATCH',
      });
      if (response.ok) {
        showNotification(`${user.name} ${user.isSuspended ? 'unsuspended' : 'suspended'} successfully`, 'success');
        fetchUsers();
        setOpenMenuId(null);
      } else {
        showNotification('Failed to update suspension status', 'error');
      }
    } catch (error) {
      console.error('Error toggling suspension:', error);
      showNotification('Error connecting to server', 'error');
    }
  };

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    if (!editForm.name.trim()) newErrors.name = 'Full Name is required';
    
    if (!/^[0-9]{10}$/.test(editForm.mobileNumber)) {
      newErrors.mobileNumber = 'Mobile number must be exactly 10 digits';
    }
    
    if (editForm.pin && !/^[0-9]{6}$/.test(editForm.pin)) {
      newErrors.pin = 'PIN must be exactly 6 digits';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!validateForm()) return;
    
    setIsSaving(true);
    try {
      const host = window.location.hostname;
      const response = await apiFetch(`http://${host}:8080/api/auth/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      
      if (response.ok) {
        showNotification('Customer profile updated successfully', 'success');
        setShowEditModal(false);
        fetchUsers();
      } else {
        const error = await response.json();
        showNotification(error.message || 'Failed to update user', 'error');
      }
    } catch (error) {
      console.error('Error updating user:', error);
      showNotification('Connection error, try again later', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const getInitials = (name: string) => {
    if (!name) return '??';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <>
      {/* Toast Notification - Moved outside animation trapping */}
      {toast && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[200] animate-in fade-in slide-in-from-top-4 duration-300">
          <div className={`px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border ${
            toast.type === 'success' 
              ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
              : 'bg-red-50 border-red-100 text-red-800'
          }`}>
            {toast.type === 'success' ? <CheckCircle size={20} className="text-emerald-500" /> : <AlertCircle size={20} className="text-red-500" />}
            <span className="text-sm font-bold">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Animated Container */}
      <div className="flex flex-col h-full bg-[#f8fafc] p-8 gap-8 overflow-y-auto animate-slideUp font-inter relative">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 max-w-[1600px]">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-[#001828] rounded-xl flex items-center justify-center shadow-lg shadow-[#001828]/20">
              <User className="text-white w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1e293b]">Customer Management</h1>
              <p className="text-sm text-[#64748b]">View and manage customers registered through the ordering site</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {WALLET_ENABLED && (
              <button
                onClick={handleOpenGeneralDeposit}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm shadow-emerald-600/20 transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                title="Deposit tokens to any customer"
              >
                <Coins size={17} />
                <span>Deposit Tokens</span>
              </button>
            )}

            <div className="relative group min-w-[300px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] group-focus-within:text-[#001828] transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search customers..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-[#e2e8f0] rounded-xl text-sm focus:outline-none focus:border-[#001828]/30 transition-all shadow-sm"
              />
            </div>
            
            <div className="flex p-1 bg-white border border-[#e2e8f0] rounded-xl shadow-sm">
              <button 
                className={`p-1.5 rounded-lg transition-all ${viewMode === 'table' ? 'bg-[#001828] text-white' : 'text-[#64748b] hover:bg-gray-50'}`}
                onClick={() => setViewMode('table')}
              >
                <List size={20} />
              </button>
              <button 
                className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-[#001828] text-white' : 'text-[#64748b] hover:bg-gray-50'}`}
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-[1600px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 bg-white rounded-xl border border-[#e2e8f0] shadow-sm">
              <div className="w-10 h-10 border-4 border-[#001828]/10 border-t-[#001828] rounded-full animate-spin"></div>
              <p className="mt-4 text-[#64748b] font-medium text-sm">Loading customer base...</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-[#e2e8f0] shadow-sm">
              {viewMode === 'table' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50/50 border-b border-[#e2e8f0]">
                        <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Customer Info</th>
                        <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Contact Info</th>
                        <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Membership</th>
                        {WALLET_ENABLED && (
                          <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Wallet Balance</th>
                        )}
                        <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {users.length > 0 ? (
                        users.map((user) => (
                          <tr key={user.id} className="hover:bg-gray-50/50 transition-all">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-[#001828] rounded-lg flex items-center justify-center text-white font-bold text-sm">
                                  {getInitials(user.name)}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-[#1e293b]">{user.name}</p>
                                  <p className="text-[11px] text-[#64748b]">ID: {user.id.toString().padStart(4, '0')}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2 text-sm text-[#1e293b] font-medium">
                                <Phone size={14} className="text-[#94a3b8]" />
                                <span>{user.mobileNumber}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                                user.membership === 'RIT Student'
                                  ? 'bg-green-50 text-green-700 border border-green-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                                {user.membership === 'RIT Student' ? 'RIT User' : (user.membership || 'Guest Visitor')}
                              </span>
                            </td>
                            {WALLET_ENABLED && (
                              <td className="px-6 py-4">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 shadow-xs">
                                      <CircleDollarSign size={16} />
                                    </div>
                                    <span className="text-sm font-black text-[#001828]">
                                      ₹{user.ritzTokenBalance?.toLocaleString() || '0'}
                                    </span>
                                  </div>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDepositClick(user);
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-200 hover:border-emerald-600 rounded-lg transition-all shadow-xs cursor-pointer group whitespace-nowrap"
                                    title={`Deposit tokens to ${user.name}`}
                                  >
                                    <Plus size={13} className="text-emerald-600 group-hover:text-white transition-colors" />
                                    <span>Deposit</span>
                                  </button>
                                </div>
                              </td>
                            )}
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                                user.isSuspended
                                  ? 'bg-red-100 text-red-700'
                                  : user.loggedIn 
                                    ? 'bg-green-100 text-green-700' 
                                    : 'bg-gray-100 text-gray-600'
                              }`}>
                                <div className={`w-1.5 h-1.5 rounded-full ${user.isSuspended ? 'bg-red-500' : user.loggedIn ? 'bg-green-500' : 'bg-gray-400'}`} />
                                {user.isSuspended ? 'Suspended' : user.loggedIn ? 'Active Now' : 'Offline'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right relative">
                              <button onClick={() => setOpenMenuId(openMenuId === user.id ? null : user.id)} className="p-1.5 text-[#94a3b8] hover:text-[#001828] rounded-lg transition-colors cursor-pointer">
                                <MoreVertical size={18} />
                              </button>
                              
                              {openMenuId === user.id && (
                                <div className="absolute right-6 top-10 w-60 bg-white rounded-xl shadow-2xl border border-[#e2e8f0] z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                                  <button onClick={() => handleViewOrderHistory(user)} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-blue-50 text-[#0e3266] font-bold border-b border-[#f1f5f9] transition-colors cursor-pointer">
                                    <ShoppingBag size={16} /> View Customer's Order History
                                  </button>
                                  {WALLET_ENABLED && (
                                    <button onClick={() => handleDepositClick(user)} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-emerald-50 text-emerald-700 font-bold border-b border-[#f1f5f9] transition-colors cursor-pointer">
                                      <Coins size={16} className="text-emerald-600" /> Deposit Tokens
                                    </button>
                                  )}
                                  <button onClick={() => handleEditClick(user)} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50 text-[#475569] font-medium border-b border-[#f1f5f9] cursor-pointer">
                                    <Edit2 size={16} /> Edit User
                                  </button>
                                  <button onClick={() => handleSuspendToggle(user)} className={`w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50 font-medium border-b border-[#f1f5f9] cursor-pointer ${user.isSuspended ? 'text-amber-600' : 'text-red-500'}`}>
                                    {user.isSuspended ? <UserCheck size={16} /> : <UserMinus size={16} />}
                                    {user.isSuspended ? 'Unsuspend User' : 'Suspend User'}
                                  </button>
                                  <button onClick={() => handleDeleteClick(user)} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50 text-red-600 font-medium font-bold cursor-pointer">
                                    <Trash2 size={16} /> Delete User
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={WALLET_ENABLED ? 6 : 5} className="px-6 py-12 text-center text-[#64748b]">
                            <div className="flex flex-col items-center justify-center">
                              <User size={40} className="mb-2 opacity-20" />
                              <p className="font-medium">No customers found</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
                  {users.map(user => (
                    <div key={user.id} className="group relative p-6 bg-white border border-[#e2e8f0] rounded-xl flex flex-col items-center text-center transition-all hover:shadow-lg hover:-translate-y-1">
                      <div className="absolute top-4 right-4">
                        <button onClick={() => setOpenMenuId(openMenuId === user.id ? null : user.id)} className="p-1.5 text-[#94a3b8] hover:text-[#001828] rounded-lg">
                          <MoreVertical size={18} />
                        </button>
                        {openMenuId === user.id && (
                          <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-2xl border border-[#e2e8f0] z-50 overflow-hidden text-left">
                            <button onClick={() => handleViewOrderHistory(user)} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-blue-50 text-[#0e3266] font-bold border-b border-[#f1f5f9] transition-colors cursor-pointer">
                              <ShoppingBag size={16} /> View Customer's Order History
                            </button>
                            {WALLET_ENABLED && (
                              <button onClick={() => handleDepositClick(user)} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-emerald-50 text-emerald-700 font-bold border-b border-[#f1f5f9] transition-colors cursor-pointer">
                                <Coins size={16} className="text-emerald-600" /> Deposit Tokens
                              </button>
                            )}
                            <button onClick={() => handleEditClick(user)} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50 text-[#475569] font-medium border-b border-[#f1f5f9] cursor-pointer">
                              <Edit2 size={16} /> Edit Profile
                            </button>
                            <button onClick={() => handleSuspendToggle(user)} className={`w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50 font-medium border-b border-[#f1f5f9] cursor-pointer ${user.isSuspended ? 'text-amber-600' : 'text-red-500'}`}>
                              {user.isSuspended ? <UserCheck size={16} /> : <UserMinus size={16} />}
                              {user.isSuspended ? 'Unsuspend' : 'Suspend'}
                            </button>
                            <button onClick={() => handleDeleteClick(user)} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50 text-red-600 font-medium cursor-pointer">
                              <Trash2 size={16} /> Delete
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="relative mb-4">
                        <div className="w-20 h-20 bg-[#001828] rounded-2xl flex items-center justify-center text-2xl font-bold text-white shadow-lg shadow-[#001828]/20">
                          {getInitials(user.name)}
                        </div>
                        <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-4 border-white shadow-sm ${user.loggedIn ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                      </div>
                      
                      <h3 className="text-lg font-bold text-[#1e293b] mb-0.5">{user.name}</h3>
                      <p className="text-sm text-[#64748b] font-medium mb-4">{user.mobileNumber}</p>
                      
                      <div className="flex items-center gap-2 mb-6">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-lg border uppercase tracking-wider ${
                          user.membership === 'RIT Student'
                            ? 'bg-blue-50 text-blue-600 border-blue-100'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {user.membership === 'RIT Student' ? 'RIT STUDENT' : (user.membership ? user.membership.toUpperCase() : 'GUEST VISITOR')}
                        </span>
                        {user.isSuspended && (
                          <span className="px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-bold rounded-lg border border-red-100 uppercase tracking-wider">
                            SUSPENDED
                          </span>
                        )}
                        {WALLET_ENABLED && (
                          <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[11px] font-black rounded-lg border border-emerald-200 uppercase tracking-wider flex items-center gap-1">
                            <CircleDollarSign size={12} className="text-emerald-600" />
                            ₹{user.ritzTokenBalance?.toLocaleString() || '0'}
                          </span>
                        )}
                      </div>
                      
                      <div className={`grid ${WALLET_ENABLED ? 'grid-cols-2' : 'grid-cols-1'} gap-2 w-full mt-auto`}>
                        {WALLET_ENABLED && (
                          <button 
                            onClick={() => handleDepositClick(user)} 
                            className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer"
                          >
                            <Plus size={15} /> Deposit
                          </button>
                        )}
                        <button 
                          onClick={() => handleEditClick(user)} 
                          className="py-2.5 px-3 bg-gray-50 border border-[#e2e8f0] text-[#1e293b] hover:bg-[#001828] hover:text-white rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer"
                        >
                          <Edit2 size={15} /> Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Pagination 
                currentPage={currentPage}
                pageSize={pageSize}
                totalElements={totalElements}
                onPageChange={setCurrentPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(0);
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Edit User Modal - Positioned absolutely relative to viewport */}
      {showEditModal && (
        <div className="fixed inset-0 bg-[#001828]/20 backdrop-blur-sm z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-300 my-auto">
            <div className="px-10 py-8 border-b border-[#e2e8f0] flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#001828]/5 rounded-xl flex items-center justify-center text-[#001828]">
                  <Edit2 size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-[#1e293b]">Edit Customer</h2>
                  <p className="text-sm text-[#64748b]">Update account details and security credentials</p>
                </div>
              </div>
              <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                <X size={24} className="text-[#64748b]" />
              </button>
            </div>
            
            <form onSubmit={handleUpdateSubmit} className="p-10 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="block text-[11px] uppercase font-black text-[#64748b] mb-2.5 tracking-widest ml-1">Full Name</label>
                  <div className="relative">
                    <User size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                    <input 
                      required
                      type="text" 
                      value={editForm.name}
                      onChange={(e) => {
                        setEditForm({...editForm, name: e.target.value});
                        if (errors.name) setErrors({...errors, name: ''});
                      }}
                      className={`w-full pl-12 pr-4 py-4 bg-slate-50 border rounded-2xl text-base font-bold focus:ring-4 focus:ring-[#001828]/5 focus:border-[#001828] transition-all outline-none ${
                        errors.name ? 'border-red-500 ring-4 ring-red-500/5' : 'border-[#e2e8f0]'
                      }`}
                      placeholder="e.g. John Doe"
                    />
                  </div>
                  {errors.name && <p className="text-xs text-red-500 mt-2 font-bold flex items-center gap-1 ml-1"><AlertCircle size={12} />{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-black text-[#64748b] mb-2.5 tracking-widest ml-1">Mobile Number</label>
                  <div className="relative">
                    <Phone size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                    <input 
                      required
                      type="text"
                      maxLength={10}
                      value={editForm.mobileNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setEditForm({...editForm, mobileNumber: val});
                        if (errors.mobileNumber) setErrors({...errors, mobileNumber: ''});
                      }}
                      className={`w-full pl-12 pr-4 py-4 bg-slate-50 border rounded-2xl text-base font-bold focus:ring-4 focus:ring-[#001828]/5 focus:border-[#001828] transition-all outline-none ${
                        errors.mobileNumber ? 'border-red-500 ring-4 ring-red-500/5' : 'border-[#e2e8f0]'
                      }`}
                      placeholder="10-digit number"
                    />
                  </div>
                  {errors.mobileNumber && <p className="text-xs text-red-500 mt-2 font-bold flex items-center gap-1 ml-1"><AlertCircle size={12} />{errors.mobileNumber}</p>}
                </div>
              </div>

              <div className="p-6 bg-slate-50 rounded-[2rem] border border-[#e2e8f0] border-dashed">
                <label className="block text-[11px] uppercase font-black text-[#64748b] mb-3 tracking-widest ml-1">Reset Security PIN (Optional)</label>
                <div className="relative max-w-sm">
                  <Shield size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                  <input 
                    type={showPin ? "text" : "password"} 
                    maxLength={6}
                    value={editForm.pin}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setEditForm({...editForm, pin: val});
                      if (errors.pin) setErrors({...errors, pin: ''});
                    }}
                    className={`w-full pl-12 pr-12 py-4 bg-white border rounded-2xl text-base font-bold focus:ring-4 focus:ring-[#001828]/5 focus:border-[#001828] transition-all outline-none ${
                      errors.pin ? 'border-red-500 ring-4 ring-red-500/5' : 'border-[#e2e8f0]'
                    }`}
                    placeholder="Enter new 6-digit PIN"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#001828] transition-colors p-1"
                  >
                    {showPin ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {errors.pin ? (
                  <p className="text-xs text-red-500 mt-2 font-bold flex items-center gap-1 ml-1"><AlertCircle size={12} />{errors.pin}</p>
                ) : (
                  <p className="text-xs text-[#94a3b8] mt-3 font-semibold ml-1">Only update this if the student has forgotten their credentials.</p>
                )}
              </div>

              <div className="flex gap-4 pt-6">
                <button 
                  type="button" 
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 px-8 py-4 border-2 border-[#e2e8f0] text-[#64748b] font-bold rounded-2xl hover:bg-gray-50 transition-all text-sm"
                >
                  Discard Changes
                </button>
                <button 
                  type="submit" 
                  disabled={isSaving}
                  className="flex-[1.5] px-8 py-4 bg-[#001828] text-white font-bold rounded-2xl shadow-xl shadow-[#001828]/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-3 text-sm"
                >
                  {isSaving ? (
                    <><Loader2 size={20} className="animate-spin" /> Syncing Details...</>
                  ) : (
                    <><Edit2 size={20} /> Save Account Updates</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deposit Tokens Modal */}
      {WALLET_ENABLED && showDepositModal && (
        <div className="fixed inset-0 bg-[#001828]/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4 overflow-y-auto font-inter">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 my-auto border border-[#e2e8f0]">
            {/* Header */}
            <div className="px-8 py-6 border-b border-[#e2e8f0] flex justify-between items-center bg-gradient-to-r from-emerald-50/60 via-white to-slate-50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-600/10 rounded-2xl flex items-center justify-center text-emerald-700 border border-emerald-200 shadow-xs">
                  <Coins size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#1e293b]">Deposit Wallet Tokens</h2>
                  <p className="text-xs text-[#64748b]">Credit digital Ritz Tokens to customer wallet for canteen orders</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => {
                  if (!isDepositing) {
                    setShowDepositModal(false);
                    setDepositUser(null);
                  }
                }} 
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-[#64748b] cursor-pointer"
                disabled={isDepositing}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleDepositSubmit} className="p-8 space-y-6">
              {/* Customer Selector / Summary */}
              {!depositUser ? (
                <div className="space-y-3">
                  <label className="block text-[11px] uppercase font-black text-[#64748b] tracking-widest ml-1">
                    Select Customer
                  </label>
                  <div className="relative">
                    <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                    <input
                      type="text"
                      placeholder="Search customer by name or phone..."
                      value={customerSearchTerm}
                      onChange={(e) => setCustomerSearchTerm(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-[#e2e8f0] rounded-xl text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-600 transition-all"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto divide-y divide-[#f1f5f9] border border-[#e2e8f0] rounded-xl bg-white shadow-xs">
                    {users
                      .filter(u => 
                        !customerSearchTerm ||
                        u.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                        u.mobileNumber.includes(customerSearchTerm)
                      )
                      .slice(0, 5)
                      .map(u => (
                        <div
                          key={u.id}
                          onClick={() => setDepositUser(u)}
                          className="p-3 hover:bg-emerald-50/60 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#001828] text-white flex items-center justify-center font-bold text-xs">
                              {getInitials(u.name)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-[#1e293b]">{u.name}</p>
                              <p className="text-xs text-[#64748b]">{u.mobileNumber}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100">
                              ₹{u.ritzTokenBalance?.toLocaleString() || '0'}
                            </span>
                          </div>
                        </div>
                      ))}
                    {users.filter(u => 
                      !customerSearchTerm ||
                      u.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                      u.mobileNumber.includes(customerSearchTerm)
                    ).length === 0 && (
                      <div className="p-4 text-center text-xs text-[#94a3b8]">No matching customers found</div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-gradient-to-r from-slate-50 to-emerald-50/40 rounded-2xl border border-emerald-100 flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 bg-[#001828] rounded-xl flex items-center justify-center text-white font-bold text-base shadow-sm">
                      {getInitials(depositUser.name)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-[#1e293b] leading-tight">{depositUser.name}</h3>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                          {depositUser.membership === 'RIT Student' ? 'RIT Student' : 'Customer'}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748b] font-medium flex items-center gap-1.5 mt-0.5">
                        <Phone size={12} className="text-[#94a3b8]" />
                        <span>{depositUser.mobileNumber}</span>
                        <span className="text-slate-300">·</span>
                        <span>ID #{depositUser.id.toString().padStart(4, '0')}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <span className="text-[10px] uppercase font-black text-[#64748b] tracking-wider mb-0.5">Current Balance</span>
                    <span className="text-sm font-black text-emerald-700 bg-emerald-100/70 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      ₹{(depositUser.ritzTokenBalance || 0).toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDepositUser(null)}
                      className="text-[11px] text-[#64748b] hover:text-[#001828] font-bold mt-1 underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                </div>
              )}

              {/* Deposit Amount Input */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-[11px] uppercase font-black text-[#64748b] tracking-widest ml-1">
                    Deposit Amount (Ritz Tokens)
                  </label>
                  <span className="text-[11px] font-bold text-emerald-700">1 Token = ₹1.00</span>
                </div>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center justify-center font-black text-emerald-700 text-xl select-none">
                    ₹
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="50000"
                    step="1"
                    value={depositAmount}
                    onChange={(e) => {
                      setDepositAmount(e.target.value);
                      if (depositError) setDepositError(null);
                    }}
                    placeholder="Enter amount (e.g. 100)"
                    className="w-full pl-12 pr-28 py-3.5 bg-slate-50 border border-[#e2e8f0] rounded-2xl text-xl font-black text-[#1e293b] focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-600 focus:bg-white transition-all outline-none"
                    required
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#64748b] uppercase tracking-wider">
                    Tokens
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-2 mt-3">
                  {[50, 100, 200, 500, 1000, 2000].map((preset) => {
                    const isSelected = depositAmount === preset.toString();
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setDepositAmount(preset.toString());
                          if (depositError) setDepositError(null);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-xs scale-102'
                            : 'bg-slate-100 hover:bg-slate-200 text-[#475569]'
                        }`}
                      >
                        +{preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Real-time Balance Calculation Preview */}
              {depositUser && (
                <div className="p-4 bg-emerald-50/60 border border-emerald-200/80 rounded-2xl flex items-center justify-between text-xs">
                  <div className="flex flex-col">
                    <span className="text-[#64748b] font-bold">Current</span>
                    <span className="text-sm font-black text-slate-800">
                      ₹{(depositUser.ritzTokenBalance || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                    <span>+</span>
                    <span className="text-sm font-black text-emerald-700">
                      ₹{(parseFloat(depositAmount) || 0).toLocaleString()}
                    </span>
                    <ArrowRight size={14} className="mx-1 text-emerald-600" />
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-emerald-800 font-bold">Projected New Balance</span>
                    <span className="text-base font-black text-emerald-700">
                      ₹{((depositUser.ritzTokenBalance || 0) + (parseFloat(depositAmount) || 0)).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              {/* Payment Method Selector */}
              <div>
                <label className="block text-[11px] uppercase font-black text-[#64748b] tracking-widest mb-2 ml-1">
                  Payment Collection Method
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'CASH', label: 'Cash', icon: Banknote },
                    { id: 'UPI', label: 'UPI / QR', icon: QrCode },
                    { id: 'CARD', label: 'Card', icon: CreditCard },
                    { id: 'ADMIN', label: 'Adjustment', icon: Sparkles },
                  ].map((item) => {
                    const IconComp = item.icon;
                    const isActive = depositMethod === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleMethodChange(item.id as any)}
                        className={`p-2.5 rounded-xl flex items-center justify-center gap-2 text-xs font-bold border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#001828] text-white border-[#001828] shadow-sm'
                            : 'bg-white hover:bg-slate-50 text-[#64748b] border-[#e2e8f0]'
                        }`}
                      >
                        <IconComp size={15} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reference & Remarks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-black text-[#64748b] mb-1.5 tracking-widest ml-1">
                    Receipt / Ref ID
                  </label>
                  <input
                    type="text"
                    value={customRef}
                    onChange={(e) => setCustomRef(e.target.value)}
                    placeholder="e.g. DEP-CASH-123456"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-[#e2e8f0] rounded-xl text-xs font-bold text-[#1e293b] focus:outline-none focus:border-emerald-600 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase font-black text-[#64748b] mb-1.5 tracking-widest ml-1">
                    Remarks / Audit Note
                  </label>
                  <input
                    type="text"
                    value={depositNote}
                    onChange={(e) => setDepositNote(e.target.value)}
                    placeholder="e.g. Paid cash at counter"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-[#e2e8f0] rounded-xl text-xs font-semibold text-[#1e293b] focus:outline-none focus:border-emerald-600 transition-all"
                  />
                </div>
              </div>

              {/* Error Alert */}
              {depositError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-bold animate-in fade-in">
                  <AlertCircle size={16} className="text-red-500 shrink-0" />
                  <span>{depositError}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDepositModal(false);
                    setDepositUser(null);
                  }}
                  disabled={isDepositing}
                  className="flex-1 py-3 px-4 border border-[#e2e8f0] hover:bg-slate-50 text-[#64748b] font-bold rounded-xl text-sm transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDepositing || !depositUser || !depositAmount || parseFloat(depositAmount) <= 0}
                  className="flex-[1.5] py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-98 disabled:opacity-50 disabled:pointer-events-none text-white font-bold rounded-xl shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                >
                  {isDepositing ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Processing Deposit...</span>
                    </>
                  ) : (
                    <>
                      <Coins size={18} />
                      <span>Deposit ₹{(parseFloat(depositAmount) || 0).toLocaleString()} Tokens</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Customer Order History Slide-Over Sidebar */}
      <AnimatePresence>
        {showOrderHistory && historyUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm flex justify-end"
            onClick={() => setShowOrderHistory(false)}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="w-full max-w-md lg:max-w-lg bg-white h-full shadow-2xl border-l border-[#e2e8f0] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Sidebar Header */}
            <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-[#e2e8f0] flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#0e3266] text-white font-black text-sm flex items-center justify-center shrink-0">
                  {historyUser.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-base font-black text-[#0f172a] truncate">{historyUser.name}</h2>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                      {historyUser.membership || 'Customer'}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#64748b] mt-0.5">
                    ID: {String(historyUser.id).padStart(4, '0')} · {historyUser.mobileNumber}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchCustomerOrders(historyUser)}
                  disabled={isLoadingOrders}
                  title="Refresh Order History"
                  className="p-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[#475569] hover:text-[#0e3266] hover:border-[#0e3266] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={15} className={isLoadingOrders ? 'animate-spin' : ''} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowOrderHistory(false)}
                  title="Close"
                  className="p-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[#475569] hover:text-red-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Summary KPIs */}
            {(() => {
              const totalSpent = customerOrders
                .filter((o) => o.status?.toUpperCase() !== 'CANCELLED')
                .reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);
              const completedCount = customerOrders.filter(
                (o) => o.status?.toUpperCase() === 'COMPLETED'
              ).length;
              return (
                <div className="grid grid-cols-3 gap-2.5 px-4 py-3 sm:px-5 border-b border-[#f1f5f9] bg-white">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-[#e2e8f0]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Total Orders</p>
                    <p className="text-base sm:text-lg font-black text-[#0f172a] mt-0.5">{customerOrders.length}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-[#e2e8f0]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Total Spent</p>
                    <p className="text-base sm:text-lg font-black text-[#0e3266] mt-0.5">₹{totalSpent.toFixed(2)}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-[#e2e8f0]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Completed</p>
                    <p className="text-base sm:text-lg font-black text-emerald-600 mt-0.5">{completedCount}</p>
                  </div>
                </div>
              );
            })()}

            {/* Filter Tabs */}
            <div className="px-4 py-2.5 sm:px-5 border-b border-[#f1f5f9] flex items-center gap-1.5 overflow-x-auto bg-white">
              {(['ALL', 'PAID', 'COMPLETED', 'CANCELLED'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrderStatusFilter(status)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    orderStatusFilter === status
                      ? 'bg-[#0e3266] text-white'
                      : 'bg-slate-100 text-[#475569] hover:bg-slate-200'
                  }`}
                >
                  {status === 'ALL' ? 'All Orders' : status.charAt(0) + status.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            {/* Orders List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#f8fafc]">
              {isLoadingOrders ? (
                <div className="flex flex-col items-center justify-center py-16 text-[#64748b]">
                  <Loader2 size={32} className="animate-spin text-[#0e3266] mb-3" />
                  <p className="text-sm font-semibold">Loading customer's order history...</p>
                </div>
              ) : ordersError ? (
                <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-center">
                  <AlertCircle size={28} className="text-red-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-red-700">{ordersError}</p>
                  <button
                    type="button"
                    onClick={() => fetchCustomerOrders(historyUser)}
                    className="mt-3 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              ) : (() => {
                const visibleOrders = customerOrders.filter((o) => {
                  if (orderStatusFilter === 'ALL') return true;
                  return (o.status || '').toUpperCase() === orderStatusFilter;
                });

                if (visibleOrders.length === 0) {
                  return (
                    <div className="flex flex-col items-center justify-center py-16 text-[#64748b]">
                      <ShoppingBag size={40} className="opacity-25 mb-3" />
                      <p className="font-bold text-[#0f172a]">No orders found</p>
                      <p className="text-xs mt-1">
                        {orderStatusFilter === 'ALL'
                          ? 'This customer has not placed any orders yet.'
                          : `No ${orderStatusFilter.toLowerCase()} orders for this customer.`}
                      </p>
                    </div>
                  );
                }

                return visibleOrders.map((order) => {
                  const statusUpper = (order.status || 'UNKNOWN').toUpperCase();
                  const statusStyle =
                    statusUpper === 'COMPLETED'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : statusUpper === 'PAID' || statusUpper === 'PREPARING'
                      ? 'bg-blue-100 text-blue-800 border-blue-200'
                      : statusUpper === 'CANCELLED'
                      ? 'bg-red-100 text-red-700 border-red-200'
                      : 'bg-amber-100 text-amber-800 border-amber-200';

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-xl border border-[#e2e8f0] p-3.5 shadow-sm space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[13px] font-black text-[#0f172a]">
                              #{order.displayOrderId || order.orderNumber || order.id}
                            </span>
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${statusStyle}`}>
                              {statusUpper}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#64748b] mt-0.5 font-medium">
                            <Clock size={11} />
                            <span>
                              {order.createdAt
                                ? new Date(order.createdAt).toLocaleString()
                                : 'Timestamp unavailable'}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-black text-[#0e3266]">
                            ₹{(Number(order.totalAmount) || 0).toFixed(2)}
                          </p>
                          <p className="text-[10px] font-bold text-[#64748b] uppercase">
                            {order.paymentMethod || 'N/A'}
                          </p>
                        </div>
                      </div>

                      {/* Order Metadata Tags */}
                      <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[#475569]">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100">
                          Order No: {order.orderNumber}
                        </span>
                        {order.orderType && (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100">
                            Type: {order.orderType.replace(/_/g, ' ')}
                          </span>
                        )}
                        {order.razorpayPaymentId && (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100">
                            Txn: {order.razorpayPaymentId}
                          </span>
                        )}
                      </div>

                      {/* Itemized Breakdown */}
                      {order.items && order.items.length > 0 && (
                        <div className="pt-2.5 border-t border-dashed border-[#e2e8f0] space-y-1.5">
                          {order.items.map((item, idx) => (
                            <div
                              key={item.id ?? `${order.id}-${idx}`}
                              className="flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2 text-[#1e293b] font-semibold">
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 font-bold text-[11px]">
                                  {item.quantity}×
                                </span>
                                <span>{item.productName}</span>
                                {(item.parcel || item.isParcel) && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                    Parcel
                                  </span>
                                )}
                              </div>
                              <span className="font-bold text-[#0f172a]">
                                ₹{((Number(item.price) || 0) * (Number(item.quantity) || 1)).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Customers;
