import React from 'react';
import type { FoodItem } from '../types';
import { useParams } from 'react-router-dom';
import { AlertCircle, Star, Clock, Flame, ShoppingCart, UtensilsCrossed } from 'lucide-react';
import FavoriteButton from '../components/FavoriteButton';
import Header from '../components/Header';
import DesktopNav from '../components/DesktopNav';
import { useCart, MAX_QUANTITY_PER_PRODUCT } from '../contexts/CartContext';
import { useFood } from '../contexts/FoodContext';
import { flyToCart } from '../components/cartFlight';
import CartTab from '../components/CartTab';
import { VegNonVegIcon } from '../components/ItemCard';
import './ItemDetailScreen.css';
import { getApiBaseUrl, formatImageUrl } from '../utils/api';

const ItemDetailScreen: React.FC = () => {
  const { itemId } = useParams<{ itemId: string }>();
  const { cart, addToCart, updateQuantity, getItemQuantity, toggleParcel } = useCart();
  const { foodItems, isLoading: isGlobalLoading } = useFood();
  const [fetchedItem, setFetchedItem] = React.useState<FoodItem | null>(null);
  const [isFetching, setIsFetching] = React.useState(false);
  const [step, setStep] = React.useState<'up' | 'down'>();
  const [parcelChanged, setParcelChanged] = React.useState(false);
  
  const contextItem = foodItems.find((i) => i.id === itemId);
  const item = fetchedItem ? { ...contextItem, ...fetchedItem, image: fetchedItem.image || contextItem?.image || '' } : contextItem;

  const cartItem = cart.find((i) => i.id === itemId);
  const quantity = item ? getItemQuantity(item.id) : 0;
  const isLimitReached = (item?.stock !== undefined && quantity >= item.stock && item.stock > 0) || quantity >= MAX_QUANTITY_PER_PRODUCT;
  const limitMessage = React.useRef<HTMLDivElement>(null);
  const [isParcel, setIsParcel] = React.useState(!!cartItem?.isParcel);
  React.useEffect(() => {
    if (cartItem) {
      setIsParcel(!!cartItem.isParcel);
    }
  }, [cartItem]);

  React.useEffect(() => {
    if (!isLimitReached || step !== 'up' || !window.matchMedia('(max-width: 767px)').matches) return;
    // Reveal a newly reached stock limit if the fixed cart would cover it.
    limitMessage.current?.scrollIntoView({
      block: 'nearest',
      behavior: window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? 'smooth' : 'instant',
    });
  }, [isLimitReached, step]);

  React.useEffect(() => {
    if ((!contextItem || !contextItem.image) && itemId) {
      const fetchItem = async () => {
        if (!contextItem) setIsFetching(true);
        try {
          const token = localStorage.getItem('token');
          const response = await fetch(`${getApiBaseUrl()}/api/products/${itemId}`, {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
          });
          if (response.ok) {
            const data = await response.json();
            
            const finalImage = formatImageUrl(data.imageData || data.imageUrl || data.image);
            const stallInfo = data.stalls && data.stalls.length > 0 ? data.stalls[0] : null;
            
            let finalRating = 0;
            let finalRatingCount = 0;
            try {
              const token = localStorage.getItem('token');
              const statsRes = await fetch(`${getApiBaseUrl()}/api/feedback/item-stats?productName=${encodeURIComponent(data.name)}`, {
                headers: token ? { 'Authorization': `Bearer ${token}` } : {}
              });
              if (statsRes.ok) {
                const statsData = await statsRes.json();
                finalRating = statsData.averageRating || 5.0;
                finalRatingCount = statsData.totalReviews || 0;
              }
            } catch (statsErr) {
              console.error('Error fetching individual product feedback stats:', statsErr);
            }

            const mappedItem: FoodItem = {
              id: data.id.toString(),
              name: data.name,
              description: data.description || 'Quality food prepared with care',
              price: data.price || data.basePrice || 0,
              category: data.category,
              image: finalImage,
              isVeg: data.veg,
              isPopular: data.active,
              stock: data.stock,
              stallId: stallInfo?.id?.toString(),
              stallName: stallInfo?.name,
              rating: finalRating,
              ratingCount: finalRatingCount,
              parcellable: data.parcellable
            };
            setFetchedItem(mappedItem);
          }
        } catch (err) {
          console.error('Error fetching individual product:', err);
        } finally {
          setIsFetching(false);
        }
      };
      fetchItem();
    }
  }, [itemId, contextItem]);

  if (isGlobalLoading || isFetching || !item) {
    if (isGlobalLoading || isFetching) {
      return (
        <div className="container item-loading-wrapper">
          <div className="loading-spinner-wrapper">
            <div className="loading-spinner"></div>
            <p>Loading Delights...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="container item-not-found-wrapper">
        <Header />
        <div className="not-found-content" style={{ padding: 32, textAlign: 'center' }}>
          <AlertCircle size={64} className="not-found-icon" style={{ color: 'var(--red)', margin: '0 auto 16px' }} />
          <h2>Item Not Found</h2>
          <p style={{ color: 'var(--text-mid)', marginTop: 8 }}>The item you are looking for is currently unavailable.</p>
          <button 
            style={{
              marginTop: 20,
              background: 'var(--primary)',
              color: '#fff',
              padding: '10px 20px',
              borderRadius: 12,
              fontWeight: 750
            }}
            onClick={() => window.history.back()}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const rating = item.rating !== undefined ? item.rating : 4.8;
  const actionLabel = item.stock === 0
    ? 'Sold Out'
    : quantity === 0
      ? `Add to Cart • ₹${(item.price + (isParcel ? 5 : 0)).toFixed(2)}`
      : quantity >= MAX_QUANTITY_PER_PRODUCT
        ? `In Cart (Max ${MAX_QUANTITY_PER_PRODUCT} Reached)`
        : 'In Cart (Add More)';

  const add = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (addToCart(item, isParcel)) {
      setStep('up');
      flyToCart(event.currentTarget, item.image);
    }
  };

  return (
    <div className={`container item-detail-page ${item.stock === 0 ? 'out-of-stock' : ''}`}>
      <DesktopNav />
      <main className="safe-area-bottom">
        {/* Keep floating controls on the photo so they never obscure the title when scrolled. */}
        <div className="item-hero">
          <div className="detail-header-overlay">
            <button onClick={() => window.history.back()} className="back-button" title="Back" aria-label="Back">
              ←
            </button>
            <FavoriteButton item={item} className="back-button" size={18} />
          </div>
          {item.image ? (
            <>
              <img src={item.image} alt={item.name} className="item-hero-image" />
              <div className="item-hero-overlay" />
            </>
          ) : (
            <div className="item-hero-placeholder">
              <span className="placeholder-emoji" aria-hidden="true">
                <UtensilsCrossed size={52} strokeWidth={1.5} />
              </span>
            </div>
          )}
        </div>

        {/* Content Sheet */}
        <div className="item-details-content">
          <div className="item-title-section">
            <div className="title-left">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <VegNonVegIcon isVeg={item.isVeg} />
                <h1 className="item-name-large" style={{ margin: 0 }}>{item.name}</h1>
              </div>
              <p className="item-subtitle">{item.stallName || 'RIT Canteen'}</p>
            </div>
            
            {/* Price badge from mockup */}
            <div className="item-price-pill">
              ₹{item.price.toFixed(2)}
            </div>
          </div>

          <div className="item-description-section">
            <p className="item-long-description">
              {item.longDescription || item.description || 'Prepared fresh with quality ingredients, made to order at the canteen stall.'}
            </p>
          </div>

          {/* 3 Meta Attribute Cards from Mockup (Rating, Prep Time, Calories) */}
          <div className="detail-meta-cards">
            <div className="meta-card">
              <div className="meta-card-icon" style={{ color: 'var(--accent)' }}>
                <Star size={16} fill="currentColor" />
              </div>
              <span className="meta-card-val">{rating.toFixed(1)}</span>
              <span className="meta-card-label">Rating</span>
            </div>

            <div className="meta-card">
              <div className="meta-card-icon" style={{ color: 'var(--text-dark)' }}>
                <Clock size={16} />
              </div>
              <span className="meta-card-val">5-10 min</span>
              <span className="meta-card-label">Pickup Time</span>
            </div>

            <div className="meta-card">
              <div className="meta-card-icon" style={{ color: 'var(--primary)' }}>
                <Flame size={16} />
              </div>
              <span className="meta-card-val">{item.isVeg ? 'Veg Delight' : 'Fresh Non-Veg'}</span>
              <span className="meta-card-label">Dietary</span>
            </div>
          </div>

          {/* Parcel & Packaging Options */}
          {item.parcellable && (
            <div>
              <div className="detail-section-heading">Add Extras</div>
              <div className="extras-list">
                <label className="extra-item" data-edited={parcelChanged}>
                  <div className="extra-left">
                    <input 
                      type="checkbox" 
                      checked={isParcel} 
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setParcelChanged(true);
                        setIsParcel(checked);
                        if (quantity > 0) {
                          toggleParcel(item.id);
                        }
                      }} 
                      className="extra-checkbox"
                    />
                    <span className="extra-name">Pack as Parcel</span>
                  </div>
                  <span className="extra-price">+₹5.00</span>
                </label>
              </div>
            </div>
          )}

          {isLimitReached && (
            <div ref={limitMessage} className="item-limit-message" role="status" style={{ padding: 12, borderRadius: 12, background: 'var(--red-light)', border: '1px solid var(--red)', color: 'var(--red)', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
              <AlertCircle size={16} />
              <span>
                {quantity >= MAX_QUANTITY_PER_PRODUCT 
                  ? `Maximum limit of ${MAX_QUANTITY_PER_PRODUCT} items per product reached for this order.` 
                  : 'You have reached the maximum available quantity for this item.'}
              </span>
            </div>
          )}
        </div>
      </main>

      {/* Fixed Footer with Stepper & Vibrant Green Add to Cart Button */}
      <footer className="item-footer" data-step={step} data-parcel-edited={parcelChanged}>
        <div className="detail-stepper">
          <button 
            onClick={() => { setStep('down'); updateQuantity(item.id, -1); }}
            disabled={quantity === 0}
            title="Decrease"
          >−</button>
          <span className="stepper-val" aria-live="polite" aria-atomic="true">
            <span key={quantity} className="menu-quantity">{quantity || 1}</span>
          </span>
          <button 
            onClick={add}
            disabled={isLimitReached || item.stock === 0}
            title="Increase"
          >+</button>
        </div>

        <button 
          className="primary-add-cart-btn"
          onClick={event => {
            if (quantity === 0) {
              add(event);
            } else {
              window.history.back();
            }
          }}
          disabled={item.stock === 0}
        >
          <ShoppingCart size={18} key={quantity} />
          <span key={actionLabel}>{actionLabel}</span>
        </button>
      </footer>
      <CartTab />
    </div>
  );
};

export default ItemDetailScreen;
