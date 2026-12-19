import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { FoodItem } from '../types';
import { useNavigate } from 'react-router-dom';
import { Search, RefreshCcw, X, SlidersHorizontal, Star, ChevronRight, ArrowRight } from 'lucide-react';
import DesktopNav from '../components/DesktopNav';
import ModulePortalView from '../components/ModulePortalView';
import ItemCard from '../components/ItemCard';
import CartTab from '../components/CartTab';
import BottomNav from '../components/BottomNav';
import FeedbackModal from '../components/FeedbackModal';
import { useFood } from '../contexts/FoodContext';
import { useAuth } from '../contexts/AuthContext';
import walletIcon from '../assets/front.webp';
import ritSpotLogo from '../assets/rit-spot-logo.png';
import ritDtLogo from '../assets/rit-dt-logo.png';
import { getApiBaseUrl, formatImageUrl } from '../utils/api';
import { fetchRitzBalance } from '../utils/ritz';
import { WALLET_ENABLED } from '../config/features';
import './HomeScreen.css';

const GREETING_POOL = {
  morning: [
    (n: string) => ({ lead: 'Fuel up,', accent: `${n}!` }),
    (n: string) => ({ lead: 'Coffee first,', accent: `${n}?` }),
    (n: string) => ({ lead: 'Rise & dine,', accent: `${n}!` }),
    (n: string) => ({ lead: "Breakfast o'clock,", accent: `${n}!` }),
  ],
  afternoon: [
    (n: string) => ({ lead: 'Feed the beast,', accent: `${n}!` }),
    (n: string) => ({ lead: 'Hangry yet,', accent: `${n}?` }),
    (n: string) => ({ lead: 'Lunch break,', accent: `${n}!` }),
    (n: string) => ({ lead: 'Tummy time,', accent: `${n}!` }),
  ],
  evening: [
    (n: string) => ({ lead: 'Snack attack,', accent: `${n}!` }),
    (n: string) => ({ lead: 'Treat yourself,', accent: `${n}!` }),
    (n: string) => ({ lead: 'Cravings calling,', accent: `${n}?` }),
    (n: string) => ({ lead: 'Chai & chill,', accent: `${n}!` }),
  ],
  night: [
    (n: string) => ({ lead: 'Midnight munchies,', accent: `${n}?` }),
    (n: string) => ({ lead: "Snack o'clock,", accent: `${n}!` }),
    (n: string) => ({ lead: 'Late bite,', accent: `${n}?` }),
    (n: string) => ({ lead: 'Feed the owl,', accent: `${n}!` }),
  ],
};

const getTimeBucket = (hour: number): keyof typeof GREETING_POOL => {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
};

const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { categories, foodItems, isLoading, error, refreshData } = useFood();
  const { user, refreshUser } = useAuth();
  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';
  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : 'Friend';

  const [greetingIndex] = useState(() => {
    const bucket = getTimeBucket(new Date().getHours());
    return Math.floor(Math.random() * GREETING_POOL[bucket].length);
  });

  const comicalGreeting = useMemo(() => {
    const bucket = getTimeBucket(new Date().getHours());
    const options = GREETING_POOL[bucket];
    return options[greetingIndex % options.length](firstName);
  }, [firstName, greetingIndex]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeModule, setActiveModule] = useState('food');
  const [activePromoIndex, setActivePromoIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const promoSlides = useMemo(() => {
    const slides = categories
      .map((cat) => {
        const catItems = foodItems.filter((item) => item.category === cat.name);
        const featured = catItems.find((item) => item.image) || catItems[0];
        if (!featured) return null;
        return {
          categoryName: cat.name,
          item: featured,
        };
      })
      .filter((s): s is { categoryName: string; item: FoodItem } => s !== null)
      .slice(0, 5);

    if (slides.length === 0 && foodItems.length > 0) {
      return foodItems.slice(0, 3).map((item) => ({
        categoryName: item.category || 'Campus Special',
        item,
      }));
    }
    return slides;
  }, [categories, foodItems]);

  useEffect(() => {
    if (promoSlides.length <= 1) return;
    const timer = setInterval(() => {
      setActivePromoIndex((prev) => (prev + 1) % promoSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [promoSlides.length]);
  
  // Feedback state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [unratedOrder, setUnratedOrder] = useState<any>(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showFeedbackSnackbar, setShowFeedbackSnackbar] = useState(false);

  const [liveBalance, setLiveBalance] = useState<number | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (user?.id) {
      checkForUnratedOrder();
      refreshUser();
      if (WALLET_ENABLED) {
        fetchRitzBalance(user.mobileNumber || '', user.id)
          .then(bal => setLiveBalance(bal))
          .catch(() => {});
      }
    }
  }, [user?.id]);

  const checkForUnratedOrder = async () => {
    if (sessionStorage.getItem('feedback_dismissed')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${getApiBaseUrl()}/api/feedback/latest-unrated/me`, {
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      if (response.status === 200) {
        const order = await response.json();
        setUnratedOrder(order);
        setShowFeedbackSnackbar(true);
      }
    } catch (error) {
      console.error('Error checking for unrated orders:', error);
    }
  };

  const handleSkipFeedback = async () => {
    if (!unratedOrder) return;
    
    try {
      const token = localStorage.getItem('token');
      await fetch(`${getApiBaseUrl()}/api/feedback/skip/${unratedOrder.id}`, {
        method: 'POST',
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      setShowFeedbackModal(false);
      setShowFeedbackSnackbar(false);
      setUnratedOrder(null);
      sessionStorage.setItem('feedback_dismissed', 'true');
    } catch (error) {
      console.error('Error skipping feedback:', error);
      setShowFeedbackModal(false);
      setShowFeedbackSnackbar(false);
    }
  };

  const handleFeedbackSubmit = async (feedbackData: Record<string, unknown>) => {
    const token = localStorage.getItem('token');
    const response = await fetch(`${getApiBaseUrl()}/api/feedback/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(feedbackData)
    });

    if (response.ok) {
      setShowFeedbackModal(false);
      setShowFeedbackSnackbar(false);
      setUnratedOrder(null);
      sessionStorage.setItem('feedback_dismissed', 'true');
    }
  };

  const popularItems = useMemo(() => foodItems.filter(item => item.isPopular), [foodItems]);

  const [searchResults, setSearchResults] = useState<FoodItem[]>([]);
  const hasActiveFilter = dietaryFilter !== 'all' || selectedCategory !== 'All';

  const filteredItems = useMemo(() => {
    const source = searchQuery.trim() ? searchResults : foodItems;
    return source.filter((item) => {
      if (dietaryFilter === 'veg' && !item.isVeg) return false;
      if (dietaryFilter === 'non-veg' && item.isVeg) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      return true;
    });
  }, [searchQuery, searchResults, foodItems, dietaryFilter, selectedCategory]);
  const [isSearching, setIsSearching] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!debouncedSearch.trim()) {
      setSearchResults([]);
      return;
    }

    const fetchSearchResults = async () => {
      setIsSearching(true);
      try {
        const response = await fetch(`${getApiBaseUrl()}/api/products?search=${encodeURIComponent(debouncedSearch)}&size=100`);
        if (response.ok) {
          const data = await response.json();
          const products = data.content || data || [];
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const mapped = products.map((item: any) => {
            const finalImage = formatImageUrl(item.imageData || item.imageUrl || item.image);
            const stallFromBackend = item.stalls && item.stalls.length > 0 ? { id: item.stalls[0].id.toString(), name: item.stalls[0].name } : null;
            return {
              id: item.id.toString(),
              name: item.name,
              description: item.description || 'Quality food prepared with care',
              price: item.price || item.basePrice || 0,
              category: item.category,
              image: finalImage,
              isVeg: item.veg,
              isPopular: item.active,
              stock: item.stock,
              stallId: stallFromBackend ? stallFromBackend.id : null,
              stallName: stallFromBackend ? stallFromBackend.name : 'RIT Canteen',
              rating: item.rating || 5.0,
              ratingCount: item.ratingCount || 0,
              parcellable: item.parcellable
            };
          });
          setSearchResults(mapped);
        }
      } catch (error) {
        console.error('Error fetching search results:', error);
      } finally {
        setIsSearching(false);
      }
    };

    fetchSearchResults();
  }, [debouncedSearch]);

  if (isLoading && foodItems.length === 0) {
    return (
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="loading-spinner">Loading Delicious Food...</div>
      </div>
    );
  }

  if (error && foodItems.length === 0) {
    return (
      <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 24, textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 8 }}>Unable to load canteen menu</h2>
        <p style={{ color: 'var(--text-mid)', fontSize: '0.9rem', marginBottom: 20 }}>{error}</p>
        <button 
          onClick={() => { refreshData(); }}
          style={{
            background: 'var(--primary)',
            color: '#fff',
            padding: '10px 20px',
            borderRadius: '12px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <RefreshCcw size={18} /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="container">
      <DesktopNav liveBalance={liveBalance} />
      <main ref={mainRef} className="safe-area-bottom">
        {activeModule === 'food' ? (
          <>
            <div className="desktop-home-hero">
              <div className="desktop-hero-left">
                {/* Welcome Header (Layout styled like Mockup Top Section) */}
                <div className="welcome-section">
                  {/* Mobile Top Bar: RIT Canteen + Emblem on left, Profile on right */}
                  <div className="greeting-row mobile-only-profile" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img src={ritSpotLogo} alt="RIT Canteen" style={{ height: 30, width: 'auto', borderRadius: 8, objectFit: 'contain' }} />
                      <span style={{ fontWeight: 900, fontSize: 16, letterSpacing: '-0.02em', color: 'var(--text-dark)' }}>
                        RIT <span style={{ color: 'var(--accent)' }}>Canteen</span>
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        flexShrink: 0,
                        cursor: 'pointer'
                      }}
                      onClick={() => navigate('/profile')}
                    >
                      {WALLET_ENABLED && user && (
                        <div className="wallet-badge" onClick={(e) => { e.stopPropagation(); navigate('/wallet'); }}>
                          <img src={walletIcon} alt="Wallet" className="wallet-icon-img" />
                          <span className="wallet-balance-text">
                            ₹ {liveBalance !== null ? liveBalance : 0}
                          </span>
                        </div>
                      )}
                      <div className="user-avatar-chip" title={user?.name || 'Profile'}>
                        {userInitial}
                      </div>
                    </div>
                  </div>

                  {/* Greeting Text Below */}
                  <h1 className="welcome-message" style={{ fontSize: '24px' }}>
                    {comicalGreeting.lead}{' '}
                    <span className="accent-text">{comicalGreeting.accent}</span>
                  </h1>
                </div>

                {/* Search Input Bar (Mockup Style) */}
                <div className="search-bar-container">
                  <div className="search-bar">
                    <Search size={18} className="search-icon" />
                    <input
                      type="text"
                      placeholder={
                        selectedCategory !== 'All'
                          ? `Search in ${selectedCategory}...`
                          : 'Search for food, cuisine...'
                      }
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button onClick={() => setSearchQuery('')} className="clear-search" aria-label="Clear search">
                        <X size={18} />
                      </button>
                    )}
                    <div className="search-divider" />
                    <button
                      type="button"
                      className={`voice-icon-btn ${hasActiveFilter || showFilterPanel ? 'filter-active' : ''}`}
                      title="Filter items"
                      onClick={() => setShowFilterPanel((prev) => !prev)}
                    >
                      <SlidersHorizontal size={16} />
                      {hasActiveFilter && <span className="filter-dot" />}
                    </button>
                  </div>
                </div>
              </div>

              {!searchQuery.trim() && promoSlides.length > 0 && (
                <div className="desktop-hero-right">
                  {(() => {
                    const SLIDE_GRADIENTS = [
                      'linear-gradient(135deg, var(--primary-light) 0%, #dce8f6 60%, var(--primary-light-border) 100%)',
                      'linear-gradient(135deg, #fef3c7 0%, #fde68a 60%, #fcd34d 100%)',
                      'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 60%, #7dd3fc 100%)',
                      'linear-gradient(135deg, #ffe4e6 0%, #fecdd3 60%, #fda4af 100%)',
                      'linear-gradient(135deg, #f3e8ff 0%, #e9d5ff 60%, #d8b4fe 100%)',
                    ];
                    const safeIndex = activePromoIndex % promoSlides.length;
                    return (
                      <div className="promo-carousel-wrap">
                        <div
                          className="promo-carousel-viewport"
                          onTouchStart={(e) => {
                            touchStartXRef.current = e.touches[0].clientX;
                          }}
                          onTouchEnd={(e) => {
                            if (touchStartXRef.current === null || promoSlides.length <= 1) return;
                            const diff = touchStartXRef.current - e.changedTouches[0].clientX;
                            if (Math.abs(diff) > 35) {
                              setActivePromoIndex((prev) =>
                                diff > 0
                                  ? (prev + 1) % promoSlides.length
                                  : (prev - 1 + promoSlides.length) % promoSlides.length
                              );
                            }
                            touchStartXRef.current = null;
                          }}
                        >
                          <div
                            className="promo-carousel-track"
                            style={{ transform: `translateX(-${safeIndex * 100}%)` }}
                          >
                            {promoSlides.map((slide, idx) => {
                              const featured = slide.item;
                              return (
                                <div
                                  key={featured.id}
                                  className="promo-banner promo-slide"
                                  style={{ background: SLIDE_GRADIENTS[idx % SLIDE_GRADIENTS.length] }}
                                  onClick={() => navigate(`/item/${featured.id}`)}
                                >
                                  <div className="promo-content">
                                    <span className="promo-tag">{slide.categoryName}</span>
                                    <h3 className="promo-title">{featured.name}</h3>
                                    <p className="promo-subtitle">
                                      ₹{featured.price.toFixed(2)} · {featured.stallName || 'RIT Canteen'}
                                    </p>
                                    <button type="button" className="promo-cta-btn" aria-label={`View ${featured.name}`}>
                                      <ArrowRight size={15} />
                                    </button>
                                  </div>
                                  {featured.image ? (
                                    <img
                                      src={featured.image}
                                      alt={featured.name}
                                      className="promo-image"
                                    />
                                  ) : (
                                    <div className="promo-image-fallback">🍔</div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        {promoSlides.length > 1 && (
                          <div className="promo-carousel-dots" onClick={(e) => e.stopPropagation()}>
                            {promoSlides.map((slide, idx) => (
                              <button
                                key={slide.item.id}
                                type="button"
                                className={`promo-dot ${idx === safeIndex ? 'active' : ''}`}
                                onClick={() => setActivePromoIndex(idx)}
                                aria-label={`Slide ${idx + 1}`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {showFilterPanel && (
              <div className="filter-modal-overlay" onClick={() => setShowFilterPanel(false)}>
                <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
                  <div className="filter-modal-header">
                    <h3 className="filter-modal-title">Filter Menu</h3>
                    <button
                      type="button"
                      className="filter-close-btn"
                      onClick={() => setShowFilterPanel(false)}
                      aria-label="Close filters"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="filter-group">
                    <div className="filter-group-header">
                      <span className="filter-group-label">Dietary</span>
                      {hasActiveFilter && (
                        <button
                          type="button"
                          className="filter-reset-btn"
                          onClick={() => {
                            setDietaryFilter('all');
                            setSelectedCategory('All');
                          }}
                        >
                          Reset all
                        </button>
                      )}
                    </div>
                    <div className="filter-chips-row">
                      {(['all', 'veg', 'non-veg'] as const).map((diet) => (
                        <button
                          key={diet}
                          type="button"
                          className={`filter-chip ${dietaryFilter === diet ? 'active' : ''}`}
                          onClick={() => setDietaryFilter(diet)}
                        >
                          {diet === 'all' ? 'All' : diet === 'veg' ? 'Veg' : 'Non-Veg'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="filter-group">
                    <span className="filter-group-label">Category</span>
                    <div className="filter-chips-row">
                      <button
                        type="button"
                        className={`filter-chip ${selectedCategory === 'All' ? 'active' : ''}`}
                        onClick={() => setSelectedCategory('All')}
                      >
                        All
                      </button>
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          className={`filter-chip ${selectedCategory === cat.name ? 'active' : ''}`}
                          onClick={() => setSelectedCategory(cat.name)}
                        >
                          {cat.emoji} {cat.name.toLowerCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="filter-apply-btn"
                    onClick={() => setShowFilterPanel(false)}
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            )}

        {searchQuery.trim() || hasActiveFilter ? (
          <section className="search-results-section">
            <div className="section-header">
              <h2 className="section-title">
                {searchQuery.trim()
                  ? `Results for "${searchQuery}"${selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}`
                  : `${selectedCategory !== 'All' ? selectedCategory : 'Filtered Menu'}${dietaryFilter !== 'all' ? ` · ${dietaryFilter === 'veg' ? 'Veg' : 'Non-Veg'}` : ''}`}
              </h2>
              {hasActiveFilter && (
                <button
                  type="button"
                  className="see-all-btn"
                  onClick={() => {
                    setDietaryFilter('all');
                    setSelectedCategory('All');
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="items-list" style={{ padding: '0 20px' }}>
              {isSearching ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-light)', width: '100%' }}>
                  <div className="loading-spinner" style={{ margin: '0 auto' }}>Searching...</div>
                </div>
              ) : (
                <>
                  {filteredItems.map((item, index) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      variant="list"
                      isLast={index === filteredItems.length - 1}
                    />
                  ))}
                  {filteredItems.length === 0 && (
                    <div className="no-results" style={{ width: '100%' }}>
                      <p>No items found matching your filters.</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        ) : (
          <>
            {/* Categories Section (Mockup: Top Categories) */}
            <section className="categories-section">
              <div className="section-header">
                <h2 className="section-title">Top Categories</h2>
                <span className="see-all-btn" onClick={() => navigate('/category/All')}>
                  See All <ArrowRight size={14} />
                </span>
              </div>
              <div className="categories-grid">
                {categories.map((category, idx) => (
                  <div
                    key={category.id}
                    className={`category-item ${idx === 0 ? 'active' : ''}`}
                    onClick={() => navigate(`/category/${category.name}`)}
                  >
                    <div className="category-image-wrapper">
                      <span className="category-emoji">{category.emoji}</span>
                    </div>
                    <span className="category-name">{category.name.toLowerCase()}</span>
                  </div>
                ))}
              </div>
              {categories.length === 0 && !isLoading && (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-light)' }}>
                  No categories found.
                </div>
              )}
            </section>

            {/* Popular Picks 2-Column Grid (Matches Reference Left Screen) */}
            {(popularItems.length > 0 ? popularItems : foodItems).length > 0 && (
              <section className="popular-section">
                <div className="section-header">
                  <h2 className="section-title">Popular Picks</h2>
                  <span className="see-all-btn" onClick={() => navigate('/category/Popular')}>
                    See All <ArrowRight size={14} />
                  </span>
                </div>
                <div className="popular-grid">
                  {(popularItems.length > 0 ? popularItems : foodItems).slice(0, 8).map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      variant="carousel"
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Category Showcase Sections Below Popular Picks */}
            {categories
              .map((cat) => ({
                ...cat,
                items: foodItems.filter((item) => item.category === cat.name),
              }))
              .filter((cat) => cat.items.length > 0)
              .slice(0, 3)
              .map((cat) => (
                <section key={cat.id} className="popular-section">
                  <div className="section-header">
                    <h2 className="section-title" style={{ textTransform: 'capitalize' }}>
                      {cat.name.toLowerCase()}
                    </h2>
                    <span className="see-all-btn" onClick={() => navigate(`/category/${cat.name}`)}>
                      See All <ArrowRight size={14} />
                    </span>
                  </div>
                  <div className="popular-grid">
                    {cat.items.slice(0, 4).map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        variant="carousel"
                      />
                    ))}
                  </div>
                </section>
              ))}
            {/* Brought to you by footer */}
            <footer
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '20px 16px 28px',
                textAlign: 'center',
              }}
            >
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--text-light)',
                }}
              >
                Brought to you by
              </span>
              <img
                src={ritDtLogo}
                alt="RIT Digital Transformations"
                style={{
                  height: 106,
                  maxWidth: '436px',
                  width: 'auto',
                  objectFit: 'contain',
                }}
              />
            </footer>
          </>
        )}
          </>
        ) : (
          <ModulePortalView
            moduleId={activeModule}
            onBackToFood={() => setActiveModule('food')}
          />
        )}
      </main>

      {/* Floating Bottom Cart & Navigation Bar */}
      <CartTab />
      <BottomNav />

      {/* Feedback Snackbar */}
      {showFeedbackSnackbar && unratedOrder && !showFeedbackModal && (
        <div 
          className="feedback-snackbar"
          onClick={() => setShowFeedbackModal(true)}
        >
          <div className="feedback-snackbar-content">
            <div className="feedback-snackbar-icon">
              <Star size={20} fill="currentColor" />
            </div>
            <div className="feedback-snackbar-text">
              <h4>Rate your last meal</h4>
              <p>Order #{unratedOrder.displayOrderId || unratedOrder.id}</p>
            </div>
          </div>
          <div className="feedback-snackbar-action">
            <ChevronRight size={20} />
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && unratedOrder && (
        <FeedbackModal
          order={unratedOrder}
          userId={user?.id || 0}
          userName={user?.name || 'User'}
          onClose={handleSkipFeedback}
          onSubmit={handleFeedbackSubmit}
        />
      )}
    </div>
  );
};

export default HomeScreen;
