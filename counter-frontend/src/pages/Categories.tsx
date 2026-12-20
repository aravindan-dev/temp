import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Package,
  Search,
  Plus,
  Edit2,
  X,
  Check,
  ArrowUpRight,
  RefreshCw
} from 'lucide-react';
import { apiFetch } from '../api';

interface CategoryItem {
  id?: number;
  name: string;
  description?: string;
  active?: boolean;
}

const Categories = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<CategoryItem | null>(null);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const [catRes, prodRes] = await Promise.all([
        apiFetch('/api/base-items'),
        apiFetch('/api/products?size=1000'),
      ]);
      if (catRes.ok) {
        const data = await catRes.json();
        setCategories(Array.isArray(data) ? data : data.content || []);
      }
      if (prodRes.ok) {
        const pData = await prodRes.json();
        const counts: Record<string, number> = {};
        (pData?.content || []).forEach((p: any) => {
          const k = String(p.category || '').toLowerCase();
          if (k) counts[k] = (counts[k] || 0) + 1;
        });
        setProductCounts(counts);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCategory?.name?.trim()) return;
    const url = currentCategory?.id
      ? `/api/base-items/${currentCategory.id}`
      : '/api/base-items';
    const method = currentCategory?.id ? 'PUT' : 'POST';

    try {
      const response = await apiFetch(url, {
        method,
        body: JSON.stringify(currentCategory),
      });
      if (response.ok) {
        setIsModalOpen(false);
        fetchCategories();
      }
    } catch (error) {
      console.error('Error saving category:', error);
    }
  };

  const handleToggleActive = async (cat: CategoryItem) => {
    if (!cat.id) return;
    await apiFetch(`/api/base-items/${cat.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...cat, active: !cat.active }),
    });
    fetchCategories();
  };

  const filteredCategories = categories.filter((cat) =>
    (cat.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeCount = categories.filter((c) => c.active !== false).length;

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto p-6 space-y-5 bg-[#f5f7fa]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#152238] tracking-tight">Food Categories</h1>
          <p className="text-xs text-[#586780]">
            Manage menu categories &amp; visibility across Counter POS
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="px-3 py-1.5 rounded-xl bg-white border border-[#dce3ec] text-xs font-semibold text-[#152238]">
            Active: <strong className="text-[#164ca2]">{activeCount}</strong> / {categories.length}
          </span>
          <button
            type="button"
            onClick={fetchCategories}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setCurrentCategory({ name: '', description: '', active: true });
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={14} /> Add Category
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
        <input
          type="text"
          placeholder="Search categories by name…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-white border border-[#dce3ec] rounded-xl text-xs font-medium outline-none focus:border-[#164ca2]"
        />
      </div>

      {/* Categories Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-[#586780]">Loading categories…</div>
      ) : filteredCategories.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#e0e6ee] py-16 text-center text-[#586780]">
          <Layers size={32} className="mx-auto mb-2 opacity-25" />
          <p className="text-sm font-bold text-[#152238]">No categories found</p>
          <p className="text-xs text-[#64748b] mt-0.5">Add a category to organize your menu items.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => {
            const count = productCounts[String(cat.name || '').toLowerCase()] || 0;
            const isActive = cat.active !== false;
            return (
              <div
                key={cat.id || cat.name}
                className="bg-white rounded-2xl border border-[#e0e6ee] p-4 flex flex-col justify-between gap-4 hover:border-[#164ca2]/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#eaf1ff] text-[#164ca2] flex items-center justify-center shrink-0">
                      <Layers size={18} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#152238] truncate">{cat.name}</h3>
                      <p className="text-xs text-[#64748b] truncate">
                        {cat.description || 'Menu category'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>

                <div className="pt-3 border-t border-[#eef2f7] flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#586780]">
                    <Package size={13} className="text-[#164ca2]" />
                    {count} {count === 1 ? 'item' : 'items'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/products?category=${encodeURIComponent(cat.name)}`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f8fafc] border border-[#dce3ec] text-[11px] font-semibold text-[#152238] hover:bg-[#eef4ff] cursor-pointer"
                    >
                      Items
                      <ArrowUpRight size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentCategory(cat);
                        setIsModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#eef4ff] text-[11px] font-bold text-[#164ca2] hover:bg-[#164ca2] hover:text-white transition-colors cursor-pointer"
                    >
                      <Edit2 size={11} />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md border border-slate-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#152238]">
                  {currentCategory?.id ? 'Edit Category' : 'Add Category'}
                </h2>
                <p className="text-xs text-[#586780]">Configure menu category details</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#152238] mb-1">Category Name *</label>
                <input
                  autoFocus
                  required
                  type="text"
                  value={currentCategory?.name || ''}
                  onChange={(e) =>
                    setCurrentCategory({ ...currentCategory, name: e.target.value })
                  }
                  placeholder="e.g. Breakfast"
                  className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#152238] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={currentCategory?.description || ''}
                  onChange={(e) =>
                    setCurrentCategory({
                      ...currentCategory,
                      name: currentCategory?.name || '',
                      description: e.target.value,
                    })
                  }
                  placeholder="Short description of this category…"
                  className="w-full px-3 py-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xl font-medium outline-none focus:border-[#164ca2] resize-none"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] cursor-pointer">
                <div>
                  <div className="font-bold text-[#152238]">Active Visibility</div>
                  <div className="text-[11px] text-[#64748b]">Show this category on the POS menu</div>
                </div>
                <input
                  type="checkbox"
                  checked={currentCategory?.active !== false}
                  onChange={(e) =>
                    setCurrentCategory({
                      ...currentCategory,
                      name: currentCategory?.name || '',
                      active: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#164ca2]"
                />
              </label>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#dce3ec] text-[#152238] font-bold hover:bg-[#f2f5f9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#164ca2] hover:bg-[#0f3d85] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  {currentCategory?.id ? 'Update Category' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
