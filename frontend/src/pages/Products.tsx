import { apiFetch } from '../api';
import React, { useState, useEffect, useRef } from 'react';
import { Plus, X, Search, Filter, MoreVertical, RefreshCw, Edit2, Power, PowerOff, Tag, Package, Image as ImageIcon, Barcode, DollarSign, ChevronDown, Clock, Check, Trash2, Database, AlertCircle, Sparkles } from 'lucide-react';
import Pagination from '../components/Pagination';
import { getCategoryPrefix, generateNextProductId, checkProductIdConflict, type ConflictingProductInfo } from '../utils/productIdGenerator';
import { getDisplayImageUrl } from '../utils/imageUrl';

interface ProductSession {
  id?: number;
  dayOfWeek: string;
  active: boolean;
  startTime: string;
  endTime: string;
}

interface Product {
  id?: number;
  productId: string;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  price: number;
  offerPrice: number;
  discountPercent: number;
  discountAmount: number;
  counter: string;
  tag: string;
  parcelCharges: number;
  barcode: string;
  attributesOptional: boolean;
  veg: boolean;
  hasAllergy: boolean;
  parcelNotAllowed: boolean;
  sessionOptional: boolean;
  sessions: ProductSession[];
  imageData: string;
  active: boolean;
  stock: number;
  stalls?: { id: number; name: string }[];
  parcellable?: boolean;
}

interface Stall {
  id: number;
  name: string;
  baseItems?: { id: number; name: string }[];
}

interface BaseItem {
  id: number;
  name: string;
}

interface ScrapedImage {
  title: string;
  url: string;
  thumbnail?: string;
  source?: string;
}

const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const getDefaultSessions = (): ProductSession[] => 
  DAYS.map(day => ({ dayOfWeek: day, active: true, startTime: '00:00', endTime: '23:59' }));

const emptyProduct: Product = {
  productId: '',
  name: '',
  category: '',
  description: '',
  basePrice: 0,
  price: 0,
  offerPrice: 0,
  discountPercent: 0,
  discountAmount: 0,
  counter: '',
  tag: '',
  parcelCharges: 0,
  barcode: '',
  attributesOptional: false,
  veg: true,
  hasAllergy: false,
  parcelNotAllowed: false,
  sessionOptional: false,
  sessions: getDefaultSessions(),
  imageData: '',
  active: true,
  stock: 0,
  parcellable: false
};

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [allCatalogProducts, setAllCatalogProducts] = useState<Product[]>([]);
  const [baseItems, setBaseItems] = useState<BaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<Product>(emptyProduct);
  const [allStalls, setAllStalls] = useState<Stall[]>([]);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Custom Product ID & Conflict States
  const [isCustomId, setIsCustomId] = useState(false);
  const [idConflict, setIdConflict] = useState<{
    hasConflict: boolean;
    conflictingProduct?: ConflictingProductInfo;
    message?: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Image Scraper States
  const [imageSearchQuery, setImageSearchQuery] = useState('');
  const [scrapedImages, setScrapedImages] = useState<ScrapedImage[]>([]);
  const [isSearchingImages, setIsSearchingImages] = useState(false);
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);
  const [imageSearchError, setImageSearchError] = useState<string | null>(null);
  const [sessionDownloadedImages, setSessionDownloadedImages] = useState<string[]>([]);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allCatalogProductIds = allCatalogProducts.map(p => p.productId).filter(Boolean);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset to first page when search changes
  useEffect(() => {
    setCurrentPage(0);
  }, [debouncedSearchTerm]);

  useEffect(() => {
    fetchProducts();

    if (import.meta.env.MODE === 'showcase') return;
    // SSE Real-time stock updates
    const host = window.location.hostname;
    const eventSource = new EventSource(`http://${host}:8080/api/stock/stream`);

    eventSource.addEventListener('stockUpdate', (event: any) => {
      try {
        const update = JSON.parse(event.data);
        setProducts(prevProducts => 
          prevProducts.map(p => 
            p.id === update.productId ? { ...p, stock: update.stock } : p
          )
        );
      } catch (err) {
        console.error('Error processing stock update:', err);
      }
    });

    return () => {
      eventSource.close();
    };
  }, [currentPage, pageSize, debouncedSearchTerm]);

  useEffect(() => {
    fetchBaseItems();
    fetchAllStalls();
    fetchAllCatalogProducts();
    
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const host = window.location.hostname;
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('size', pageSize.toString());
      if (debouncedSearchTerm) {
        params.append('search', debouncedSearchTerm);
      }

      const response = await apiFetch(`http://${host}:8080/api/products?${params.toString()}`);
      const data = await response.json();
      if (data && data.content) {
        setProducts(data.content);
        setTotalElements(data.totalElements);
      } else {
        setProducts([]);
        setTotalElements(0);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllCatalogProducts = async () => {
    try {
      const host = window.location.hostname;
      const response = await apiFetch(`http://${host}:8080/api/products?size=1000`);
      const data = await response.json();
      if (data && data.content) {
        setAllCatalogProducts(data.content);
      }
    } catch (error) {
      console.error('Error fetching catalog products:', error);
    }
  };

  const fetchBaseItems = async () => {
    try {
      const response = await apiFetch('http://localhost:8080/api/base-items?size=100');
      const data = await response.json();
      setBaseItems(data.content || data);
    } catch (error) {
      console.error('Error fetching base items:', error);
    }
  };

  const fetchAllStalls = async () => {
    try {
      const response = await apiFetch('http://localhost:8080/api/stalls');
      const data = await response.json();
      setAllStalls(data);
    } catch (error) {
      console.error('Error fetching stalls:', error);
    }
  };

  const validateProductId = async (id: string, category: string, excludeId?: number | null) => {
    if (!id || !id.trim()) {
      setIdConflict(null);
      return;
    }

    const trimmed = id.trim();

    // 1. In-memory check against known catalog products for instant UI feedback
    const clientCheck = checkProductIdConflict(trimmed, allCatalogProducts, excludeId);
    if (clientCheck.hasConflict) {
      setIdConflict({
        hasConflict: true,
        conflictingProduct: clientCheck.conflictingProduct,
        message: `Product ID "${trimmed}" is already assigned to "${clientCheck.conflictingProduct?.name}"${clientCheck.conflictingProduct?.category ? ` in category "${clientCheck.conflictingProduct.category}"` : ''}. Please change the Product ID for this conflicting product.`
      });
      return;
    } else {
      setIdConflict(null);
    }

    // 2. Authoritative check via backend API endpoint (/api/products/check-id)
    try {
      const host = window.location.hostname;
      const params = new URLSearchParams();
      params.append('productId', trimmed);
      if (excludeId) {
        params.append('excludeId', excludeId.toString());
      }
      const res = await apiFetch(`http://${host}:8080/api/products/check-id?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (!data.available) {
          setIdConflict({
            hasConflict: true,
            conflictingProduct: {
              productId: data.conflictingProductId,
              name: data.conflictingProductName,
              category: data.conflictingCategory
            },
            message: `Product ID "${trimmed}" is already assigned to "${data.conflictingProductName}"${data.conflictingCategory ? ` in category "${data.conflictingCategory}"` : ''}. Please change the Product ID for this conflicting product.`
          });
        }
      }
    } catch (err) {
      console.error('Error checking product ID uniqueness:', err);
    }
  };

  const safeDeleteServerImage = async (imageUrl: string) => {
    if (!imageUrl || (!imageUrl.includes('/uploads/food-images/') && !imageUrl.includes('food-images'))) return;
    try {
      const host = window.location.hostname;
      await apiFetch(`http://${host}:8080/api/products/images/delete?imageUrl=${encodeURIComponent(imageUrl)}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.error('Error deleting server image:', err);
    }
  };

  const handleSearchImages = async (queryToSearch?: string) => {
    const query = (queryToSearch !== undefined ? queryToSearch : imageSearchQuery).trim();
    if (!query) {
      setImageSearchError('Please enter an item name or search query.');
      return;
    }
    setIsSearchingImages(true);
    setImageSearchError(null);
    try {
      const host = window.location.hostname;
      const res = await apiFetch(`http://${host}:8080/api/products/images/search?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setScrapedImages(data || []);
        if (!data || data.length === 0) {
          setImageSearchError('No images found. Try a different search term.');
        }
      } else {
        setImageSearchError('Failed to search images.');
      }
    } catch (err) {
      console.error('Error searching images:', err);
      setImageSearchError('Could not connect to image search service.');
    } finally {
      setIsSearchingImages(false);
    }
  };

  const handleSelectScrapedImage = async (img: ScrapedImage) => {
    setIsDownloadingImage(true);
    setImageSearchError(null);
    try {
      const host = window.location.hostname;
      const res = await apiFetch(`http://${host}:8080/api/products/images/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: img.url,
          productName: formData.name || imageSearchQuery || 'food'
        })
      });
      if (res.ok) {
        const data = await res.json();
        const savedPath = data.relativePath || data.imageUrl;
        if (savedPath) {
          // If previous image was downloaded during this unsaved session, clean it up
          if (formData.imageData && sessionDownloadedImages.includes(formData.imageData)) {
            safeDeleteServerImage(formData.imageData);
          }
          setSessionDownloadedImages(prev => [...prev, savedPath]);
          setFormData(prev => ({ ...prev, imageData: savedPath }));
        }
      } else {
        setImageSearchError('Failed to download image. Please try another one.');
      }
    } catch (err) {
      console.error('Error downloading image:', err);
      setImageSearchError('Failed to download image.');
    } finally {
      setIsDownloadingImage(false);
    }
  };

  const handleRemoveImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const currentImg = formData.imageData;
    setFormData(prev => ({ ...prev, imageData: '' }));

    // If the image was downloaded in this session, delete it immediately from the server
    if (currentImg && sessionDownloadedImages.includes(currentImg)) {
      safeDeleteServerImage(currentImg);
      setSessionDownloadedImages(prev => prev.filter(img => img !== currentImg));
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCloseModal = () => {
    // Clean up any images downloaded during this session that were not saved
    const originalImage = editingProduct?.imageData;
    for (const imgPath of sessionDownloadedImages) {
      if (imgPath !== originalImage) {
        safeDeleteServerImage(imgPath);
      }
    }
    setSessionDownloadedImages([]);
    setScrapedImages([]);
    setImageSearchQuery('');
    setImageSearchError(null);
    setShowModal(false);
  };

  const handleAddNewProduct = () => {
    setEditingProduct(null);
    setSubmitError(null);
    setIsCustomId(false);
    setIdConflict(null);
    setScrapedImages([]);
    setImageSearchQuery('');
    setImageSearchError(null);
    setSessionDownloadedImages([]);

    const defaultCategory = baseItems.length > 0 ? baseItems[0].name : '';
    const initialId = defaultCategory 
      ? generateNextProductId(defaultCategory, allCatalogProductIds)
      : '';

    setFormData({
      ...emptyProduct,
      category: defaultCategory,
      productId: initialId
    });

    if (initialId) {
      validateProductId(initialId, defaultCategory, null);
    }

    setShowModal(true);
  };

  const handleCategoryChange = (newCategory: string) => {
    if (!isCustomId || !formData.productId) {
      const nextId = generateNextProductId(newCategory, allCatalogProductIds);
      setFormData(prev => ({
        ...prev,
        category: newCategory,
        productId: nextId
      }));
      validateProductId(nextId, newCategory, editingProduct?.id || null);
    } else {
      setFormData(prev => ({ ...prev, category: newCategory }));
      validateProductId(formData.productId, newCategory, editingProduct?.id || null);
    }
  };

  const handleProductIdChange = (newId: string) => {
    setIsCustomId(true);
    setSubmitError(null);
    setFormData(prev => ({ ...prev, productId: newId }));
    validateProductId(newId, formData.category, editingProduct?.id || null);
  };

  const handleRegenerateId = () => {
    const nextId = generateNextProductId(formData.category, allCatalogProductIds);
    setIsCustomId(false);
    setSubmitError(null);
    setFormData(prev => ({ ...prev, productId: nextId }));
    validateProductId(nextId, formData.category, editingProduct?.id || null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (idConflict?.hasConflict) {
      setSubmitError(idConflict.message || `Product ID "${formData.productId}" conflicts with an existing product. Please change the Product ID.`);
      return;
    }

    const host = window.location.hostname;
    const url = editingProduct 
      ? `http://${host}:8080/api/products/${editingProduct.id}`
      : `http://${host}:8080/api/products`;
    const method = editingProduct ? 'PUT' : 'POST';

    try {
      const response = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.status === 409) {
        const errorData = await response.json().catch(() => ({}));
        const msg = errorData.message || `Product ID "${formData.productId}" is already in use. Please change the product ID.`;
        setSubmitError(msg);
        setIdConflict({
          hasConflict: true,
          conflictingProduct: {
            productId: errorData.conflictingProductId || formData.productId,
            name: errorData.conflictingProductName || 'Existing product'
          },
          message: msg
        });
        return;
      }

      if (response.ok) {
        setShowModal(false);
        setEditingProduct(null);
        setFormData(emptyProduct);
        setIdConflict(null);
        setSubmitError(null);
        setSessionDownloadedImages([]);
        setScrapedImages([]);
        setImageSearchQuery('');
        setImageSearchError(null);
        fetchProducts();
        fetchAllCatalogProducts();
      } else {
        const errorText = await response.text();
        setSubmitError(`Failed to save product: ${errorText}`);
      }
    } catch (error) {
      console.error('Error saving product:', error);
      setSubmitError('Failed to save product due to connection error.');
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setSubmitError(null);
    setIsCustomId(true);
    setIdConflict(null);
    setScrapedImages([]);
    const initialSearch = product.name || '';
    setImageSearchQuery(initialSearch);
    setImageSearchError(null);
    setSessionDownloadedImages([]);
    setFormData({
      ...product,
      counter: product.counter || product.stalls?.[0]?.name || '',
      stock: product.stock ?? 0,
      sessions: product.sessions && product.sessions.length > 0 ? product.sessions : getDefaultSessions()
    });
    setShowModal(true);
    setOpenMenuId(null);

    // Auto-search images for this product so user can immediately browse or change images
    if (initialSearch) {
      handleSearchImages(initialSearch);
    }
  };

  const handleToggleActive = async (product: Product) => {
    try {
      const response = await apiFetch(`http://localhost:8080/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...product, active: !product.active }),
      });
      if (response.ok) {
        fetchProducts();
        setOpenMenuId(null);
        setSelectedProduct(prev => prev && prev.id === product.id ? { ...prev, active: !prev.active } : prev);
      }
    } catch (error) {
      console.error('Error toggling active status:', error);
    }
  };

  const handleToggleStock = async (product: Product) => {
    try {
      const response = await apiFetch(`http://localhost:8080/api/products/${product.id}/toggle-stock`, {
        method: 'PATCH',
      });
      if (response.ok) {
        fetchProducts();
        setOpenMenuId(null);
        setSelectedProduct(prev => prev && prev.id === product.id ? { ...prev, stock: prev.stock > 0 ? 0 : 10 } : prev);
      }
    } catch (error) {
      console.error('Error toggling stock status:', error);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Are you sure you want to delete ${product.name}?`)) return;
    try {
      const response = await apiFetch(`http://localhost:8080/api/products/${product.id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        fetchProducts();
        setOpenMenuId(null);
        setSelectedProduct(prev => prev && prev.id === product.id ? null : prev);
      }
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (formData.imageData && sessionDownloadedImages.includes(formData.imageData)) {
        safeDeleteServerImage(formData.imageData);
        setSessionDownloadedImages(prev => prev.filter(img => img !== formData.imageData));
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, imageData: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const updateSession = (index: number, updates: Partial<ProductSession>) => {
    const newSessions = [...formData.sessions];
    newSessions[index] = { ...newSessions[index], ...updates };
    setFormData({ ...formData, sessions: newSessions });
  };

  return (
    <div className="p-8 font-inter">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#1e293b]">Products</h1>
          <p className="text-sm text-[#64748b]">Manage your product catalog and inventory</p>
        </div>
        <button
          onClick={handleAddNewProduct}
          className="bg-[#001828] text-white px-4 py-2 rounded-xl flex items-center gap-2 shadow-lg shadow-[#001828]/20 hover:scale-[1.02] active:scale-95 transition-all"
        >
          <Plus size={20} />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#e2e8f0] mb-6 flex flex-wrap gap-4 items-center justify-between shadow-sm">
        <div className="flex gap-4 items-center flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" size={18} />
            <input 
              type="text" 
              placeholder="Search products..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-[#e2e8f0] rounded-lg text-sm focus:outline-none focus:border-[#001828]/30 transition-all"
            />
          </div>
        </div>
        <button onClick={fetchProducts} className="p-2 text-[#64748b] hover:bg-gray-100 rounded-lg transition-all">
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#e2e8f0] shadow-sm mb-6">
        <div className="overflow-x-visible">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-[#e2e8f0]">
                <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Product Info</th>
                <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Category</th>
                <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Selling at</th>
                <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Price Details</th>
                <th className="px-6 py-4 text-xs font-bold text-[#64748b] uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-[#64748b]"><RefreshCw className="animate-spin inline mr-2" />Loading...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-[#64748b]">No products found</td></tr>
              ) : products.map((product) => (
                <tr
                  key={product.id}
                  onClick={() => setSelectedProduct(product)}
                  className="hover:bg-slate-50/80 transition-all cursor-pointer"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {product.imageData ? (
                        <img 
                          src={getDisplayImageUrl(product.imageData)} 
                          alt={product.name} 
                          className="w-10 h-10 rounded-lg object-cover bg-gray-100 border border-gray-100 shrink-0" 
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            if (e.currentTarget.nextElementSibling) {
                              (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'flex';
                            }
                          }}
                        />
                      ) : null}
                      <div 
                        className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-[#001828] border border-gray-200/60 shrink-0"
                        style={{ display: product.imageData ? 'none' : 'flex' }}
                      >
                        <Package size={20} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1e293b]">{product.name}</p>
                        <p className="text-[11px] text-[#64748b]">ID: {product.productId || 'N/A'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-semibold">{product.category}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {(() => {
                        // Combine direct stalls with stalls that have this product's category in their baseItems
                        const directStalls = product.stalls || [];
                        const indirectStalls = allStalls.filter(s => 
                          s.baseItems?.some(bi => bi.name.toLowerCase() === product.category?.toLowerCase())
                        ).map(s => ({ id: s.id, name: s.name }));

                        // Unique stalls by ID
                        const combinedStalls = Array.from(
                          new Map([...directStalls, ...indirectStalls].map(s => [s.id, s])).values()
                        );

                        return combinedStalls.length > 0 ? (
                          combinedStalls.map(stall => (
                            <span key={stall.id} className="px-2 py-0.5 bg-purple-50 text-purple-600 rounded-md text-[10px] font-bold border border-purple-100 italic whitespace-nowrap">
                              {stall.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-[#94a3b8] italic">Not Assigned</span>
                        );
                      })()}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-[#1e293b]">₹{product.price}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold w-fit ${product.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${product.active ? 'bg-green-500' : 'bg-gray-400'}`} />
                        {product.active ? 'Active' : 'Inactive'}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold w-fit ${product.stock > 0 ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}`}>
                        <Database size={12} />
                        {product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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

      {/* Product Details & Actions Drawer */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-[90] bg-slate-900/30 flex justify-end"
          onClick={() => setSelectedProduct(null)}
          role="dialog"
          aria-modal="true"
        >
          <aside
            className="w-full max-w-md bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                  {selectedProduct.imageData ? (
                    <img
                      src={getDisplayImageUrl(selectedProduct.imageData)}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package size={20} className="text-[#164ca2]" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 truncate">{selectedProduct.name}</h2>
                  <p className="text-xs text-slate-500 font-medium">
                    ID: {selectedProduct.productId || 'N/A'} · {selectedProduct.category}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const prod = selectedProduct;
                  setSelectedProduct(null);
                  handleEdit(prod);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#164ca2] text-white hover:bg-[#0f3d85]"
              >
                <Edit2 size={13} /> Edit Product
              </button>
              <button
                type="button"
                onClick={() => handleToggleStock(selectedProduct)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <Database size={13} className={selectedProduct.stock > 0 ? 'text-orange-500' : 'text-emerald-600'} />
                {selectedProduct.stock > 0 ? 'Mark Out of Stock' : 'Mark In Stock'}
              </button>
              <button
                type="button"
                onClick={() => handleToggleActive(selectedProduct)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                {selectedProduct.active ? (
                  <><PowerOff size={13} className="text-rose-500" /> Deactivate</>
                ) : (
                  <><Power size={13} className="text-emerald-600" /> Activate</>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(selectedProduct)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-rose-200 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 size={13} /> Delete
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-[11px] text-slate-400 font-semibold">Price</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">₹{selectedProduct.price}</div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="text-[11px] text-slate-400 font-semibold">Stock</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">
                    {selectedProduct.stock > 0 ? `${selectedProduct.stock} units` : 'Out of stock'}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <div className="text-[11px] text-slate-400 font-semibold">Status & Tags</div>
                <div className="flex flex-wrap gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${selectedProduct.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {selectedProduct.active ? 'Active' : 'Inactive'}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                    {selectedProduct.veg ? 'Veg' : 'Non-Veg'}
                  </span>
                  {selectedProduct.parcellable && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                      Parcellable
                    </span>
                  )}
                </div>
              </div>

              {selectedProduct.description && (
                <div className="p-4 rounded-xl border border-slate-200 bg-white">
                  <div className="text-[11px] text-slate-400 font-semibold mb-1">Description</div>
                  <p className="text-sm text-slate-700 leading-relaxed">{selectedProduct.description}</p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Product Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-[#001828]/35 backdrop-blur-xs z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e2e8f0] flex justify-between items-center bg-white shrink-0">
              <h2 className="text-lg font-bold text-[#1e293b]">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <button type="button" onClick={handleCloseModal} className="p-2 hover:bg-slate-100 rounded-lg text-[#64748b]"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto p-6">
              {/* Form-level Error Banner */}
              {submitError && (
                <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-2xl flex items-start gap-3 text-red-800 text-sm animate-in fade-in shadow-sm">
                  <AlertCircle className="text-red-600 shrink-0 mt-0.5" size={20} />
                  <div className="flex-1">
                    <p className="font-bold text-red-900">Action Required</p>
                    <p className="text-xs mt-0.5 leading-relaxed">{submitError}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-4">
                  {/* Category Selection (first, so it can auto-populate Product ID prefix) */}
                  <div>
                    <label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Category *</label>
                    <select 
                      required 
                      value={formData.category} 
                      onChange={(e) => handleCategoryChange(e.target.value)} 
                      className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-semibold text-[#152238] focus:bg-white focus:ring-2 focus:ring-[#164ca2]/15 focus:border-[#164ca2] transition-all outline-none"
                    >
                      <option value="">Select Category</option>
                      {baseItems.map(item => <option key={item.id} value={item.name}>{item.name}</option>)}
                    </select>
                  </div>

                  {/* Product ID (Editable, with auto-generation and conflict detection) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] uppercase font-bold text-[#64748b]">
                        Product ID {isCustomId ? '(Manual)' : '(Auto-generated)'} *
                      </label>
                      <button
                        type="button"
                        onClick={handleRegenerateId}
                        title="Auto-generate next sequential ID for selected category"
                        className="text-[10px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <RefreshCw size={12} />
                        <span>Auto-Generate</span>
                      </button>
                    </div>
                    <div className="relative">
                      <input 
                        type="text" 
                        required
                        value={formData.productId} 
                        onChange={(e) => handleProductIdChange(e.target.value)}
                        placeholder={formData.category ? `e.g. ${getCategoryPrefix(formData.category)}001` : 'e.g. BF001, L001'}
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-sm font-mono font-bold transition-all outline-none uppercase ${
                          idConflict?.hasConflict 
                            ? 'border-red-500 bg-red-50/50 text-red-900 focus:border-red-600 focus:ring-2 focus:ring-red-100' 
                            : 'border-[#cbd5e1] bg-[#f8fafc] text-[#152238] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15'
                        }`} 
                      />
                      {idConflict?.hasConflict && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 pointer-events-none">
                          <AlertCircle size={18} />
                        </div>
                      )}
                    </div>

                    {/* Conflict Alert Box */}
                    {idConflict?.hasConflict && (
                      <div className="mt-2.5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-xs text-red-700 animate-in fade-in duration-200 shadow-sm">
                        <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="font-bold text-red-900 text-xs">Product ID Conflict Detected</p>
                          <p className="mt-1 text-[11px] leading-relaxed">
                            Product ID <span className="font-mono font-black bg-red-100 px-1.5 py-0.5 rounded text-red-900 border border-red-200">"{formData.productId}"</span> is already assigned to <span className="font-bold underline">"{idConflict.conflictingProduct?.name}"</span>{idConflict.conflictingProduct?.category ? ` in "${idConflict.conflictingProduct.category}"` : ''}.
                          </p>
                          <p className="mt-1.5 font-bold text-[11px] text-red-800">
                            👉 Please change the Product ID for this conflicting product.
                          </p>
                          <button
                            type="button"
                            onClick={handleRegenerateId}
                            className="mt-2 px-2.5 py-1 bg-red-100 hover:bg-red-200 border border-red-300 text-red-800 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1.5 w-fit cursor-pointer"
                          >
                            <RefreshCw size={12} />
                            <span>Change to next available ID ({generateNextProductId(formData.category, allCatalogProductIds)})</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Category Prefix Guidance */}
                    {!idConflict?.hasConflict && formData.category && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#64748b]">
                        <span>Prefix for <strong>{formData.category}</strong>:</span>
                        <span className="font-mono font-bold bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200">{getCategoryPrefix(formData.category)}</span>
                        <span className="text-[10px] text-[#94a3b8]">(e.g. {getCategoryPrefix(formData.category)}001, {getCategoryPrefix(formData.category)}002)</span>
                      </div>
                    )}
                  </div>

                  {/* Product Name */}
                  <div>
                    <label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Product Name *</label>
                    <input required type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-semibold text-[#152238] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 outline-none transition-all" />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Description</label>
                    <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm text-[#152238] resize-none focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 outline-none transition-all" />
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Base Price</label><input type="number" value={formData.basePrice} onChange={(e) => setFormData({ ...formData, basePrice: parseFloat(e.target.value) || 0 })} className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-medium text-[#152238] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 outline-none transition-all" /></div>
                    <div><label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Sale Price (₹)</label><input type="number" value={formData.price} onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })} className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-bold text-[#152238] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 outline-none transition-all" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Discount %</label><input type="number" value={formData.discountPercent} onChange={(e) => setFormData({ ...formData, discountPercent: parseFloat(e.target.value) || 0 })} className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-medium text-[#152238] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 outline-none transition-all" /></div>
                    <div><label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Offer Price</label><input type="number" value={formData.offerPrice} onChange={(e) => setFormData({ ...formData, offerPrice: parseFloat(e.target.value) || 0 })} className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-medium text-[#152238] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 outline-none transition-all" /></div>
                  </div>
                  <div><label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Barcode</label><input type="text" value={formData.barcode} onChange={(e) => setFormData({ ...formData, barcode: e.target.value })} placeholder="Optional" className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm text-[#152238] placeholder:text-slate-400 focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 outline-none transition-all" /></div>
                  <div><label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Stock Quantity</label><input type="number" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })} className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-semibold text-[#152238] focus:bg-white focus:border-[#164ca2] focus:ring-2 focus:ring-[#164ca2]/15 outline-none transition-all" /></div>
                  <div>
                    <label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5">Counter (Stall) *</label>
                    <select 
                      required
                      value={formData.counter} 
                      onChange={(e) => {
                        const stallName = e.target.value;
                        const selectedStall = allStalls.find(s => s.name === stallName);
                        setFormData({ 
                          ...formData, 
                          counter: stallName,
                          stalls: selectedStall ? [{ id: selectedStall.id, name: selectedStall.name }] : []
                        });
                      }} 
                      className="w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl text-sm font-semibold text-[#152238] focus:bg-white focus:ring-2 focus:ring-[#164ca2]/15 focus:border-[#164ca2] transition-all outline-none"
                    >
                      <option value="">Select Stall</option>
                      {allStalls.map(stall => (
                        <option key={stall.id} value={stall.name}>{stall.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] uppercase font-bold text-[#64748b] mb-1.5 ml-1">Choose Product Image</label>
                    
                    {/* Selected Image Preview or Upload Trigger */}
                    <div className="relative border-2 border-dashed border-[#e2e8f0] rounded-2xl p-3 flex flex-col items-center justify-center text-[#94a3b8] bg-gray-50/50 hover:border-[#001828]/30 transition-all min-h-[160px] overflow-hidden">
                      {formData.imageData ? (
                        <div className="relative w-full h-36 flex items-center justify-center group/preview">
                          <img 
                            src={getDisplayImageUrl(formData.imageData)} 
                            alt="Preview" 
                            className="w-full h-full object-contain rounded-xl" 
                            onError={(e) => {
                              // If image fails to load, gracefully indicate it
                              e.currentTarget.style.opacity = '0.5';
                            }}
                          />
                          <div className="absolute top-1 right-1 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              title="Upload different image"
                              className="px-2.5 py-1.5 bg-[#001828] hover:bg-[#002842] text-white rounded-xl shadow-lg transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                            >
                              <ImageIcon size={13} />
                              <span>Replace</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveImage}
                              title="Remove image"
                              className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-lg transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                            >
                              <Trash2 size={13} />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div 
                          onClick={() => fileInputRef.current?.click()}
                          className="flex flex-col items-center justify-center cursor-pointer w-full h-full py-4 hover:scale-[1.02] transition-transform"
                        >
                          <ImageIcon size={32} strokeWidth={1.5} className="mb-2 text-[#94a3b8]" />
                          <p className="text-[11px] font-bold uppercase tracking-wider text-center text-[#64748b]">Upload from device</p>
                          <p className="text-[10px] text-[#94a3b8] mt-0.5">PNG, JPG, WEBP</p>
                        </div>
                      )}
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                  </div>

                  {/* Scrape from Google Images Box */}
                  <div className="border border-[#e2e8f0] bg-white rounded-2xl p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e293b]">
                        <Sparkles size={14} className="text-amber-500 shrink-0" />
                        <span>Search Google Images</span>
                      </div>
                      {formData.name && (
                        <button
                          type="button"
                          onClick={() => {
                            setImageSearchQuery(formData.name);
                            handleSearchImages(formData.name);
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer shrink-0"
                        >
                          Use "{formData.name.length > 14 ? formData.name.slice(0, 12) + '...' : formData.name}"
                        </button>
                      )}
                    </div>

                    {/* Search Input Box */}
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" size={14} />
                        <input
                          type="text"
                          value={imageSearchQuery}
                          onChange={(e) => setImageSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSearchImages();
                            }
                          }}
                          placeholder={formData.name ? `e.g. ${formData.name}` : 'Search other food images...'}
                          className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-[#e2e8f0] rounded-xl text-xs font-medium focus:outline-none focus:border-[#001828]/40"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSearchImages()}
                        disabled={isSearchingImages}
                        className="px-3.5 py-2 bg-[#001828] text-white rounded-xl text-xs font-bold hover:bg-[#002842] disabled:opacity-50 transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {isSearchingImages ? <RefreshCw size={13} className="animate-spin" /> : <Search size={13} />}
                        <span>Search</span>
                      </button>
                    </div>

                    {/* Feedback message */}
                    {imageSearchError && (
                      <p className="text-[11px] text-red-600 font-medium">{imageSearchError}</p>
                    )}

                    {/* Download Indicator */}
                    {isDownloadingImage && (
                      <div className="flex items-center justify-center gap-2 py-3 text-xs font-bold text-blue-700 bg-blue-50 rounded-xl animate-pulse">
                        <RefreshCw size={14} className="animate-spin" />
                        <span>Saving food image...</span>
                      </div>
                    )}

                    {/* Scraped Images Grid */}
                    {scrapedImages.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
                          Scraped images ({scrapedImages.length}): click to select
                        </p>
                        <div className="grid grid-cols-3 gap-2 max-h-52 overflow-y-auto p-1 custom-scrollbar rounded-xl border border-gray-100 bg-gray-50/50">
                          {scrapedImages.map((img, idx) => {
                            const isSelected = formData.imageData && (formData.imageData.includes(encodeURIComponent(img.url)) || formData.imageData.includes(img.url));
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleSelectScrapedImage(img)}
                                disabled={isDownloadingImage}
                                title={img.title || 'Click to select and save'}
                                className={`group/img relative aspect-square rounded-xl border overflow-hidden bg-gray-100 hover:ring-2 hover:ring-[#001828] transition-all cursor-pointer focus:outline-none ${
                                  isSelected ? 'ring-2 ring-[#001828] border-[#001828]' : 'border-[#e2e8f0]'
                                }`}
                              >
                                <img
                                  src={img.thumbnail || img.url}
                                  alt={img.title || 'Food image'}
                                  className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-300"
                                  loading="lazy"
                                  onError={(e) => {
                                    if (img.thumbnail && e.currentTarget.src !== img.url) {
                                      e.currentTarget.src = img.url;
                                    }
                                  }}
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold text-center px-1">
                                  Select & Save
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Advanced Options */}
              <div className="mt-6 p-5 bg-[#f8fafc] rounded-2xl border border-[#cbd5e1] grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-5 items-center">
                <div className="space-y-2.5">
                  <p className="text-[11px] uppercase font-bold text-[#64748b] tracking-wider">Additional Attributes</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2.5 cursor-pointer px-4 py-2.5 bg-white rounded-xl border border-[#cbd5e1] hover:border-[#164ca2] transition-all select-none">
                      <input type="checkbox" checked={!formData.veg} onChange={(e) => setFormData({ ...formData, veg: !e.target.checked })} className="w-4 h-4 rounded accent-[#164ca2]" />
                      <span className="text-xs font-semibold text-[#152238]">Non-Veg</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer px-4 py-2.5 bg-white rounded-xl border border-[#cbd5e1] hover:border-[#164ca2] transition-all select-none">
                      <input type="checkbox" checked={formData.hasAllergy} onChange={(e) => setFormData({ ...formData, hasAllergy: e.target.checked })} className="w-4 h-4 rounded accent-[#164ca2]" />
                      <span className="text-xs font-semibold text-[#152238]">Allergy</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer px-4 py-2.5 bg-white rounded-xl border border-[#cbd5e1] hover:border-[#164ca2] transition-all select-none">
                      <input 
                        type="checkbox" 
                        checked={formData.parcellable} 
                        onChange={(e) => setFormData({ ...formData, parcellable: e.target.checked })} 
                        className="w-4 h-4 rounded accent-[#164ca2]" 
                      />
                      <span className="text-xs font-semibold text-[#152238]">Parcellable</span>
                    </label>
                  </div>
                </div>

                <div className="lg:border-l lg:border-[#cbd5e1] lg:pl-6 flex flex-col gap-2.5 min-w-[220px]">
                  <p className="text-[11px] uppercase font-bold text-[#64748b] tracking-wider">Session Schedule</p>
                  <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white rounded-xl border border-[#cbd5e1]">
                    <span className="text-xs font-semibold text-[#152238]">
                      {formData.sessionOptional ? 'Custom Hours' : 'Always Available'}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={formData.sessionOptional}
                      onClick={() => setFormData({ ...formData, sessionOptional: !formData.sessionOptional })}
                      className={`w-10 h-5 rounded-full relative transition-colors shrink-0 ${formData.sessionOptional ? 'bg-[#164ca2]' : 'bg-slate-300'}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${formData.sessionOptional ? 'translate-x-5' : ''}`} />
                    </button>
                  </div>
                  {formData.sessionOptional && (
                    <button
                      type="button"
                      onClick={() => setShowSessionModal(true)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#164ca2] text-[#164ca2] text-xs font-semibold rounded-xl hover:bg-[#eaf1ff] transition-colors"
                    >
                      <Clock size={14} /> Configure Session Times
                    </button>
                  )}
                </div>
              </div>
              </div>

              <div className="px-6 py-4 border-t border-[#e2e8f0] bg-slate-50/80 flex gap-3 shrink-0">
                <button type="button" onClick={handleCloseModal} className="flex-1 px-6 py-3 border border-[#dce3ec] bg-white text-[#475569] font-semibold text-sm rounded-xl hover:bg-slate-50 transition-all cursor-pointer">Discard</button>
                <button 
                  type="submit" 
                  disabled={!!idConflict?.hasConflict}
                  className={`flex-[2] px-6 py-3 font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 ${
                    idConflict?.hasConflict
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-[#164ca2] text-white hover:bg-[#0f3d85] cursor-pointer'
                  }`}
                >
                  <Package size={18} />
                  <span>{idConflict?.hasConflict ? 'Resolve ID Conflict to Save' : editingProduct ? 'Update Product' : 'Save Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Session Configuration Modal */}
      {showSessionModal && (
        <div className="fixed inset-0 bg-[#001828]/40 backdrop-blur-md z-[110] flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <div className="p-10">
              <h2 className="text-2xl font-bold text-[#1e293b] text-center mb-8">Select the session that the time product show in menu</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[60vh] overflow-y-auto px-2 custom-scrollbar">
                {formData.sessions.map((session, index) => (
                  <div key={session.dayOfWeek} className="p-6 rounded-3xl border-2 border-[#e2e8f0] relative">
                    <div className="flex items-center justify-center gap-3 mb-6">
                      <div 
                        onClick={() => updateSession(index, { active: !session.active })}
                        className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer transition-all ${session.active ? 'bg-[#51133d]' : 'bg-gray-200'}`}
                      >
                        {session.active && <Check size={14} className="text-white" strokeWidth={4} />}
                      </div>
                      <span className="text-lg font-bold text-[#1e293b]">{session.dayOfWeek}</span>
                    </div>
                    
                    <div className="space-y-4 opacity-100 transition-opacity">
                      <div className="relative">
                        <label className="absolute -top-2 left-4 bg-white px-1 text-[10px] font-bold text-[#94a3b8] z-10">Start Time</label>
                        <div className="flex items-center justify-between px-5 py-4 bg-white border border-[#e2e8f0] rounded-2xl">
                          <input 
                            type="time" 
                            disabled={!session.active}
                            value={session.startTime} 
                            onChange={(e) => updateSession(index, { startTime: e.target.value })}
                            className="bg-transparent border-none outline-none text-sm font-bold text-[#1e293b] w-full disabled:text-gray-400" 
                          />
                          <Clock size={18} className="text-[#94a3b8]" />
                        </div>
                      </div>
                      <div className="relative">
                        <label className="absolute -top-2 left-4 bg-white px-1 text-[10px] font-bold text-[#94a3b8] z-10">End Time</label>
                        <div className="flex items-center justify-between px-5 py-4 bg-white border border-[#e2e8f0] rounded-2xl">
                          <input 
                            type="time" 
                            disabled={!session.active}
                            value={session.endTime} 
                            onChange={(e) => updateSession(index, { endTime: e.target.value })}
                            className="bg-transparent border-none outline-none text-sm font-bold text-[#1e293b] w-full disabled:text-gray-400" 
                          />
                          <Clock size={18} className="text-[#94a3b8]" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-4 mt-10 pt-4">
                <button onClick={() => setShowSessionModal(false)} className="px-10 py-4 bg-[#f46d43] text-white font-bold rounded-2xl shadow-lg hover:scale-105 transition-all">Close</button>
                <button onClick={() => setShowSessionModal(false)} className="px-10 py-4 bg-[#3d1351] text-white font-bold rounded-2xl shadow-lg hover:scale-105 transition-all">Submit</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
      ` }} />
    </div>
  );
};

export default Products;
