/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import type { FoodItem, CartItem } from '../types';

export const MAX_QUANTITY_PER_PRODUCT = 7;

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: FoodItem, isParcel?: boolean) => boolean;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, delta: number) => void;
  toggleParcel: (itemId: string) => void;
  clearCart: () => void;
  getItemQuantity: (itemId: string) => number;
  totalItems: number;
  totalPrice: number;
  stockError: string | null;
  clearStockError: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const savedCart = localStorage.getItem('cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });
  const [stockError, setStockError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const clearStockError = () => setStockError(null);

  const addToCart = (item: FoodItem, isParcel?: boolean) => {
    const existingItem = cart.find((i) => i.id === item.id);
    const currentQty = existingItem ? existingItem.quantity : 0;

    // Quantity limit check: Max 7 per product per order
    if (currentQty >= MAX_QUANTITY_PER_PRODUCT) {
      setStockError(`Limit of ${MAX_QUANTITY_PER_PRODUCT} items per product reached for ${item.name}`);
      return false;
    }

    // Stock check
    if (item.stock !== undefined && currentQty >= item.stock) {
      setStockError(`Maximum available stock reached for ${item.name}`);
      return false;
    }

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((i) => i.id === item.id);

      if (existingIndex !== -1) {
        const newCart = [...prevCart];
        newCart[existingIndex] = {
          ...newCart[existingIndex],
          quantity: newCart[existingIndex].quantity + 1,
          isParcel: isParcel !== undefined ? isParcel : newCart[existingIndex].isParcel
        };
        return newCart;
      }
      return [...prevCart, { ...item, quantity: 1, isParcel: !!isParcel }];
    });
    return true;
  };

  const toggleParcel = (itemId: string) => {
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === itemId && item.parcellable ? { ...item, isParcel: !item.isParcel } : item
      )
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, delta: number) => {
    const existingItem = cart.find((item) => item.id === itemId);
    if (!existingItem) return;

    // Quantity limit check for increment: Max 7 per product per order
    if (delta > 0 && existingItem.quantity >= MAX_QUANTITY_PER_PRODUCT) {
      setStockError(`Limit of ${MAX_QUANTITY_PER_PRODUCT} items per product reached for ${existingItem.name}`);
      return;
    }

    // Stock check for increment
    if (delta > 0 && existingItem.stock !== undefined && existingItem.quantity >= existingItem.stock) {
      setStockError(`Maximum available stock reached for ${existingItem.name}`);
      return;
    }

    setCart((prevCart) => {
      const index = prevCart.findIndex((item) => item.id === itemId);
      if (index !== -1) {
        const item = prevCart[index];
        const newQty = item.quantity + delta;

        if (newQty > 0) {
          const cappedQty = Math.min(newQty, MAX_QUANTITY_PER_PRODUCT);
          const newCart = [...prevCart];
          newCart[index] = { ...newCart[index], quantity: cappedQty };
          return newCart;
        } else {
          return prevCart.filter((item) => item.id !== itemId);
        }
      }
      return prevCart;
    });
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('cart');
  };

  const getItemQuantity = (itemId: string) => {
    const item = cart.find((i) => i.id === itemId);
    return item ? item.quantity : 0;
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum, item) => sum + (item.price + (item.isParcel ? 5 : 0)) * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        toggleParcel,
        clearCart,
        getItemQuantity,
        totalItems,
        totalPrice,
        stockError,
        clearStockError,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
