import { useState } from 'react';
import { Heart } from 'lucide-react';
import { useFood } from '../contexts/FoodContext';
import type { FoodItem } from '../types';
import './FavoriteButton.css';

interface FavoriteButtonProps {
  item: FoodItem;
  className: string;
  size?: number;
}

export default function FavoriteButton({ item, className, size = 14 }: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite } = useFood();
  const liked = isFavorite(item.id);
  // Only the tapped copy celebrates. Other cards for the same item quietly update.
  const [response, setResponse] = useState<'save' | 'remove'>();

  return (
    <button
      type="button"
      className={`${className} favorite-action`}
      aria-label={`Favorite ${item.name}`}
      aria-pressed={liked}
      title={liked ? 'Remove from favorites' : 'Add to favorites'}
      data-response={response}
      onClick={event => {
        event.stopPropagation();
        if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
          setResponse(liked ? 'remove' : 'save');
        }
        toggleFavorite(item.id);
      }}
    >
      <span
        className="favorite-icon"
        aria-hidden="true"
        onAnimationEnd={event => {
          if (!event.pseudoElement) setResponse(undefined);
        }}
      >
        <Heart size={size} />
        <Heart size={size} fill="currentColor" className="favorite-fill" />
      </span>
    </button>
  );
}
