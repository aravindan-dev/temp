import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { FoodItem } from '../types';
import { useCart, MAX_QUANTITY_PER_PRODUCT } from '../contexts/CartContext';
import { useFood } from '../contexts/FoodContext';
import { Star, Heart } from 'lucide-react';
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
  const { isFavorite, toggleFavorite } = useFood();
  const isLiked = isFavorite(item.id);
  const quantity = getItemQuantity(item.id);
  const isLimitReached = (item.stock !== undefined && quantity >= item.stock && item.stock > 0) || quantity >= MAX_QUANTITY_PER_PRODUCT;

  const rating = item.rating !== undefined ? item.rating : 0;
  const ratingCount = item.ratingCount !== undefined ? item.ratingCount : 0;

  const handleLikeToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(item.id);
  };

  if (variant === 'carousel') {
    return (
      <div 
        className={`item-card-carousel ${item.stock === 0 ? 'out-of-stock' : ''}`}
        onClick={() => navigate(`/item/${item.id}`)}
      >
        <button 
          className="card-heart-btn" 
          onClick={handleLikeToggle}
          title={isLiked ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart 
            size={14} 
            fill={isLiked ? '#ef4444' : 'none'} 
            color={isLiked ? '#ef4444' : 'currentColor'} 
          />
        </button>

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
            <div className="carousel-placeholder">🍲</div>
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
            <div className="carousel-action-container">
              {quantity === 0 ? (
                <button 
                  className="carousel-plus-btn"
                  onClick={() => addToCart(item)}
                  disabled={item.stock === 0}
                  title="Add to cart"
                >
                  +
                </button>
              ) : (
                <div className="carousel-qty-controls">
                  <button onClick={() => updateQuantity(item.id, -1)}>−</button>
                  <span className="carousel-qty">{quantity}</span>
                  <button 
                    onClick={() => addToCart(item)}
                    disabled={isLimitReached}
                  >+</button>
                </div>
              )}
            </div>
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
          <div className="list-placeholder">🍲</div>
        )}
        {item.isPopular && item.stock !== 0 && <span className="bestseller-badge">Popular</span>}
        {item.stock === 0 && <span className="soldout-badge">Sold Out</span>}
      </div>

      <div className="list-info">
        <div className="list-title-row">
          <div className="list-title-wrapper" style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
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
            {quantity === 0 ? (
              <button 
                className="list-add-btn"
                onClick={() => addToCart(item)}
                disabled={item.stock === 0}
              >
                + Add
              </button>
            ) : (
              <div className="list-qty-controls">
                <button onClick={() => updateQuantity(item.id, -1)}>−</button>
                <span className="list-qty">{quantity}</span>
                <button 
                  onClick={() => addToCart(item)}
                  disabled={isLimitReached}
                >+</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemCard;
