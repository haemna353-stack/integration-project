'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart, type CartItem } from '@/hooks/useCart';

interface CartClientProps {
  initialItems: CartItem[];
  userId: string;
}

export function CartClient({ initialItems, userId }: CartClientProps) {
  const { cart, loading, updateQuantity, removeItem, clearCart, refresh } = useCart();
  const [localItems, setLocalItems] = useState<CartItem[]>(initialItems);
  const [updating, setUpdating] = useState<Set<string>>(new Set());

  // Sync local items with cart from hook
  const items = cart?.items ?? localItems;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const handleUpdateQuantity = async (itemId: string, quantity: number) => {
    setUpdating(prev => new Set(prev).add(itemId));
    try {
      await updateQuantity(itemId, quantity);
      setLocalItems(prev => prev.map(item => 
        item.id === itemId ? { ...item, quantity } : item
      ));
    } finally {
      setUpdating(prev => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    setUpdating(prev => new Set(prev).add(itemId));
    try {
      await removeItem(itemId);
      setLocalItems(prev => prev.filter(item => item.id !== itemId));
    } finally {
      setUpdating(prev => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.product.price, 0);
  const tax = subtotal * 0.1; // 10% tax
  const shipping = subtotal > 100 ? 0 : 9.99; // Free shipping over $100
  const total = subtotal + tax + shipping;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-16">
        <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2zm0 0l4 4m-4-4h-4m4 4l-4 4m4-4V7" />
        </svg>
        <h1 className="text-2xl font-bold text-secondary-900 mb-2">Your cart is empty</h1>
        <p className="text-secondary-600 mb-6">Looks like you haven't added any products yet.</p>
        <Link href="/client/catalog" className="px-6 py-3 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors inline-block">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-secondary-900">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div 
              key={item.id} 
              className="flex flex-col sm:flex-row gap-4 p-4 bg-white rounded-xl border border-secondary-200 shadow-sm"
            >
              <div className="relative w-24 h-24 sm:w-24 sm:h-24 flex-shrink-0 bg-secondary-100 rounded-lg overflow-hidden">
                {item.product.image_url ? (
                  <Image
                    src={item.product.image_url}
                    alt={item.product.name}
                    fill
                    className="object-cover"
                    sizes="96px"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <svg className="w-10 h-10 text-secondary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>

              <div className="flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <h3 className="font-semibold text-secondary-900 truncate">{item.product.name}</h3>
                  <p className="mt-1 text-lg font-semibold text-primary-600">{formatPrice(item.product.price)}</p>
                  <p className="mt-1 text-sm text-secondary-500">In stock: {item.product.stock}</p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-4 pt-4 border-t border-secondary-100">
                  <div className="flex items-center border border-secondary-300 rounded-lg overflow-hidden">
                    <button
                      onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1 || updating.has(item.id)}
                      className="px-3 py-2 text-secondary-600 hover:bg-secondary-50 disabled:opacity-50 transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                      </svg>
                    </button>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleUpdateQuantity(item.id, Math.max(1, parseInt(e.target.value) || 1))}
                      min={1}
                      max={item.product.stock}
                      className="w-16 text-center border-x border-secondary-300 focus:outline-none"
                      disabled={updating.has(item.id)}
                    />
                    <button
                      onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.product.stock || updating.has(item.id)}
                      className="px-3 py-2 text-secondary-600 hover:bg-secondary-50 disabled:opacity-50 transition-colors"
                      aria-label="Increase quantity"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-secondary-900">
                      {formatPrice(item.quantity * item.product.price)}
                    </span>
                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={updating.has(item.id)}
                      className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 bg-white rounded-xl border border-secondary-200 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-secondary-900 mb-4">Order Summary</h2>
            
            <div className="space-y-3 mb-4">
              <div className="flex justify-between text-secondary-600">
                <span>Subtotal ({items.reduce((sum, item) => sum + item.quantity, 0)} items)</span>
                <span className="font-medium text-secondary-900">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-secondary-600">
                <span>Estimated Tax (10%)</span>
                <span className="font-medium text-secondary-900">{formatPrice(tax)}</span>
              </div>
              <div className="flex justify-between text-secondary-600">
                <span>Shipping</span>
                <span className="font-medium text-secondary-900">
                  {shipping === 0 ? 'Free' : formatPrice(shipping)}
                </span>
              </div>
              {shipping > 0 && (
                <p className="text-xs text-secondary-500 text-center">
                  Free shipping on orders over $100
                </p>
              )}
            </div>

            <div className="border-t border-secondary-200 pt-4 mb-6">
              <div className="flex justify-between text-lg font-bold text-secondary-900">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            <Link
              href="/client/checkout"
              className="w-full py-3 px-4 text-center text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors block"
            >
              Proceed to Checkout
            </Link>

            <p className="mt-4 text-center text-sm text-secondary-500">
              Secure checkout powered by ShopSense AI
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}