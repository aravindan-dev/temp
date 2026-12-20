import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  UtensilsCrossed,
  Coffee,
  IceCream,
  Pizza,
  Cake,
  Loader2,
  User,
  Wallet,
  X,
  Printer,
  CheckCircle2,
  Banknote,
  UserCheck,
  PlayCircle,
  LayoutGrid,
  List,
  PackageOpen
} from 'lucide-react';
import { apiFetch } from '../api';
import {
  getPrinterConfig,
  savePrinterConfig,
  printThermalBill,
  printKOT,
  printShiftZReport,
  type PrinterConfig,
} from '../utils/printerConfig';

interface Product {
  id: number;
  productId?: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  imageData?: string;
}

interface CustomerOption {
  id: number;
  name: string;
  collegeId?: string | null;
  accountType?: string;
  mobileNumber?: string | null;
}

interface CashSummary {
  openingCash: number;
  cashSales: number;
  creditSales: number;
  cashOut: number;
  expectedDrawerCash: number;
  notes?: string;
}

const getCategoryIcon = (category: string) => {
  const cat = category.toUpperCase();
  if (cat.includes('ICE')) return IceCream;
  if (cat.includes('JUICE') || cat.includes('DRINK') || cat.includes('BEV')) return UtensilsCrossed;
  if (cat.includes('COFFEE') || cat.includes('TEA') || cat.includes('BISCUIT')) return Coffee;
  if (cat.includes('PIZZA') || cat.includes('SNACK')) return Pizza;
  if (cat.includes('CAKE') || cat.includes('SWEET') || cat.includes('CHOCO') || cat.includes('DESSERT')) return Cake;
  return UtensilsCrossed;
};

const getCategoryTone = (category: string) => {
  const cat = (category || '').toUpperCase();
  if (cat.includes('COFFEE') || cat.includes('TEA') || cat.includes('BEV')) {
    return 'bg-amber-50 text-amber-700 border-amber-200/70';
  }
  if (cat.includes('ICE') || cat.includes('CAKE') || cat.includes('SWEET') || cat.includes('DESSERT')) {
    return 'bg-rose-50 text-rose-600 border-rose-200/70';
  }
  if (cat.includes('SNACK') || cat.includes('PIZZA')) {
    return 'bg-orange-50 text-orange-600 border-orange-200/70';
  }
  if (cat.includes('JUICE') || cat.includes('DRINK')) {
    return 'bg-sky-50 text-sky-700 border-sky-200/70';
  }
  return 'bg-[#eef4ff] text-[#164ca2] border-[#d7e5ff]';
};

const POS = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(['ALL']);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [cart, setCart] = useState<Array<Product & { quantity: number; isParcel?: boolean }>>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'CREDIT'>('COD');

  // Customer Lookup (for Credit / Student / Staff attribution)
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerResults, setCustomerResults] = useState<CustomerOption[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null);

  // Cash Register / Shift Reconciliation
  const [cashSummary, setCashSummary] = useState<CashSummary>({
    openingCash: 0,
    cashSales: 0,
    creditSales: 0,
    cashOut: 0,
    expectedDrawerCash: 0,
  });
  const [showDrawerModal, setShowDrawerModal] = useState(false);
  const [openingInput, setOpeningInput] = useState('');
  const [cashOutAmount, setCashOutAmount] = useState('');
  const [cashOutNote, setCashOutNote] = useState('');
  const [lastPlacedOrder, setLastPlacedOrder] = useState<any | null>(null);
  const [printerConfig, setPrinterConfig] = useState<PrinterConfig>(() => getPrinterConfig());
  const [showPrinterModal, setShowPrinterModal] = useState(false);

  // Cash Tender & Change Calculator
  const [cashReceived, setCashReceived] = useState('');

  // Hold / Park Bills
  const [heldBills, setHeldBills] = useState<
    Array<{
      id: string;
      label: string;
      cart: Array<Product & { quantity: number }>;
      customer: CustomerOption | null;
      paymentMethod: 'COD' | 'CREDIT';
      createdAt: string;
    }>
  >(() => {
    try {
      const raw = localStorage.getItem('counterHeldBills');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showHeldModal, setShowHeldModal] = useState(false);

  // Shift Z-Report Counted Cash
  const [actualCountedInput, setActualCountedInput] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Compact View & Active Worker
  const [compactTiles, setCompactTiles] = useState(false);
  const activeWorker = sessionStorage.getItem('counterUserName') || 'Krishna';

  // Instant Custom / Ad-hoc Item Modal
  const [showCustomItemModal, setShowCustomItemModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [saveCustomToMenu, setSaveCustomToMenu] = useState(false);
  const [parcelMobile, setParcelMobile] = useState('');

  // Live Inventory & Category Sync (poll every 15s and on window focus)
  useEffect(() => {
    const refreshCatalog = () => {
      Promise.all([
        apiFetch('/api/products?size=1000'),
        apiFetch('/api/products/categories'),
      ])
        .then(async ([prodRes, catRes]) => {
          if (prodRes.ok) {
            const pData = await prodRes.json();
            if (pData?.content) setProducts(pData.content);
          }
          if (catRes.ok) {
            const cData = await catRes.json();
            if (Array.isArray(cData)) setCategories(['ALL', ...cData]);
          }
        })
        .catch(() => {});
    };
    const timer = setInterval(refreshCatalog, 15000);
    window.addEventListener('focus', refreshCatalog);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refreshCatalog);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('counterHeldBills', JSON.stringify(heldBills));
  }, [heldBills]);

  useEffect(() => {
    fetchInitialData();
    fetchCashRegister();
  }, []);

  useEffect(() => {
    const q = customerQuery.trim();
    if (!q) {
      setCustomerResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch(`/api/auth/users?search=${encodeURIComponent(q)}&size=5`);
        if (res.ok) {
          const data = await res.json();
          setCustomerResults(Array.isArray(data?.content) ? data.content : []);
        }
      } catch (err) {
        console.error('Customer search error:', err);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [customerQuery]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        apiFetch('/api/products?size=1000'),
        apiFetch('/api/products/categories'),
      ]);

      if (prodRes.ok) {
        const data = await prodRes.json();
        setProducts(data.content || []);
      }

      if (catRes.ok) {
        const data = await catRes.json();
        setCategories(['ALL', ...data]);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCashRegister = async () => {
    try {
      const res = await apiFetch('/api/counter/cash-register/today');
      if (res.ok) {
        const data = await res.json();
        setCashSummary({
          openingCash: Number(data.openingCash || 0),
          cashSales: Number(data.cashSales || 0),
          creditSales: Number(data.creditSales || 0),
          cashOut: Number(data.cashOut || 0),
          expectedDrawerCash: Number(data.expectedDrawerCash || 0),
          notes: data.notes,
        });
      }
    } catch (err) {
      console.error('Error fetching cash register:', err);
    }
  };

  const handleSaveOpeningCash = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(openingInput);
    if (Number.isNaN(amt) || amt < 0) return;
    const res = await apiFetch('/api/counter/cash-register/opening', {
      method: 'POST',
      body: JSON.stringify({
        openingCash: amt,
        openedBy: sessionStorage.getItem('counterUserName') || 'Counter Staff',
      }),
    });
    if (res.ok) {
      await fetchCashRegister();
    }
  };

  const handleRecordCashOut = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(cashOutAmount);
    if (Number.isNaN(amt) || amt <= 0) return;
    const res = await apiFetch('/api/counter/cash-register/cash-out', {
      method: 'POST',
      body: JSON.stringify({ amount: amt, note: cashOutNote }),
    });
    if (res.ok) {
      setCashOutAmount('');
      setCashOutNote('');
      await fetchCashRegister();
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p) return false;
      const search = searchQuery.toLowerCase().trim();
      const matchesSearch =
        (p.name || '').toLowerCase().includes(search) ||
        (p.productId || '').toLowerCase().includes(search);
      const matchesCategory = activeCategory === 'ALL' || p.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, activeCategory]);

  const addToCart = (product: Product) => {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      setCart(cart.map((item) => (item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(
      cart.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      )
    );
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter((item) => item.id !== id));
  };

  const toggleItemParcel = (id: number) => {
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isParcel: !item.isParcel } : item))
    );
  };

  const toggleAllParcel = () => {
    const allParcel = cart.length > 0 && cart.every((i) => i.isParcel);
    setCart((prev) => prev.map((item) => ({ ...item, isParcel: !allParcel })));
  };

  const totalUnits = cart.reduce((sum, item) => sum + item.quantity, 0);
  const parcelUnits = cart.reduce((sum, item) => sum + (item.isParcel ? item.quantity : 0), 0);
  const hasParcel = parcelUnits > 0;
  const allParcel = cart.length > 0 && cart.every((i) => i.isParcel);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const parcelCharge = parcelUnits * 5;
  const total = subtotal + parcelCharge;

  const handleAddCustomItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    const price = parseFloat(customPrice);
    const qty = Math.max(1, parseInt(customQty, 10) || 1);
    if (!name || Number.isNaN(price) || price < 0) return;

    let productId = Date.now();
    if (saveCustomToMenu) {
      try {
        const res = await apiFetch('/api/products', {
          method: 'POST',
          body: JSON.stringify({
            name,
            price,
            stock: 50,
            category: activeCategory === 'ALL' ? 'Snacks' : activeCategory,
            active: true,
          }),
        });
        if (res.ok) {
          const created = await res.json();
          if (created?.id) productId = created.id;
          fetchInitialData();
        }
      } catch {
        // Proceed with billing even if catalog save fails
      }
    }

    setCart((prev) => [
      ...prev,
      {
        id: productId,
        name,
        price,
        stock: 99,
        category: 'Custom',
        quantity: qty,
      },
    ]);
    setCustomName('');
    setCustomPrice('');
    setCustomQty('1');
    setSaveCustomToMenu(false);
    setShowCustomItemModal(false);
  };

  const handleSavePrinterConfig = (e: React.FormEvent) => {
    e.preventDefault();
    savePrinterConfig(printerConfig);
    setShowPrinterModal(false);
  };

  const handleTestPrint = () => {
    savePrinterConfig(printerConfig);
    printThermalBill({
      displayOrderId: 'TEST',
      orderNumber: 'TEST-PRINT-001',
      createdAt: new Date().toISOString(),
      paymentMethod: 'COD',
      totalAmount: 95,
      user: { name: 'Printer Test' },
      items: [
        { productName: 'Masala Dosa', quantity: 1, price: 65 },
        { productName: 'Filter Coffee', quantity: 1, price: 30 },
      ],
    });
  };

  const effectiveParcelMobile = (parcelMobile || selectedCustomer?.mobileNumber || '').replace(/\D/g, '');
  const isParcelMobileValid = effectiveParcelMobile.length === 10;

  const handleCompleteOrder = async () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'CREDIT' && !selectedCustomer) {
      alert('Please search and select a Staff or Student for Credit billing.');
      return;
    }
    if (hasParcel && !isParcelMobileValid) {
      alert('Please enter a valid 10-digit customer mobile number to confirm Parcel order.');
      return;
    }

    setSubmitting(true);
    try {
      const orderData = {
        userId: selectedCustomer?.id || 1,
        customerName: selectedCustomer?.name,
        customerMobile: effectiveParcelMobile || selectedCustomer?.mobileNumber,
        totalAmount: total,
        parcelCharge,
        paymentMethod,
        orderType: 'COUNTER_ORDER',
        serviceMode: hasParcel ? 'PARCEL' : 'DINE_IN',
        billedBy: activeWorker,
        status: paymentMethod === 'COD' ? 'COMPLETED' : 'PAID',
        items: cart.map((item) => ({
          productId: item.id,
          productName: item.name,
          price: item.price,
          quantity: item.quantity,
          isParcel: Boolean(item.isParcel),
        })),
      };

      const response = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      });

      if (response.ok) {
        const created = await response.json().catch(() => orderData);
        const savedOrder = {
          ...orderData,
          ...created,
          user: created.user || selectedCustomer || { name: 'Counter Walk-in' },
        };
        setLastPlacedOrder(savedOrder);
        setCart([]);
        setSelectedCustomer(null);
        setCustomerQuery('');
        setCashReceived('');
        setParcelMobile('');
        fetchInitialData();
        fetchCashRegister();
        if (printerConfig.autoPrintOnOrder) {
          printThermalBill(savedOrder);
        }
      } else {
        const errText = await response.text();
        alert(`Failed to place order: ${errText}`);
      }
    } catch (error) {
      console.error('Order error:', error);
      alert('Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  const cartQtyMap = useMemo(() => {
    const map = new Map<number, number>();
    cart.forEach((item) => map.set(item.id, item.quantity));
    return map;
  }, [cart]);

  const cashReceivedNum = parseFloat(cashReceived);
  const hasCashInput = cashReceived.trim() !== '' && !Number.isNaN(cashReceivedNum);
  const changeAmount = hasCashInput ? cashReceivedNum - total : 0;

  const handleHoldCurrentBill = () => {
    if (cart.length === 0) return;
    const label = selectedCustomer?.name || `Bill #${heldBills.length + 1}`;
    setHeldBills((prev) => [
      {
        id: String(Date.now()),
        label,
        cart,
        customer: selectedCustomer,
        paymentMethod,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setCart([]);
    setSelectedCustomer(null);
    setCustomerQuery('');
    setCashReceived('');
  };

  const handleResumeHeldBill = (billId: string) => {
    const target = heldBills.find((b) => b.id === billId);
    if (!target) return;
    setCart(target.cart);
    setSelectedCustomer(target.customer);
    setPaymentMethod(target.paymentMethod);
    setHeldBills((prev) => prev.filter((b) => b.id !== billId));
    setShowHeldModal(false);
    setCashReceived('');
  };

  const handleToggleStock = async (product: Product) => {
    const nextStock = (product.stock || 0) <= 0 ? 20 : 0;
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p)));
    await apiFetch(`/api/products/${product.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...product, stock: nextStock }),
    }).catch(() => {});
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0 && !submitting) {
          handleCompleteOrder();
        }
      } else if (e.key === 'Escape') {
        setShowDrawerModal(false);
        setShowPrinterModal(false);
        setShowHeldModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="h-[calc(100vh-64px)] flex overflow-hidden bg-[#f4f7fb]">
      {/* 1. Petpooja-Style Vertical Category Rail */}
      <aside className="hidden md:flex w-[156px] shrink-0 bg-white border-r border-[#e2e8f0] flex-col overflow-y-auto p-2.5 gap-1.5">
        <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
          Categories
        </div>
        {categories.map((catName) => {
          const Icon = getCategoryIcon(catName);
          const active = activeCategory === catName;
          const count =
            catName === 'ALL'
              ? products.length
              : products.filter((p) => p.category === catName).length;
          return (
            <button
              key={catName}
              type="button"
              onClick={() => setActiveCategory(catName)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#164ca2] text-white shadow-sm shadow-[#164ca2]/20'
                  : 'text-[#40516a] hover:bg-[#f2f5f9]'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Icon size={14} className="shrink-0" />
                <span className="truncate">{catName}</span>
              </span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums shrink-0 ${
                  active ? 'bg-white/20 text-white' : 'bg-[#eef2f7] text-[#475569]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </aside>

      {/* 2. Center Fast Menu Grid */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top Search & View Bar */}
        <div className="px-4 py-3 bg-white border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search item name or code (e.g. RIT-101)... [F2]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  const first = filteredProducts.find((p) => (p.stock || 0) > 0);
                  if (first) {
                    addToCart(first);
                    setSearchQuery('');
                  }
                }
              }}
              className="w-full pl-9 pr-9 py-2 bg-[#f8fafc] border border-[#dce3ec] rounded-xl text-xs font-medium text-[#152238] placeholder:text-[#94a3b8] outline-none focus:bg-white focus:border-[#164ca2] focus:ring-4 focus:ring-[#164ca2]/10 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#64748b] hover:bg-slate-200/70 hover:text-[#152238]"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setCustomName(searchQuery.trim());
                setShowCustomItemModal(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#eef4ff] border border-[#c7d9f7] text-[#164ca2] text-[11px] font-bold hover:bg-[#164ca2] hover:text-white transition-colors cursor-pointer"
            >
              <Plus size={12} strokeWidth={2.5} /> Custom Item
            </button>
            <div className="inline-flex rounded-xl bg-[#f1f5f9] p-0.5 border border-[#e2e8f0]">
              <button
                type="button"
                onClick={() => setCompactTiles(false)}
                title="Photo Cards"
                className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  !compactTiles ? 'bg-white text-[#164ca2] shadow-2xs' : 'text-[#64748b]'
                }`}
              >
                <LayoutGrid size={12} /> Photos
              </button>
              <button
                type="button"
                onClick={() => setCompactTiles(true)}
                title="Compact Fast Tiles"
                className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  compactTiles ? 'bg-white text-[#164ca2] shadow-2xs' : 'text-[#64748b]'
                }`}
              >
                <List size={12} /> Fast
              </button>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-[#586780]">
              <Loader2 className="animate-spin text-[#164ca2]" size={32} />
              <span className="text-xs font-semibold">Loading menu catalog…</span>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-[#586780]">
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#e2e8f0] flex items-center justify-center mb-3 shadow-xs">
                <ShoppingBag size={26} className="text-[#94a3b8]" />
              </div>
              <p className="text-sm font-bold text-[#152238]">No menu items match</p>
              <p className="text-xs text-[#64748b] mt-0.5">Create an instant custom item to bill it right away</p>
              <button
                type="button"
                onClick={() => {
                  setCustomName(searchQuery.trim());
                  setShowCustomItemModal(true);
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164ca2] text-white text-xs font-bold hover:bg-[#0f3d85] cursor-pointer"
              >
                <Plus size={14} /> Add {searchQuery.trim() ? `"${searchQuery.trim()}"` : 'Custom Item'} &amp; Bill
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3">
              {filteredProducts.map((product) => {
                const Icon = getCategoryIcon(product.category || '');
                const tone = getCategoryTone(product.category || '');
                const inCartQty = cartQtyMap.get(product.id) || 0;
                const stock = product.stock || 0;
                const outOfStock = stock <= 0;

                return (
                  <div
                    key={product.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => addToCart(product)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        addToCart(product);
                      }
                    }}
                    className={`group relative rounded-2xl p-3 border text-left flex flex-col cursor-pointer select-none ${
                      inCartQty > 0
                        ? 'bg-[#f6f9ff] border-[#164ca2] ring-2 ring-[#164ca2]/15'
                        : outOfStock
                        ? 'bg-amber-50/40 border-amber-200 hover:border-[#164ca2]/60'
                        : 'bg-white border-[#e2e8f0] hover:border-[#164ca2]'
                    }`}
                  >
                    {/* Top Image / Icon Banner (hidden in Fast Compact Mode) */}
                    {!compactTiles && (
                      <div className="relative w-full h-24 rounded-xl overflow-hidden mb-2 border border-[#e8eef5] bg-[#f8fafc]">
                        {(product.imageData || (product as any).imageUrl) ? (
                          <img
                            src={product.imageData || (product as any).imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className={`w-full h-full flex items-center justify-center ${tone}`}>
                            <Icon size={28} strokeWidth={1.8} />
                          </div>
                        )}

                        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums shadow-xs backdrop-blur-xs ${
                              outOfStock
                                ? 'bg-rose-600/90 text-white'
                                : stock < 15
                                ? 'bg-amber-500/95 text-white'
                                : 'bg-white/95 text-emerald-700'
                            }`}
                          >
                            {outOfStock ? 'Out' : `${stock} left`}
                          </span>

                          {inCartQty > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#164ca2] text-white text-[10px] font-bold tabular-nums shadow-sm">
                              ×{inCartQty}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Category / Code & Stock Toggle */}
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748b] truncate">
                        {product.productId || product.category || 'Menu'}
                      </span>
                      <div className="flex items-center gap-1">
                        {compactTiles && inCartQty > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#164ca2] text-white text-[10px] font-bold tabular-nums">
                            ×{inCartQty}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleStock(product);
                          }}
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                            outOfStock
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'opacity-0 group-hover:opacity-100 bg-rose-50 text-rose-600 hover:bg-rose-100'
                          }`}
                        >
                          {outOfStock ? 'Restock' : 'Mark Out'}
                        </button>
                      </div>
                    </div>
                    <div className="text-[13.5px] font-bold text-[#152238] leading-snug line-clamp-2 mb-3 min-h-[2.35rem]">
                      {product.name}
                    </div>

                    {/* Price & Add Pill */}
                    <div className="mt-auto pt-2 border-t border-[#f1f5f9] flex items-center justify-between gap-1">
                      <span className="text-[16px] font-extrabold text-[#152238] tabular-nums">
                        ₹{product.price}
                      </span>
                      {!outOfStock && (
                        <span
                          className={`inline-flex items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 ${
                            inCartQty > 0
                              ? 'bg-[#164ca2] text-white'
                              : 'bg-[#eef4ff] text-[#164ca2] group-hover:bg-[#164ca2] group-hover:text-white'
                          }`}
                        >
                          <Plus size={11} strokeWidth={2.5} />
                          Add
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 3. Right: Streamlined Peak-Hour Billing Panel */}
      <aside className="w-[380px] xl:w-[410px] shrink-0 bg-white border-l border-[#e2e8f0] flex flex-col">
        <div className="p-3 border-b border-[#e2e8f0] space-y-2">
          {/* Row 1: Title + Quick Pills */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="text-[15px] font-extrabold text-[#152238] tracking-tight">Bill</h2>
              <span className="px-2 py-0.5 rounded-full bg-[#eaf1ff] text-[#164ca2] text-[11px] font-bold tabular-nums">
                {totalUnits}
              </span>
              {heldBills.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHeldModal(true)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10.5px] font-bold hover:bg-amber-100 cursor-pointer"
                >
                  <PlayCircle size={11} />
                  {heldBills.length} Held
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {cart.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleHoldCurrentBill}
                    title="Hold Bill"
                    className="px-2 py-1 rounded-lg border border-[#dce3ec] text-[11px] font-semibold text-[#152238] hover:bg-[#f2f5f9] cursor-pointer"
                  >
                    Hold
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCart([]);
                      setCashReceived('');
                    }}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    Clear
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpeningInput(String(cashSummary.openingCash));
                  setShowDrawerModal(true);
                }}
                title="Cash Drawer & Day Settlement"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#eef4ff] border border-[#c7d9f7] text-[11px] font-bold text-[#164ca2] hover:bg-[#dfeaff] cursor-pointer tabular-nums"
              >
                <Wallet size={12} />
                ₹{cashSummary.expectedDrawerCash.toLocaleString('en-IN')}
              </button>
              <button
                type="button"
                onClick={() => setShowPrinterModal(true)}
                title={`Printer: ${printerConfig.printerName} (${printerConfig.paperWidth})`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#dce3ec] text-[11px] font-semibold text-[#152238] hover:bg-[#f2f5f9] cursor-pointer"
              >
                <Printer size={12} className="text-[#164ca2]" />
                {printerConfig.paperWidth}
              </button>
            </div>
          </div>

          {/* Row 2: Active Cashier + Customer Lookup */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              {selectedCustomer ? (
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#eaf1ff] border border-[#b7cff5] text-xs">
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-[#152238]">{selectedCustomer.name}</span>
                    <span className="text-[10.5px] text-[#164ca2] font-semibold ml-1.5">
                      {selectedCustomer.collegeId || selectedCustomer.mobileNumber}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(null)}
                    className="p-0.5 text-[#164ca2] hover:bg-white rounded"
                  >
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <>
                  <User size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
                  <input
                    type="text"
                    value={customerQuery}
                    onChange={(e) => setCustomerQuery(e.target.value)}
                    placeholder={
                      paymentMethod === 'CREDIT'
                        ? 'Search Staff / Student (Required)…'
                        : 'Link Student / Staff (Optional)…'
                    }
                    className={`w-full pl-8 pr-2.5 py-1.5 rounded-xl text-xs font-medium outline-none ${
                      paymentMethod === 'CREDIT'
                        ? 'bg-amber-50/70 border border-amber-300 focus:bg-white focus:border-[#164ca2]'
                        : 'bg-[#f8fafc] border border-[#dce3ec] focus:bg-white focus:border-[#164ca2]'
                    }`}
                  />
                  {customerResults.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#dce3ec] rounded-xl shadow-xl z-30 p-1 max-h-48 overflow-y-auto">
                      {customerResults.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCustomer(c);
                            setCustomerQuery('');
                            setCustomerResults([]);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#f2f6fc] flex items-center justify-between text-xs cursor-pointer"
                        >
                          <div>
                            <span className="font-bold text-[#152238]">{c.name}</span>
                            {c.accountType && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold uppercase text-[#475569]">
                                {c.accountType}
                              </span>
                            )}
                          </div>
                          <span className="text-[#586780] font-medium">{c.collegeId || c.mobileNumber}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#fafbfd]">
          {lastPlacedOrder && cart.length === 0 && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2 text-xs text-emerald-900 font-semibold">
                <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
                <span>Order #{lastPlacedOrder.displayOrderId || 'NEW'} saved</span>
              </div>
              <button
                type="button"
                onClick={() => printThermalBill(lastPlacedOrder)}
                className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-emerald-100 cursor-pointer"
              >
                <Printer size={13} /> Print Bill
              </button>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-[#64748b] py-12">
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#e2e8f0] flex items-center justify-center mb-3 shadow-xs">
                <ShoppingBag size={24} className="text-[#94a3b8]" />
              </div>
              <p className="text-sm font-bold text-[#152238]">No items in bill</p>
              <p className="text-xs text-[#64748b] mt-0.5 max-w-[220px]">
                Tap any menu card on the left to add items to this counter order
              </p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl border border-[#e2e8f0] bg-white flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-bold text-[#152238] truncate">{item.name}</span>
                    {item.isParcel && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-extrabold uppercase shrink-0">
                        Parcel
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] font-medium text-[#64748b] tabular-nums">
                      ₹{item.price} × {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleItemParcel(item.id)}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                        item.isParcel
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'bg-[#f8fafc] border-[#e2e8f0] text-[#64748b] hover:border-amber-300 hover:text-amber-800'
                      }`}
                    >
                      <PackageOpen size={10} />
                      {item.isParcel ? `+₹${item.quantity * 5}` : 'Parcel'}
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center bg-[#f8fafc] border border-[#dce3ec] rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, -1)}
                      className="p-1.5 text-[#586780] hover:text-[#152238] cursor-pointer"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-7 text-center text-xs font-extrabold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 1)}
                      className="p-1.5 text-[#586780] hover:text-[#152238] cursor-pointer"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <div className="w-14 text-right text-[13px] font-extrabold text-[#152238] tabular-nums">
                    ₹{item.price * item.quantity + (item.isParcel ? item.quantity * 5 : 0)}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                    aria-label="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Checkout (Compact & Peak-Hour Fast) */}
        <div className="p-3.5 bg-white border-t border-[#e2e8f0] space-y-2.5">
          {/* Row 1: Payment Mode + Parcel Toggle */}
          <div className="flex items-center gap-2">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f1f5f9] border border-[#e2e8f0] flex-1">
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  paymentMethod === 'COD' ? 'bg-[#164ca2] text-white' : 'text-[#475569] hover:text-[#152238]'
                }`}
              >
                <Banknote size={13} /> COD
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('CREDIT')}
                className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  paymentMethod === 'CREDIT' ? 'bg-[#164ca2] text-white' : 'text-[#475569] hover:text-[#152238]'
                }`}
              >
                <UserCheck size={13} /> Credit
              </button>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={toggleAllParcel}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer shrink-0 disabled:opacity-45 ${
                hasParcel
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-[#f8fafc] border-[#e2e8f0] text-[#475569] hover:border-[#cbd5e1]'
              }`}
            >
              <PackageOpen size={13} className={hasParcel ? 'text-amber-600' : 'text-[#64748b]'} />
              <span>{allParcel ? `All Parcel +₹${parcelCharge}` : hasParcel ? `Parcel +₹${parcelCharge}` : 'All Parcel'}</span>
            </button>
          </div>

          {hasParcel && cart.length > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-[11px] font-bold text-amber-900 shrink-0">Mobile *</span>
              <input
                type="tel"
                maxLength={10}
                placeholder="10-digit customer mobile…"
                value={parcelMobile || selectedCustomer?.mobileNumber || ''}
                onChange={(e) => setParcelMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="flex-1 px-2 py-1 bg-white border border-amber-300 rounded-lg text-xs font-bold text-[#152238] outline-none focus:border-[#164ca2] tabular-nums"
              />
              <span className={`text-[10.5px] font-bold shrink-0 ${isParcelMobileValid ? 'text-emerald-700' : 'text-rose-600'}`}>
                {isParcelMobileValid ? 'OK' : '10 digits'}
              </span>
            </div>
          )}

          {/* Row 2: Spacious Cash Tender Input & Quick Notes */}
          {cart.length > 0 && paymentMethod === 'COD' && (
            <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#586780] shrink-0">Cash ₹</span>
                <input
                  type="number"
                  min="0"
                  placeholder={String(total)}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-1.5 bg-white border border-[#cbd5e1] rounded-lg text-sm font-extrabold text-[#152238] outline-none focus:border-[#164ca2] tabular-nums"
                />
                {hasCashInput && (
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums shrink-0 ${
                      changeAmount >= 0
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-600 border border-rose-200'
                    }`}
                  >
                    {changeAmount >= 0
                      ? `Balance ₹${changeAmount.toFixed(0)}`
                      : `Short ₹${Math.abs(changeAmount).toFixed(0)}`}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[
                  { label: 'Exact', val: total },
                  { label: '₹50', val: 50 },
                  { label: '₹100', val: 100 },
                  { label: '₹200', val: 200 },
                  { label: '₹500', val: 500 },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => setCashReceived(String(btn.val))}
                    className="py-1 rounded-lg bg-white border border-[#dce3ec] text-[11px] font-bold text-[#152238] hover:border-[#164ca2] cursor-pointer"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Row 3: Total + KOT + Bill & Print */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-[#64748b]">
              Total ({cart.length} items · {totalUnits} units{parcelCharge > 0 ? ` · +₹${parcelCharge} parcel` : ''})
            </span>
            <span className="text-[24px] font-extrabold text-[#152238] tracking-tight tabular-nums">
              ₹{total.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() =>
                printKOT({
                  displayOrderId: 'KOT',
                  serviceMode: hasParcel ? 'PARCEL' : 'DINE_IN',
                  billedBy: activeWorker,
                  items: cart.map((i) => ({
                    productName: i.name,
                    quantity: i.quantity,
                    isParcel: Boolean(i.isParcel),
                  })),
                })
              }
              className="px-3.5 py-3 rounded-xl border border-[#dce3ec] bg-[#f8fafc] hover:bg-[#eef4ff] text-[#152238] font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer shrink-0"
            >
              <Printer size={14} className="text-[#164ca2]" />
              KOT
            </button>
            <button
              type="button"
              disabled={cart.length === 0 || submitting}
              onClick={handleCompleteOrder}
              className="flex-1 bg-[#164ca2] hover:bg-[#0f3d85] text-white py-3 rounded-xl font-bold text-sm shadow-sm disabled:opacity-45 cursor-pointer"
            >
              {submitting
                ? 'Saving…'
                : cart.length > 0
                ? `Bill & Print · ₹${total.toLocaleString('en-IN')}`
                : `Bill & Print ${paymentMethod}`}
            </button>
          </div>
        </div>
      </aside>

      {/* Cash Drawer & Shift Reconciliation Modal */}
      {showDrawerModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4"
          onClick={() => setShowDrawerModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md border border-slate-200 shadow-2xl p-5 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#152238]">Counter Cash Drawer</h2>
                <p className="text-xs text-[#586780]">Morning float, petty cash-out & shift reconciliation</p>
              </div>
              <button
                type="button"
                onClick={() => setShowDrawerModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#f8fafc] border border-[#e0e6ee]">
                <span className="text-[#586780] block">Opening cash</span>
                <strong className="text-base text-[#152238]">₹{cashSummary.openingCash.toLocaleString('en-IN')}</strong>
              </div>
              <div className="p-3 rounded-xl bg-[#f8fafc] border border-[#e0e6ee]">
                <span className="text-[#586780] block">COD / Cash sales</span>
                <strong className="text-base text-emerald-700">+ ₹{cashSummary.cashSales.toLocaleString('en-IN')}</strong>
              </div>
              <div className="p-3 rounded-xl bg-[#f8fafc] border border-[#e0e6ee]">
                <span className="text-[#586780] block">Petty cash-out</span>
                <strong className="text-base text-rose-600">- ₹{cashSummary.cashOut.toLocaleString('en-IN')}</strong>
              </div>
              <div className="p-3 rounded-xl bg-[#123f84] text-white">
                <span className="text-[#d6e8ff] block">Expected drawer</span>
                <strong className="text-base">₹{cashSummary.expectedDrawerCash.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            <form onSubmit={handleSaveOpeningCash} className="space-y-2 pt-1 border-t border-slate-100">
              <label className="block text-xs font-semibold text-[#152238]">Update Morning Opening Cash (₹)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  value={openingInput}
                  onChange={(e) => setOpeningInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-xs font-bold outline-none focus:border-[#164ca2]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#164ca2] text-white text-xs font-semibold hover:bg-[#0f3d85]"
                >
                  Save
                </button>
              </div>
            </form>

            <form onSubmit={handleRecordCashOut} className="space-y-2 pt-2 border-t border-slate-100">
              <label className="block text-xs font-semibold text-[#152238]">Record Petty Cash-Out (Milk, Ice, Change)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  placeholder="Amount (₹)"
                  value={cashOutAmount}
                  onChange={(e) => setCashOutAmount(e.target.value)}
                  className="w-28 px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-xs font-bold outline-none focus:border-[#164ca2]"
                />
                <input
                  type="text"
                  placeholder="Reason / note"
                  value={cashOutNote}
                  onChange={(e) => setCashOutNote(e.target.value)}
                  className="flex-1 px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-xs font-medium outline-none focus:border-[#164ca2]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                >
                  Deduct
                </button>
              </div>
            </form>

            {/* End-of-Day Shift Close, Staff Float Recovery & Management Remittance */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-emerald-800 block text-[10.5px] font-semibold">Staff Take-Back (Initial)</span>
                  <strong className="text-sm text-emerald-900 tabular-nums">
                    ₹{cashSummary.openingCash.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="p-2.5 rounded-xl bg-[#eef4ff] border border-[#c7d9f7]">
                  <span className="text-[#164ca2] block text-[10.5px] font-semibold">Payable to Management</span>
                  <strong className="text-sm text-[#152238] tabular-nums">
                    ₹{Math.max(0, cashSummary.cashSales - cashSummary.cashOut).toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#152238]">Close Day &amp; Settle (Z-Report)</label>
                {actualCountedInput.trim() !== '' && !Number.isNaN(parseFloat(actualCountedInput)) && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      parseFloat(actualCountedInput) - cashSummary.expectedDrawerCash === 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : parseFloat(actualCountedInput) - cashSummary.expectedDrawerCash > 0
                        ? 'bg-blue-50 text-[#164ca2]'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {parseFloat(actualCountedInput) - cashSummary.expectedDrawerCash >= 0 ? '+' : ''}
                    ₹{(parseFloat(actualCountedInput) - cashSummary.expectedDrawerCash).toLocaleString('en-IN')} variance
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  placeholder="Actual counted cash (₹)"
                  value={actualCountedInput}
                  onChange={(e) => setActualCountedInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-xs font-bold outline-none focus:border-[#164ca2]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const parsed = parseFloat(actualCountedInput);
                    const counted = Number.isNaN(parsed) ? null : parsed;
                    await apiFetch('/api/counter/cash-register/settle', {
                      method: 'POST',
                      body: JSON.stringify({
                        settledBy: activeWorker,
                        actualCountedCash: counted,
                      }),
                    }).catch(() => {});
                    await fetchCashRegister();
                    printShiftZReport(cashSummary, counted, activeWorker);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#152238] hover:bg-[#0f172a] text-white text-xs font-bold cursor-pointer"
                >
                  <Printer size={13} />
                  Settle &amp; Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Instant Custom / Ad-hoc Item Modal */}
      {showCustomItemModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4"
          onClick={() => setShowCustomItemModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-sm border border-slate-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#152238]">Instant Custom Item</h2>
                <p className="text-xs text-[#586780]">Bill any item even if not in catalog</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomItemModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddCustomItem} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#152238] mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g. Special Parcel Meals"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    placeholder="50"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-bold outline-none focus:border-[#164ca2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-bold outline-none focus:border-[#164ca2]"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveCustomToMenu}
                  onChange={(e) => setSaveCustomToMenu(e.target.checked)}
                  className="w-4 h-4 accent-[#164ca2]"
                />
                <span className="font-semibold text-[#152238]">Also save item to menu catalog</span>
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white font-bold cursor-pointer"
              >
                Add to Bill
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Held / Parked Bills Modal */}
      {showHeldModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4"
          onClick={() => setShowHeldModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md border border-slate-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#152238]">Held / Parked Bills</h2>
                <p className="text-xs text-[#586780]">Resume a paused order or discard it</p>
              </div>
              <button
                type="button"
                onClick={() => setShowHeldModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {heldBills.map((bill) => {
                const billTotal = bill.cart.reduce((s, i) => s + i.price * i.quantity, 0);
                return (
                  <div
                    key={bill.id}
                    className="p-3 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#152238] truncate">{bill.label}</div>
                      <div className="text-[11px] text-[#64748b] truncate">
                        {bill.cart.length} items · ₹{billTotal.toLocaleString('en-IN')} · {bill.paymentMethod}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleResumeHeldBill(bill.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#164ca2] text-white text-xs font-bold hover:bg-[#0f3d85] cursor-pointer"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeldBills((prev) => prev.filter((b) => b.id !== bill.id))}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Printer Configuration Modal */}
      {showPrinterModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-[100] flex items-center justify-center p-4"
          onClick={() => setShowPrinterModal(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md border border-slate-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#eaf1ff] text-[#164ca2] flex items-center justify-center">
                  <Printer size={18} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#152238]">Printer Configuration</h2>
                  <p className="text-xs text-[#586780]">Thermal receipt width, auto-print &amp; copies</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPrinterModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePrinterConfig} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#152238] mb-1">Printer Label</label>
                <input
                  type="text"
                  value={printerConfig.printerName}
                  onChange={(e) => setPrinterConfig({ ...printerConfig, printerName: e.target.value })}
                  className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Paper Width</label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#f1f5f9] border border-[#e2e8f0]">
                    {(['58mm', '80mm'] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setPrinterConfig({ ...printerConfig, paperWidth: w })}
                        className={`py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                          printerConfig.paperWidth === w
                            ? 'bg-[#164ca2] text-white'
                            : 'text-[#475569] hover:text-[#152238]'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Copies / Order</label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#f1f5f9] border border-[#e2e8f0]">
                    {([1, 2] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setPrinterConfig({ ...printerConfig, copies: c })}
                        className={`py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                          printerConfig.copies === c
                            ? 'bg-[#164ca2] text-white'
                            : 'text-[#475569] hover:text-[#152238]'
                        }`}
                      >
                        {c} {c === 1 ? 'Copy' : 'Copies'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Receipt Header</label>
                  <input
                    type="text"
                    value={printerConfig.headerTitle}
                    onChange={(e) => setPrinterConfig({ ...printerConfig, headerTitle: e.target.value })}
                    className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#152238] mb-1">Footer Note</label>
                  <input
                    type="text"
                    value={printerConfig.footerNote}
                    onChange={(e) => setPrinterConfig({ ...printerConfig, footerNote: e.target.value })}
                    className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] cursor-pointer">
                <div>
                  <div className="font-bold text-[#152238]">Auto-Print on Order Creation</div>
                  <div className="text-[11px] text-[#64748b]">Automatically send bill to printer when order is placed</div>
                </div>
                <input
                  type="checkbox"
                  checked={printerConfig.autoPrintOnOrder}
                  onChange={(e) => setPrinterConfig({ ...printerConfig, autoPrintOnOrder: e.target.checked })}
                  className="w-4 h-4 accent-[#164ca2]"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] cursor-pointer">
                <div>
                  <div className="font-bold text-[#152238]">Print Customer Name</div>
                  <div className="text-[11px] text-[#64748b]">Include student/staff or walk-in name on receipt</div>
                </div>
                <input
                  type="checkbox"
                  checked={printerConfig.showCustomerDetails}
                  onChange={(e) => setPrinterConfig({ ...printerConfig, showCustomerDetails: e.target.checked })}
                  className="w-4 h-4 accent-[#164ca2]"
                />
              </label>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleTestPrint}
                  className="px-4 py-2.5 rounded-xl border border-[#dce3ec] text-[#152238] font-bold hover:bg-[#f2f5f9] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer size={14} /> Test Print
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white font-bold cursor-pointer"
                >
                  Save Printer Config
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default POS;
