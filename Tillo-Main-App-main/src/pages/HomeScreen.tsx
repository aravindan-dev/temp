import { useState, useMemo, useEffect, useRef } from 'react';
import type { FoodItem } from '../types';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Search, RefreshCcw, X, SlidersHorizontal, Star, ChevronRight, ArrowRight, Play, Pause, CupSoda, Coffee, IceCreamBowl, Sandwich, Soup, Utensils, Store, Heart } from 'lucide-react';
import DesktopNav from '../components/DesktopNav';
import CampusAppsBar from '../components/CampusAppsBar';
import CampusSwitchTransition from '../components/CampusSwitchTransition';
import ModulePortalView from '../components/ModulePortalView';
import ItemCard from '../components/ItemCard';
import CartTab from '../components/CartTab';
import BottomNav from '../components/BottomNav';
import FeedbackModal from '../components/FeedbackModal';
import { useFood } from '../contexts/FoodContext';
import { useAuth } from '../contexts/AuthContext';
import walletIcon from '../assets/front.webp';
import ritOneEmblem from '../assets/rit-one-emblem.png';
import RitFooter from '../components/RitFooter';
import CutFrame from '../components/CutFrame';
import { useConstruction } from '../components/motionTimeline';
import { getApiBaseUrl, formatImageUrl } from '../utils/api';
import { fetchRitzBalance } from '../utils/ritz';
import { WALLET_ENABLED } from '../config/features';
import { getCampusApp } from '../config/campusApps';
import './HomeScreen.css';

// Desktop greeting copy (the phone layout uses the compact brand greeting instead).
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

const PHONE_MEDIA = '(max-width: 767px)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function CategoryMark({ name }: { name: string }) {
  const Icon = /dessert|sweet|ice cream|cake/i.test(name) ? IceCreamBowl
    : /breakfast|coffee|tea/i.test(name) ? Coffee
    : /drink|juice|beverage|shake/i.test(name) ? CupSoda
    : /snack|bite|sandwich|burger/i.test(name) ? Sandwich
    : /meal|rice|noodle/i.test(name) ? Soup : Utensils;
  return <Icon aria-hidden="true" size={25} strokeWidth={1.7} />;
}

const HomeScreen = () => {
  const navigate = useNavigate();
  const { appId: routeAppId } = useParams<{ appId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, foodItems, stalls, favorites, isLoading, error, refreshData } = useFood();
  const { user, refreshUser } = useAuth();
  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : 'Friend';

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const [greetingIndex] = useState(() => {
    const bucket = getTimeBucket(new Date().getHours());
    return Math.floor(Math.random() * GREETING_POOL[bucket].length);
  });
  const desktopGreeting = useMemo(() => {
    const options = GREETING_POOL[getTimeBucket(new Date().getHours())];
    return options[greetingIndex % options.length](firstName);
  }, [firstName, greetingIndex]);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const requestedModule = routeAppId || searchParams.get('app') || 'food';
  const activeModule = getCampusApp(requestedModule)?.id || 'food';
  const [bloomOpen, setBloomOpen] = useState(false);
  const [switchingToModule, setSwitchingToModule] = useState<string | null>(null);
  const switchCommitTimer = useRef<number | null>(null);
  const switchClearTimer = useRef<number | null>(null);

  const commitModuleSwitch = (moduleId: string) => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (routeAppId) {
      navigate(moduleId === 'food' ? '/' : `/?app=${encodeURIComponent(moduleId)}`);
      return;
    }
    setSearchParams(moduleId === 'food' ? {} : { app: moduleId });
  };

  const handleSelectModule = (moduleId: string) => {
    if (moduleId === activeModule) return;

    if (switchCommitTimer.current !== null) {
      window.clearTimeout(switchCommitTimer.current);
    }
    if (switchClearTimer.current !== null) {
      window.clearTimeout(switchClearTimer.current);
    }

    if (reduceMotion) {
      commitModuleSwitch(moduleId);
      return;
    }

    setSwitchingToModule(moduleId);
    switchCommitTimer.current = window.setTimeout(() => {
      commitModuleSwitch(moduleId);
    }, 410);

    switchClearTimer.current = window.setTimeout(() => {
      setSwitchingToModule(null);
      switchCommitTimer.current = null;
      switchClearTimer.current = null;
    }, 920);
  };

  useEffect(() => {
    return () => {
      if (switchCommitTimer.current !== null) {
        window.clearTimeout(switchCommitTimer.current);
      }
      if (switchClearTimer.current !== null) {
        window.clearTimeout(switchClearTimer.current);
      }
    };
  }, []);
  const [activePromoIndex, setActivePromoIndex] = useState(0);
  const [promoPaused, setPromoPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(() =>
    window.matchMedia(REDUCED_MOTION).matches
  );
  // Phones show four picks plus a "More to try" list; the desktop grid keeps two full rows.
  const [compact, setCompact] = useState(() => window.matchMedia(PHONE_MEDIA).matches);
  const filterAnchorRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  const promoSlides = useMemo(() => {
    const slides = categories
      .map((cat) => {
        const catItems = foodItems.filter((item) => item.category === cat.name && item.stock !== 0);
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
      return foodItems.filter(item => item.stock !== 0).slice(0, 3).map((item) => ({
        categoryName: item.category || 'Campus Special',
        item,
      }));
    }
    return slides;
  }, [categories, foodItems]);

  useEffect(() => {
    const motion = window.matchMedia(REDUCED_MOTION);
    const phone = window.matchMedia(PHONE_MEDIA);
    const updateMotion = () => setReduceMotion(motion.matches);
    const updatePhone = () => setCompact(phone.matches);
    motion.addEventListener('change', updateMotion);
    phone.addEventListener('change', updatePhone);
    return () => {
      motion.removeEventListener('change', updateMotion);
      phone.removeEventListener('change', updatePhone);
    };
  }, []);

  useEffect(() => {
    if (!showFilterPanel) return;
    const onPointerDown = (event: PointerEvent) => {
      if (filterAnchorRef.current && !filterAnchorRef.current.contains(event.target as Node)) {
        setShowFilterPanel(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowFilterPanel(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showFilterPanel]);

  useEffect(() => {
    if (promoSlides.length <= 1 || promoPaused || reduceMotion || showFilterPanel || searchQuery || showFeedbackModal) return;
    const timer = setInterval(() => {
      const hero = mainRef.current?.querySelector('.promo-carousel-viewport');
      if (document.hidden || !hero || hero.getBoundingClientRect().bottom <= 0 || hero.matches(':focus-within')) return;
      setActivePromoIndex((prev) => (prev + 1) % promoSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [promoSlides.length, promoPaused, reduceMotion, showFilterPanel, searchQuery, showFeedbackModal]);

  // Feedback state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [unratedOrder, setUnratedOrder] = useState<any>(null);
  const [showFeedbackSnackbar, setShowFeedbackSnackbar] = useState(false);

  const [liveBalance, setLiveBalance] = useState<number | null>(null);

  useEffect(() => {
    if (!user?.id || sessionStorage.getItem('feedback_dismissed')) return;
    const token = localStorage.getItem('token');
    let active = true;
    fetch(`${getApiBaseUrl()}/api/feedback/latest-unrated/me`, {
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    }).then(async response => {
      if (response.status !== 200) return;
      const order = await response.json();
      if (active) {
        setUnratedOrder(order);
        setShowFeedbackSnackbar(true);
      }
    }).catch(error => console.error('Error checking for unrated orders:', error));
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    void refreshUser();
    if (WALLET_ENABLED) {
      fetchRitzBalance(user.mobileNumber || '', user.id)
        .then(bal => setLiveBalance(bal))
        .catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.mobileNumber]);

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

    // FeedbackModal shows an inline retry message when this rejects.
    if (!response.ok) throw new Error('Unable to save your rating.');
    setShowFeedbackModal(false);
    setShowFeedbackSnackbar(false);
    setUnratedOrder(null);
    sessionStorage.setItem('feedback_dismissed', 'true');
  };

  const popularItems = useMemo(() => foodItems.filter(item => item.isPopular), [foodItems]);
  const featuredItems = popularItems.length ? popularItems : foodItems;
  const moreItems = useMemo(() => {
    const visible = new Set(featuredItems.slice(0, 4).map(item => item.id));
    return foodItems.filter(item => !visible.has(item.id)).slice(0, 6);
  }, [featuredItems, foodItems]);

  const [search, setSearch] = useState<{ query: string; items: FoodItem[]; failed?: boolean }>({ query: '', items: [] });
  const query = searchQuery.trim();
  const isSearching = Boolean(query && search.query !== query);
  const hasActiveFilter = dietaryFilter !== 'all' || selectedCategory !== 'All';
  const isSearchExpanded = searchFocused || searchQuery.length > 0 || hasActiveFilter || showFilterPanel;

  const filteredItems = useMemo(() => {
    const source = query ? search.items : foodItems;
    return source.filter((item) => {
      if (dietaryFilter === 'veg' && !item.isVeg) return false;
      if (dietaryFilter === 'non-veg' && item.isVeg) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      return true;
    });
  }, [query, search.items, foodItems, dietaryFilter, selectedCategory]);

  useEffect(() => {
    if (!query) return;
    const request = new AbortController();
    const fetchSearchResults = async () => {
      try {
        const response = await fetch(`${getApiBaseUrl()}/api/products?search=${encodeURIComponent(query)}&size=100`, {
          signal: request.signal
        });
        if (!response.ok) throw new Error(`Search failed with status ${response.status}`);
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
        if (!request.signal.aborted) setSearch({ query, items: mapped });
      } catch (error) {
        if (request.signal.aborted) return;
        console.error('Error fetching search results:', error);
        setSearch({ query, items: [], failed: true });
      }
    };
    const timer = window.setTimeout(fetchSearchResults, 500);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [query]);

  // Phone greeting row: a floating cut-corner bar that draws itself in once per session,
  // once the menu has loaded and the row is actually on screen.
  const showsGreeting = true;
  const greetingBarRef = useConstruction<HTMLDivElement>('home-bar', showsGreeting);

  const mobileGreetingBar = (
    <div ref={greetingBarRef} className="greeting-row mobile-only-profile float-bar">
      <CutFrame cut={26} />
      <div className="home-brand">
        <img src={ritOneEmblem} alt="" width={40} height={24} />
        <div>
          <p className="welcome-message">{greeting}, <span className="accent-text">{firstName}</span></p>
          <h1>RIT ONE</h1>
        </div>
      </div>
      <div className="home-shortcuts">
        {WALLET_ENABLED && user && (
          <div className="wallet-badge" onClick={(e) => { e.stopPropagation(); navigate('/wallet'); }}>
            <img src={walletIcon} alt="Wallet" className="wallet-icon-img" />
            <span className="wallet-balance-text">
              ₹ {liveBalance !== null ? liveBalance : 0}
            </span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="container home-page">
      <DesktopNav liveBalance={liveBalance} />
      <main ref={mainRef} className="safe-area-bottom">
        <div className="welcome-section mobile-only-profile">
          {mobileGreetingBar}
        </div>
        <CampusAppsBar
          activeModule={activeModule}
          onSelectModule={handleSelectModule}
          bloomOpen={bloomOpen}
          onBloomOpenChange={setBloomOpen}
        />
        {activeModule === 'food' ? (
          isLoading && foodItems.length === 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '55vh', padding: 24 }}>
              <div className="loading-spinner">Loading menu…</div>
            </div>
          ) : error && foodItems.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '55vh', padding: 24, textAlign: 'center' }}>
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
          ) : (
          <>
            <div className="desktop-home-hero">
              <div className="desktop-hero-left">
                <div className="welcome-section">
                  <h1 className="welcome-message desktop-greeting">
                    {desktopGreeting.lead}{' '}
                    <span className="accent-text">{desktopGreeting.accent}</span>
                  </h1>
                </div>

                <div ref={filterAnchorRef} className="search-bar-container">
                  <div className="search-controls-row">
                    <div className={`search-bar mac-search-pill ${isSearchExpanded ? 'expanded' : 'collapsed'}`}>
                      <button
                        type="button"
                        className="mac-search-trigger"
                        aria-label={isSearchExpanded ? 'Focus search input' : 'Open search'}
                        aria-expanded={isSearchExpanded}
                        onClick={() => {
                          setSearchFocused(true);
                          window.setTimeout(() => searchInputRef.current?.focus(), 70);
                        }}
                      >
                        <Search size={18} className="search-icon" aria-hidden="true" />
                      </button>
                      <input
                        ref={searchInputRef}
                        type="search"
                        aria-label="Search the menu"
                        placeholder={
                          selectedCategory !== 'All'
                            ? `Search in ${selectedCategory}...`
                            : 'Search the menu'
                        }
                        value={searchQuery}
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => {
                          if (!searchQuery && !hasActiveFilter && !showFilterPanel) {
                            window.setTimeout(() => setSearchFocused(false), 120);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setSearchQuery('');
                            setSearchFocused(false);
                            searchInputRef.current?.blur();
                          }
                        }}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            searchInputRef.current?.focus();
                          }}
                          className="clear-search"
                          aria-label="Clear search"
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      className={`mac-filter-trigger ${hasActiveFilter || showFilterPanel ? 'filter-active' : ''}`}
                      title="Filter items"
                      aria-expanded={showFilterPanel}
                      aria-haspopup="menu"
                      onClick={() => setShowFilterPanel((prev) => !prev)}
                    >
                      <SlidersHorizontal size={18} aria-hidden="true" />
                      {hasActiveFilter && <span className="filter-dot" />}
                    </button>
                  </div>

                  {showFilterPanel && (
                    <div
                      className="floating-filter-dropdown"
                      role="region"
                      aria-label="Filter menu"
                    >
                      <div className="filter-panel">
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
                                aria-pressed={dietaryFilter === diet}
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
                              aria-pressed={selectedCategory === 'All'}
                              onClick={() => setSelectedCategory('All')}
                            >
                              All
                            </button>
                            {categories.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                className={`filter-chip ${selectedCategory === cat.name ? 'active' : ''}`}
                                aria-pressed={selectedCategory === cat.name}
                                onClick={() => setSelectedCategory(cat.name)}
                              >
                                {cat.name.toLowerCase()}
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
                </div>
              </div>

              {!query && !hasActiveFilter && promoSlides.length > 0 && (
                <div className="desktop-hero-right">
                  {(() => {
                    const safeIndex = activePromoIndex % promoSlides.length;
                    return (
                      <div className="promo-carousel-wrap">
                        <div
                          className="promo-carousel-viewport"
                          onTouchStart={(e) => {
                            touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                          }}
                          onTouchEnd={(e) => {
                            const start = touchStart.current;
                            touchStart.current = null;
                            if (!start || promoSlides.length <= 1) return;
                            const diff = start.x - e.changedTouches[0].clientX;
                            if (Math.abs(diff) > 35 && Math.abs(diff) > Math.abs(start.y - e.changedTouches[0].clientY)) {
                              setPromoPaused(true);
                              setActivePromoIndex((prev) =>
                                diff > 0
                                  ? (prev + 1) % promoSlides.length
                                  : (prev - 1 + promoSlides.length) % promoSlides.length
                              );
                            }
                          }}
                        >
                          <div className="promo-carousel-track" style={{ transform: `translateX(-${safeIndex * 100}%)` }}>
                            {promoSlides.map((slide, idx) => {
                              const featured = slide.item;
                              return (
                                <div
                                  key={featured.id}
                                  className="promo-banner promo-slide"
                                  data-current={idx === safeIndex}
                                  inert={idx !== safeIndex}
                                  onClick={() => navigate(`/item/${featured.id}`)}
                                >
                                  <div className="promo-content">
                                    <span className="promo-tag">{slide.categoryName}</span>
                                    <h2 className="promo-title">{featured.name}</h2>
                                    <p className="promo-subtitle">
                                      <strong>₹{Number(featured.price.toFixed(2))}</strong>
                                      <span>{featured.stallName || 'RIT Canteen'}</span>
                                    </p>
                                    <button type="button" className="promo-cta-btn" aria-label={`View ${featured.name}`}>
                                      <ArrowRight size={21} />
                                    </button>
                                  </div>
                                  {featured.image ? (
                                    <img
                                      src={featured.image}
                                      alt=""
                                      className="promo-image"
                                    />
                                  ) : (
                                    <div className="promo-image-fallback"><CategoryMark name={slide.categoryName} /></div>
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
                                onClick={() => { setPromoPaused(true); setActivePromoIndex(idx); }}
                                aria-current={idx === safeIndex ? 'true' : undefined}
                                aria-label={`Slide ${idx + 1}`}
                              />
                            ))}
                            {!reduceMotion && (
                              <button
                                type="button"
                                className="promo-playback"
                                onClick={() => setPromoPaused(!promoPaused)}
                                aria-label={promoPaused ? 'Play highlights' : 'Pause highlights'}
                              >
                                {promoPaused ? <Play size={13} /> : <Pause size={13} />}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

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
                <div className="menu-searching" role="status">
                  <Search size={17} aria-hidden="true"/> Searching the menu…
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
                      <p role="status">{query && search.failed ? 'Couldn’t load results. Try searching again.' : 'No items found matching your filters.'}</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        ) : (
          <>
            <section className="categories-section">
              <div className="section-header">
                <h2 className="section-title">Categories</h2>
                <button className="see-all-btn" onClick={() => navigate('/category/All')}>
                  Full menu <ArrowRight size={15} />
                </button>
              </div>
              <div className="categories-grid">
                {categories.map(category => (
                  <button
                    key={category.id}
                    className="category-item"
                    onClick={() => navigate(`/category/${encodeURIComponent(category.name)}`)}
                  >
                    <div className="category-image-wrapper">
                      <CategoryMark name={category.name} />
                    </div>
                    <span className="category-name">{category.name.toLowerCase()}</span>
                  </button>
                ))}
                <button className="category-item home-saved" onClick={() => navigate('/category/All?saved=1')}>
                  <span className="category-image-wrapper">
                    <Heart size={23} fill={favorites.length ? 'currentColor' : 'none'} aria-hidden="true" />
                  </span>
                  <span className="category-name">Saved</span>
                </button>
              </div>
              {categories.length === 0 && !isLoading && (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-light)' }}>
                  No categories found.
                </div>
              )}
            </section>

            {featuredItems.length > 0 && (
              <section className="popular-section">
                <div className="section-header">
                  <h2 className="section-title">{popularItems.length ? 'Popular picks' : 'On the menu'}</h2>
                  <button className="see-all-btn" onClick={() => navigate(popularItems.length ? '/category/Popular' : '/category/All')}>
                    See all <ArrowRight size={15} />
                  </button>
                </div>
                <div className="popular-grid">
                  {featuredItems.slice(0, compact ? 4 : 8).map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      variant="carousel"
                    />
                  ))}
                </div>
              </section>
            )}

            {moreItems.length > 0 && (
              <section className="home-more">
                <div className="section-header">
                  <h2 className="section-title">More to try</h2>
                  <button className="see-all-btn" onClick={() => navigate('/category/All')}>
                    Full menu <ArrowRight size={15} />
                  </button>
                </div>
                <div className="items-list">
                  {moreItems.map(item => <ItemCard key={item.id} item={item} />)}
                </div>
              </section>
            )}
            {stalls.length > 0 && (
              <section className="home-stalls">
                <h2 className="section-title">Campus stalls</h2>
                {stalls.map(stall => (
                  <button key={stall.id} onClick={() => navigate(`/stall/${stall.id}`)}>
                    <Store size={19} />
                    <span>{stall.name}</span>
                    {stall.temporarilyClosed && <small>Closed</small>}
                    <ChevronRight size={17} />
                  </button>
                ))}
              </section>
            )}
            {/* Retain the wider category shelves for desktop layouts. */}
            {categories
              .map((cat) => ({
                ...cat,
                items: foodItems.filter((item) => item.category === cat.name),
              }))
              .filter((cat) => cat.items.length > 0)
              .slice(0, 3)
              .map((cat) => (
                <section key={cat.id} className="popular-section desktop-category-shelf">
                  <div className="section-header">
                    <h2 className="section-title" style={{ textTransform: 'capitalize' }}>
                      {cat.name.toLowerCase()}
                    </h2>
                    <button className="see-all-btn" onClick={() => navigate(`/category/${encodeURIComponent(cat.name)}`)}>
                      See All <ArrowRight size={14} />
                    </button>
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
          </>
        )}
            <RitFooter />
          </>
          )
        ) : (
          <>
            <ModulePortalView
              moduleId={activeModule}
              onSelectModule={handleSelectModule}
            />
            <RitFooter />
          </>
        )}
      </main>

      {/* Floating Bottom Cart & Navigation Bar */}
      <CartTab />
      <BottomNav />

      {/* Feedback Snackbar */}
      {showFeedbackSnackbar && unratedOrder && !showFeedbackModal && (
        <div
          className="feedback-snackbar"
          role="button" tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setShowFeedbackModal(true); }}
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
      {/* Campus switch multi-layer curtain overlay */}
      <CampusSwitchTransition targetId={switchingToModule} />
    </div>
  );
};

export default HomeScreen;
