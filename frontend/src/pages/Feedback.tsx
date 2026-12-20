import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { 
  Star, 
  MessageSquare, 
  TrendingUp, 
  ChevronRight,
  RefreshCw,
  PieChart as PieChartIcon,
  ThumbsUp,
  X,
  Clock,
  BarChart3
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { format } from 'date-fns';
import { useReducedMotion, motion, AnimatePresence } from 'framer-motion';
import Pagination from '../components/Pagination';

interface RatedItem {
  name: string;
  average: number;
  count: number;
}

interface ItemDetail {
  rating: number;
  comment: string;
  date: string;
  userName?: string;
  orderNumber?: string;
}

interface ItemStats {
  averageRating: number;
  totalReviews: number;
  distribution: Array<{
    rating: number;
    count: number;
  }>;
}

interface FeedbackStats {
  averageRating: number;
  distribution: Array<{
    rating: number;
    count: number;
  }>;
  ratedItems: RatedItem[];
}

const Feedback: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [selectedItem, setSelectedItem] = useState<RatedItem | null>(null);
  const [itemDetails, setItemDetails] = useState<ItemDetail[]>([]);
  const [itemStats, setItemStats] = useState<ItemStats | null>(null);
  const [detailsLoading, setItemDetailsLoading] = useState(false);
  const [detailsPage, setDetailsPage] = useState(0);
  const [detailsTotal, setDetailsTotal] = useState(0);
  const [detailsPageSize, setDetailsPageSize] = useState(5);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await apiFetch(`http://${window.location.hostname}:8080/api/feedback/stats`);
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching feedback stats:', error);
    } finally {
      setLoading(false);
    }
  };


  const fetchItemData = async (itemName: string, pageNum: number) => {
    setItemDetailsLoading(true);
    try {
      const [detailsRes, statsRes] = await Promise.all([
        apiFetch(`http://${window.location.hostname}:8080/api/feedback/item-details?productName=${encodeURIComponent(itemName)}&page=${pageNum}&size=${detailsPageSize}`),
        apiFetch(`http://${window.location.hostname}:8080/api/feedback/item-stats?productName=${encodeURIComponent(itemName)}`)
      ]);
      
      const detailsData = await detailsRes.json();
      const statsData = await statsRes.json();
      
      setItemDetails(detailsData?.content || []);
      setDetailsTotal(detailsData?.totalElements || 0);
      setItemStats(statsData);
    } catch (error) {
      console.error('Error fetching item feedback data:', error);
      setItemDetails([]);
    } finally {
      setItemDetailsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);



  useEffect(() => {
    if (selectedItem) {
      fetchItemData(selectedItem.name, detailsPage);
    }
  }, [selectedItem, detailsPage]);

  const COLORS = ['#ef4444', '#f59e0b', '#facc15', '#84cc16', '#22c55e'];
  
  const pieData = (stats?.distribution || []).map(d => ({
    name: `${d.rating} Stars`,
    value: d.count
  })).sort((a, b) => a.name.localeCompare(b.name));

  const renderStars = (rating: number, size = 12) => {
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star 
            key={star} 
            size={size} 
            className={star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} 
          />
        ))}
      </div>
    );
  };

  const handleItemClick = (item: RatedItem) => {
    setSelectedItem(item);
    setDetailsPage(0);
    setItemDetails([]);
  };

  return (
    <div className="p-8 bg-[#f8fafc] min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Food Quality Feedback</h1>
          <p className="text-slate-500 mt-1">Item-wise performance monitoring and anonymous reviews</p>
        </div>
        
        <button 
          onClick={() => fetchStats()}
          className="flex items-center gap-2 bg-white text-slate-600 px-4 py-2 rounded-xl font-bold border border-slate-200 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          Sync Data
        </button>
      </div>

      {!stats ? (
        <div className="flex flex-col items-center justify-center py-32 bg-white rounded-3xl border border-slate-100 shadow-sm">
          <RefreshCw size={48} className="text-indigo-200 animate-spin mb-4" />
          <p className="text-slate-400 font-medium">Aggregating quality data...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-6">
              <div className="p-4 bg-amber-50 text-amber-500 rounded-2xl">
                <Star size={32} fill="currentColor" />
              </div>
              <div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Global Average</p>
                <h2 className="text-4xl font-black text-slate-900">{stats.averageRating.toFixed(1)} <span className="text-lg text-slate-300">/ 5.0</span></h2>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-6">
              <div className="p-4 bg-indigo-50 text-indigo-500 rounded-2xl">
                <MessageSquare size={32} fill="currentColor" />
              </div>
              <div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Rated Products</p>
                <h2 className="text-4xl font-black text-slate-900">{stats?.ratedItems?.length || 0}</h2>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-6">
              <div className="p-4 bg-emerald-50 text-emerald-500 rounded-2xl">
                <ThumbsUp size={32} fill="currentColor" />
              </div>
              <div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Highest Rated</p>
                <h2 className="text-xl font-black text-slate-900 truncate max-w-[200px]">{stats?.ratedItems?.[0]?.name || 'N/A'}</h2>
                <p className="text-[10px] text-emerald-600 font-bold">{stats?.ratedItems?.[0]?.average?.toFixed(1) || '0.0'} avg rating</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Rating Distribution Chart */}
            <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2.5 bg-amber-50 text-amber-500 rounded-xl">
                  <PieChartIcon size={20} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Rating Distribution</h3>
              </div>
              
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie isAnimationActive={!reduceMotion} animationDuration={510}
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                       contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Quality Trend / Top items chart */}
            <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2.5 bg-indigo-50 text-indigo-500 rounded-xl">
                  <TrendingUp size={20} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Top Performing Foods</h3>
              </div>
              
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={(stats?.ratedItems || []).slice(0, 5)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                    <XAxis type="number" domain={[0, 5]} hide />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      axisLine={false} 
                      tickLine={false} 
                      width={120}
                      tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }}
                    />
                    <Tooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar isAnimationActive={!reduceMotion} animationDuration={510} dataKey="average" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Food Items List */}
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-slate-50">
               <h3 className="text-lg font-bold text-slate-900">Product Performance Log</h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Food Item</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Average Rating</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Total Reviews</th>
                    <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(stats?.ratedItems || []).map((item, index) => (
                    <tr 
                      key={index} 
                      className="group hover:bg-slate-50/50 transition-colors cursor-pointer"
                      onClick={() => handleItemClick(item)}
                    >
                      <td className="px-8 py-6">
                        <div className="font-bold text-slate-700">{item.name}</div>
                        <div className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider mt-0.5">Primary Menu</div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-black text-slate-900">{item.average.toFixed(1)}</span>
                          {renderStars(Math.round(item.average))}
                        </div>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <div className="inline-flex items-center px-3 py-1 bg-slate-100 rounded-full text-xs font-bold text-slate-500">
                          {item.count} Feedbacks
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                         <button className="p-2 text-slate-300 group-hover:text-indigo-600 transition-colors">
                            <ChevronRight size={20} />
                         </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedItem(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="relative bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="px-6 py-4 bg-white border-b border-slate-200 flex justify-between items-center gap-4 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-lg font-bold text-[#152238] tracking-tight truncate">{selectedItem.name}</h2>
                    <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-bold">
                      <Star size={12} fill="currentColor" /> {selectedItem.average.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    {selectedItem.count} total reviews
                  </p>
                </div>
                <button 
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Close reviews"
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto flex-1 bg-[#f8fafc] space-y-5">
                <div className="space-y-4">
                  {/* Item Specific Breakdown */}
                  {itemStats && (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200">
                       <div className="flex items-center gap-2.5 mb-4">
                          <div className="w-8 h-8 bg-amber-50 text-amber-600 rounded-lg grid place-items-center shrink-0">
                             <BarChart3 size={16} />
                          </div>
                          <h3 className="text-sm font-bold text-[#152238]">Rating Breakdown</h3>
                       </div>
                       
                       <div className="space-y-2.5">
                          {[5, 4, 3, 2, 1].map(rating => {
                             const dist = itemStats.distribution.find(d => d.rating === rating);
                             const percentage = itemStats.totalReviews > 0 ? ((dist?.count || 0) / itemStats.totalReviews) * 100 : 0;
                             return (
                                <div key={rating} className="flex items-center gap-3">
                                   <span className="text-xs font-semibold text-slate-500 w-12">{rating} Stars</span>
                                   <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                      <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${percentage}%` }}
                                        className="h-full bg-amber-400 rounded-full"
                                      />
                                   </div>
                                   <span className="text-xs font-bold text-slate-700 w-8 text-right tabular-nums">{dist?.count || 0}</span>
                                </div>
                             )
                          })}
                       </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2.5 pt-1">
                     <div className="w-8 h-8 bg-[#eaf2ff] text-[#164ca2] rounded-lg grid place-items-center shrink-0">
                        <MessageSquare size={16} />
                     </div>
                     <h3 className="text-sm font-bold text-[#152238]">Customer Remarks</h3>
                  </div>

                  {detailsLoading && itemDetails.length === 0 ? (
                    <div className="py-12 text-center">
                       <RefreshCw size={26} className="animate-spin mx-auto text-[#164ca2] mb-3" />
                       <p className="text-slate-500 font-semibold text-xs">Loading reviews...</p>
                    </div>
                  ) : itemDetails.length === 0 ? (
                    <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500 text-xs font-medium">
                      No written remarks for {selectedItem.name} yet.
                    </div>
                  ) : itemDetails.map((detail, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-2xl border border-slate-200">
                      <div className="flex justify-between items-center gap-2 mb-3">
                         <div className="flex items-center gap-2 text-slate-500">
                            <Clock size={14} className="text-slate-400 shrink-0" />
                            <span className="text-xs font-medium">{format(new Date(detail.date), 'dd MMM yyyy, hh:mm a')}</span>
                         </div>
                         {renderStars(detail.rating, 15)}
                      </div>
                      
                      <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                        <p className="text-slate-700 leading-relaxed font-medium text-sm">
                          "{detail.comment || 'No specific remark provided.'}"
                        </p>
                      </div>

                    </div>
                  ))}

                  {!detailsLoading && itemDetails.length === 0 && (
                    <div className="py-20 text-center text-slate-400 font-bold">
                       No detailed reviews found.
                    </div>
                  )}
                </div>
              </div>

              {detailsTotal > detailsPageSize && (
                <div className="p-6 bg-white border-t border-slate-100">
                   <Pagination 
                     currentPage={detailsPage}
                     pageSize={detailsPageSize}
                     totalElements={detailsTotal}
                     onPageChange={setDetailsPage}
                     onPageSizeChange={setDetailsPageSize}
                   />
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Feedback;
