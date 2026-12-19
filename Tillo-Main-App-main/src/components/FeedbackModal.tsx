import React, { useEffect, useRef, useState } from 'react';
import { Star, X } from 'lucide-react';
import './FeedbackModal.css';

const sheetMedia = '(max-width: 767px), (pointer: coarse) and (max-height: 500px)';

interface OrderItem {
  productId: number;
  productName: string;
  price: number;
  quantity: number;
}

interface Order {
  id: number;
  orderNumber: string;
  items: OrderItem[];
}

interface FeedbackModalProps {
  order: Order;
  userName: string;
  userId: number;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ order, userName, userId, onClose, onSubmit }) => {
  const [ratings, setRatings] = useState<Record<number, number>>(
    order.items.reduce((acc, item) => ({ ...acc, [item.productId]: 0 }), {})
  );
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const mobile = window.matchMedia(sheetMedia);
    const viewport = window.visualViewport;
    const previousFocus = document.activeElement;

    // Keep the sheet above keyboards that resize only the visual viewport.
    const fitSheet = () => {
      if (!mobile.matches || !viewport || viewport.scale !== 1) return;
      overlay.style.setProperty('--sheet-top', `${viewport.offsetTop}px`);
      overlay.style.setProperty('--sheet-height', `${viewport.height}px`);
    };

    // The form's height can settle a frame after the keyboard resizes the viewport.
    const form = overlay.querySelector('.feedback-body');
    const observer = new ResizeObserver(() => {
      if (mobile.matches && document.activeElement?.id === 'feedback-comment') {
        document.activeElement.scrollIntoView({ block: 'nearest' });
      }
    });
    if (form) observer.observe(form);
    fitSheet();
    if (mobile.matches) overlay.querySelector<HTMLElement>('.feedback-modal')?.focus({ preventScroll: true });
    viewport?.addEventListener('resize', fitSheet);
    viewport?.addEventListener('scroll', fitSheet);
    return () => {
      observer.disconnect();
      viewport?.removeEventListener('resize', fitSheet);
      viewport?.removeEventListener('scroll', fitSheet);
      if (mobile.matches && previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const handleDialogKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!window.matchMedia(sheetMedia).matches) return;
    if (event.key === 'Escape' && !isSubmitting) onClose();
    if (event.key !== 'Tab') return;
    const controls = event.currentTarget.querySelectorAll<HTMLElement>('button:enabled, textarea:enabled');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.target === (event.shiftKey ? first : last) || (event.shiftKey && event.target === event.currentTarget)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  };

  const handleSetRating = (productId: number, rating: number) => {
    setErrorMessage('');
    setRatings(prev => ({ ...prev, [productId]: rating }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    // Check if at least one item is rated
    const hasAtLeastOneRating = Object.values(ratings).some(r => r > 0);
    if (!hasAtLeastOneRating) {
      setErrorMessage('Choose a star rating for at least one item.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    
    const itemRatings = order.items.map(item => ({
      productId: item.productId,
      productName: item.productName,
      rating: ratings[item.productId] || 0
    }));

    const feedbackData = {
      order: { id: order.id },
      userId: userId,
      userName: userName,
      itemRatings: itemRatings,
      comment: comment
    };

    try {
      await onSubmit(feedbackData);
    } catch (error) {
      console.error('Error submitting feedback:', error);
      setErrorMessage('Couldn’t send your rating. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div ref={overlayRef} className="feedback-overlay" onClick={isSubmitting ? undefined : onClose}>
      <div 
        className="feedback-modal"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
        aria-describedby="feedback-subtitle"
        onKeyDown={handleDialogKey}
        onClick={e => e.stopPropagation()}
      >
        <div className="feedback-header">
          <h2 id="feedback-title">Rate Your Meal</h2>
          <p id="feedback-subtitle">How was your experience?</p>
          <button type="button" className="feedback-close" aria-label="Close rating" disabled={isSubmitting} onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form id="meal-feedback" onSubmit={handleSubmit} className="feedback-body">
          {order.items.map((item) => (
            <div key={item.productId} className="rating-item-card">
              <div className="rating-item-info">
                <span className="rating-item-name">{item.productName}</span>
                <span className="rating-quantity">
                  {item.quantity} {item.quantity > 1 ? 'Units' : 'Unit'}
                </span>
              </div>
              <div className="stars-container" role="group" aria-label={`Rate ${item.productName}`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} out of 5 stars`}
                    aria-pressed={ratings[item.productId] === star}
                    className={`star-btn ${ratings[item.productId] >= star ? 'active' : ''}`}
                    onClick={() => handleSetRating(item.productId, star)}
                  >
                    <span className="score-star">
                      <Star size={32} fill={ratings[item.productId] >= star ? "currentColor" : "none"} strokeWidth={2} />
                      <Star className="score-fill" size={32} fill="currentColor" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="feedback-comment-section">
            <label htmlFor="feedback-comment">Additional Comments</label>
            <textarea 
              id="feedback-comment"
              aria-describedby="feedback-count"
              placeholder="What did you like or what can we improve?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={200}
            />
            <span className="feedback-count" id="feedback-count">{comment.length}/200</span>
          </div>
        </form>

        {errorMessage && <p className="rating-notice" role="alert">{errorMessage}</p>}
        <div className="feedback-footer">
          <button type="button" className="btn-skip-feedback" onClick={onClose} disabled={isSubmitting}>
            Skip
          </button>
          <button 
            type="submit" 
            className="btn-submit-feedback" 
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            form="meal-feedback"
          >
            {isSubmitting ? 'Sending...' : 'Submit Rating'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FeedbackModal;
