import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { FoodItem } from '../types';
import { useCart, MAX_QUANTITY_PER_PRODUCT } from '../contexts/CartContext';
import { Star, UtensilsCrossed } from 'lucide-react';
import { flyToCart } from './cartFlight';
import FavoriteButton from './FavoriteButton';
import './ItemCard.css';

interface ItemCardProps {
  item: FoodItem;
  isLast?: boolean;
  variant?: 'carousel' | 'list';
}

export const VegNonVegIcon: React.FC<{ isVeg: boolean }> = ({ isVeg }) => {
  return (
    <div className={`veg-nonveg-indicator ${isVeg ? 'veg' : 'non-veg'}`} title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}>
      <div className="dot"></div>
    </div>
  );
};

const ItemCard: React.FC<ItemCardProps> = ({ item, isLast, variant = 'list' }) => {
  const navigate = useNavigate();
  const { addToCart, updateQuantity, getItemQuantity } = useCart();
  const quantity = getItemQuantity(item.id);
  const [step, setStep] = React.useState<'up' | 'down'>();
  const isLimitReached = (item.stock !== undefined && quantity >= item.stock && item.stock > 0) || quantity >= MAX_QUANTITY_PER_PRODUCT;

  const rating = item.rating !== undefined ? item.rating : 0;
  const ratingCount = item.ratingCount !== undefined ? item.ratingCount : 0;

  function add(event: React.MouseEvent<HTMLButtonElement>) {
    if (addToCart(item)) {
      setStep('up');
      flyToCart(event.currentTarget, item.image);
    }
  }

  function decrease() {
    setStep('down');
    updateQuantity(item.id, -1);
  }

  const controls = quantity === 0 ? (
    <button
      className={variant === 'carousel' ? 'carousel-plus-btn' : 'list-add-btn'}
      onClick={add}
      data-step={step}
      disabled={item.stock === 0}
      aria-label={`Add ${item.name} to cart`}
      title="Add to cart"
    >
      {variant === 'carousel' ? '+' : '+ Add'}
    </button>
  ) : (
    <div className={`${variant}-qty-controls`} data-step={step}>
      <button aria-label={`Decrease ${item.name}`} onClick={decrease}>−</button>
      <span className={`${variant}-qty`} aria-live="polite" aria-atomic="true">
        <span key={quantity} className="menu-quantity">{quantity}</span>
      </span>
      <button
        aria-label={`Increase ${item.name}`}
        onClick={add}
        disabled={isLimitReached}
      >+</button>
    </div>
  );

  if (variant === 'carousel') {
    return (
      <div 
        className={`item-card-carousel ${item.stock === 0 ? 'out-of-stock' : ''}`}
        onClick={() => navigate(`/item/${item.id}`)}
      >
        <FavoriteButton item={item} className="card-heart-btn" />

        {ratingCount > 0 && (
          <div className="carousel-rating-badge">
            <Star size={10} fill="currentColor" className="star-icon-filled" />
            <span>{rating.toFixed(1)}</span>
          </div>
        )}

        <div className="carousel-image-container">
          {item.image ? (
            <img src={item.image} alt={item.name} className="carousel-image" />
          ) : (
            <div className="carousel-placeholder">
              <UtensilsCrossed size={28} strokeWidth={1.75} aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="carousel-info">
          <div className="carousel-title-row" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px', minWidth: 0 }}>
            <VegNonVegIcon isVeg={item.isVeg} />
            <h3 className="carousel-item-name" style={{ margin: 0, flex: 1, minWidth: 0 }}>{item.name}</h3>
          </div>
          <p className="carousel-vendor">{item.stallName || 'Canteen'}</p>

          <div className="carousel-footer" onClick={(e) => e.stopPropagation()}>
            <span className="carousel-price">₹{item.price.toFixed(2)}</span>
            <div className="carousel-action-container">{controls}</div>
          </div>
        </div>
      </div>
    );
  }

  // default 'list' layout
  return (
    <div 
      className={`item-card-list ${isLast ? 'last' : ''} ${item.stock === 0 ? 'out-of-stock' : ''} ${isLimitReached ? 'limit-reached' : ''}`} 
      onClick={() => navigate(`/item/${item.id}`)}
    >
      <div className="list-image-container" onClick={(e) => e.stopPropagation()}>
        {item.image ? (
          <img src={item.image} alt={item.name} className="list-image" />
        ) : (
          <div className="list-placeholder">
            <UtensilsCrossed size={24} strokeWidth={1.75} aria-hidden="true" />
          </div>
        )}
        {item.isPopular && item.stock !== 0 && <span className="bestseller-badge">Popular</span>}
        {item.stock === 0 && <span className="soldout-badge">Sold Out</span>}
      </div>

      <div className="list-info">
        <div className="list-title-row">
          <div className="list-title-wrapper">
            <VegNonVegIcon isVeg={item.isVeg} />
            <h3 className="list-item-name" style={{ lineHeight: 1.25 }}>{item.name}</h3>
          </div>
          {ratingCount > 0 && (
            <div className="list-rating-badge">
              <Star size={10} fill="currentColor" className="star-icon-filled" />
              <span>{rating.toFixed(1)}</span>
            </div>
          )}
        </div>

        <p className="list-vendor">{item.stallName || 'Canteen'}</p>

        <div className="list-footer" onClick={(e) => e.stopPropagation()}>
          <span className="list-price">₹{item.price.toFixed(2)}</span>
          
          <div className="list-action-container">
            <FavoriteButton item={item} className="list-heart-btn" size={17} />
            {controls}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemCard;
