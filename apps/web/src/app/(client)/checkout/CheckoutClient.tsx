'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { createClient } from '@/lib/supabase';
import { useCart } from '@/hooks/useCart';

export interface CheckoutItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: number;
    image_url: string | null;
    stock: number;
  };
}

interface CheckoutClientProps {
  initialItems: CheckoutItem[];
  userId: string;
  userEmail: string;
  userName: string;
}

export function CheckoutClient({ initialItems, userId, userEmail, userName }: CheckoutClientProps) {
  const router = useRouter();
  const { clearCart } = useCart();
  const [step, setStep] = useState<'shipping' | 'payment' | 'confirmation'>('shipping');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Shipping form state
  const [shippingForm, setShippingForm] = useState({
    fullName: userName,
    email: userEmail,
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'US',
    phone: '',
  });

  // Payment form state (simulated)
  const [paymentForm, setPaymentForm] = useState({
    cardNumber: '',
    expiry: '',
    cvc: '',
    cardName: userName,
  });

  const subtotal = initialItems.reduce((sum, item) => sum + item.quantity * item.product.price, 0);
  const tax = subtotal * 0.1;
  const shipping = subtotal > 100 ? 0 : 9.99;
  const total = subtotal + tax + shipping;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const handleShippingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('payment');
    window.scrollTo(0, 0);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    setError(null);

    try {
      const supabase = createClient();

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('ORDERS')
        .insert({
          user_id: userId,
          total_amount: total,
          status: 'confirmed',
        })
        .select('id')
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = initialItems.map(item => ({
        order_id: order.id,
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.product.price,
      }));

      const { error: itemsError } = await supabase
        .from('ORDER_ITEMS')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Record purchase interactions for each item
      const interactions = initialItems.map(item => ({
        user_id: userId,
        product_id: item.product.id,
        interaction_type: 'purchase' as const,
      }));

      await supabase.from('INTERACTIONS').insert(interactions);

      // Clear cart
      await clearCart();

      setStep('confirmation');
      window.scrollTo(0, 0);
    } catch (err) {
      console.error('Checkout failed:', err);
      setError('Failed to process order. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleBackToShipping = () => {
    setStep('shipping');
    window.scrollTo(0, 0);
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {['shipping', 'payment', 'confirmation'].map((s, i) => (
        <React.Fragment key={s}>
          <div className={`flex items-center gap-2 ${i > 0 ? 'relative' : ''}`}>
            {i > 0 && (
              <div className={`absolute left-[-50%] w-full h-0.5 ${i < 2 && step !== 'shipping' ? 'bg-primary-600' : 'bg-secondary-200'}`} />
            )}
            <div className={`relative w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium z-10 ${
              ['shipping', 'payment'].indexOf(step) >= i ? 'bg-primary-600 text-white' : 'bg-secondary-200 text-secondary-500'
            }`}>
              {['shipping', 'payment'].indexOf(step) >= i ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
              ) : (
                i + 1
              )}
            </div>
          </div>
        </React.Fragment>
      ))}
    </div>
  );

  const renderStepLabels = () => (
    <div className="flex justify-center mb-12">
      {['Shipping', 'Payment', 'Confirm'].map((label, i) => (
        <div key={label} className={`flex flex-col items-center ${i < 2 ? 'w-1/3' : ''}`}>
          <span className={`text-sm font-medium ${['shipping', 'payment', 'confirmation'].indexOf(step) >= i ? 'text-primary-600' : 'text-secondary-500'}`}>
            {label}
          </span>
        </div>
      ))}
    </div>
  );

  // Render confirmation step
  if (step === 'confirmation') {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-green-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        </div>
        <h1 className="text-3xl font-bold text-secondary-900 mb-2">Order Confirmed!</h1>
        <p className="text-secondary-600 mb-8">Thank you for your purchase. Your order has been placed successfully.</p>
        <a href="/client/account" className="px-6 py-3 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors inline-block">
          View Order History
        </a>
        <p className="mt-4 text-sm text-secondary-500">A confirmation email has been sent to {userEmail}</p>
      </div>
    );
  }

  // Render shipping/payment steps
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-secondary-900 mb-2">Checkout</h1>
        <p className="text-secondary-600">Step {step === 'shipping' ? '1' : '2'} of 2</p>
      </div>

      {renderStepIndicator()}
      {renderStepLabels()}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg" role="alert">
          {error}
        </div>
      )}

      {step === 'shipping' && (
        <form onSubmit={handleShippingSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Shipping Form */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-xl border border-secondary-200 p-6 shadow-sm">
                <h2 className="text-xl font-semibold text-secondary-900 mb-6">Shipping Information</h2>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fullName" className="block text-sm font-medium text-secondary-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      id="fullName"
                      value={shippingForm.fullName}
                      onChange={(e) => setShippingForm(prev => ({ ...prev, fullName: e.target.value }))}
                      required
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-secondary-700 mb-1">Email</label>
                    <input
                      type="email"
                      id="email"
                      value={shippingForm.email}
                      onChange={(e) => setShippingForm(prev => ({ ...prev, email: e.target.value }))}
                      required
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="address" className="block text-sm font-medium text-secondary-700 mb-1">Address</label>
                    <input
                      type="text"
                      id="address"
                      value={shippingForm.address}
                      onChange={(e) => setShippingForm(prev => ({ ...prev, address: e.target.value }))}
                      required
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label htmlFor="city" className="block text-sm font-medium text-secondary-700 mb-1">City</label>
                    <input
                      type="text"
                      id="city"
                      value={shippingForm.city}
                      onChange={(e) => setShippingForm(prev => ({ ...prev, city: e.target.value }))}
                      required
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label htmlFor="state" className="block text-sm font-medium text-secondary-700 mb-1">State</label>
                    <input
                      type="text"
                      id="state"
                      value={shippingForm.state}
                      onChange={(e) => setShippingForm(prev => ({ ...prev, state: e.target.value }))}
                      required
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label htmlFor="zipCode" className="block text-sm font-medium text-secondary-700 mb-1">ZIP Code</label>
                    <input
                      type="text"
                      id="zipCode"
                      value={shippingForm.zipCode}
                      onChange={(e) => setShippingForm(prev => ({ ...prev, zipCode: e.target.value }))}
                      required
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-secondary-700 mb-1">Phone (optional)</label>
                    <input
                      type="tel"
                      id="phone"
                      value={shippingForm.phone}
                      onChange={(e) => setShippingForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 bg-white rounded-xl border border-secondary-200 p-6 shadow-sm">
                <h2 className="text-xl font-semibold text-secondary-900 mb-4">Order Summary</h2>
                
                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {initialItems.map(item => (
                    <div key={item.id} className="flex gap-3">
                      <div className="w-16 h-16 bg-secondary-100 rounded-lg flex-shrink-0 overflow-hidden">
                        {item.product.image_url ? (
                          <Image src={item.product.image_url} alt={item.product.name} fill className="object-cover" sizes="64px" />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <svg className="w-6 h-6 text-secondary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-secondary-900 truncate">{item.product.name}</p>
                        <p className="text-sm text-secondary-500">Qty: {item.quantity}</p>
                        <p className="text-sm font-semibold text-primary-600">{formatPrice(item.quantity * item.product.price)}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-secondary-200 pt-4 space-y-2">
                  <div className="flex justify-between text-secondary-600">
                    <span>Subtotal</span>
                    <span className="font-medium text-secondary-900">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-secondary-600">
                    <span>Tax (10%)</span>
                    <span className="font-medium text-secondary-900">{formatPrice(tax)}</span>
                  </div>
                  <div className="flex justify-between text-secondary-600">
                    <span>Shipping</span>
                    <span className="font-medium text-secondary-900">{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-secondary-900 border-t border-secondary-200 pt-2">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-6 py-3 px-4 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Continue to Payment
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {step === 'payment' && (
        <form onSubmit={handlePaymentSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Payment Form */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-xl border border-secondary-200 p-6 shadow-sm">
                <h2 className="text-xl font-semibold text-secondary-900 mb-6">Payment Details</h2>
                
                <div className="space-y-4">
                  <div>
                    <label htmlFor="cardName" className="block text-sm font-medium text-secondary-700 mb-1">Name on Card</label>
                    <input
                      type="text"
                      id="cardName"
                      value={paymentForm.cardName}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, cardName: e.target.value }))}
                      required
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label htmlFor="cardNumber" className="block text-sm font-medium text-secondary-700 mb-1">Card Number</label>
                    <input
                      type="text"
                      id="cardNumber"
                      value={paymentForm.cardNumber}
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/\s/g, '');
                        const formatted = cleaned.replace(/(\d{4})/g, '$1 ').trim();
                        setPaymentForm(prev => ({ ...prev, cardNumber: formatted }));
                      }}
                      placeholder="4242 4242 4242 4242"
                      required
                      maxLength={19}
                      className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono"
                    />
                    <p className="mt-1 text-xs text-secondary-500">Test card: 4242 4242 4242 4242</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="expiry" className="block text-sm font-medium text-secondary-700 mb-1">Expiry</label>
                      <input
                        type="text"
                        id="expiry"
                        value={paymentForm.expiry}
                        onChange={(e) => setPaymentForm(prev => ({ ...prev, expiry: e.target.value.replace(/(\d{2})(\d)/, '$1/$2') }))}
                        placeholder="MM/YY"
                        required
                        maxLength={5}
                        className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label htmlFor="cvc" className="block text-sm font-medium text-secondary-700 mb-1">CVC</label>
                      <input
                        type="text"
                        id="cvc"
                        value={paymentForm.cvc}
                        onChange={(e) => setPaymentForm(prev => ({ ...prev, cvc: e.target.value }))}
                        placeholder="123"
                        required
                        maxLength={4}
                        className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 bg-white rounded-xl border border-secondary-200 p-6 shadow-sm">
                <h2 className="text-xl font-semibold text-secondary-900 mb-4">Order Summary</h2>
                
                <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                  {initialItems.map(item => (
                    <div key={item.id} className="flex gap-3">
                      <div className="w-16 h-16 bg-secondary-100 rounded-lg flex-shrink-0 overflow-hidden">
                        {item.product.image_url ? (
                          <Image src={item.product.image_url} alt={item.product.name} fill className="object-cover" sizes="64px" />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <svg className="w-6 h-6 text-secondary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-secondary-900 truncate">{item.product.name}</p>
                        <p className="text-sm text-secondary-500">Qty: {item.quantity}</p>
                        <p className="text-sm font-semibold text-primary-600">{formatPrice(item.quantity * item.product.price)}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-secondary-200 pt-4 space-y-2">
                  <div className="flex justify-between text-secondary-600">
                    <span>Subtotal</span>
                    <span className="font-medium text-secondary-900">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-secondary-600">
                    <span>Tax (10%)</span>
                    <span className="font-medium text-secondary-900">{formatPrice(tax)}</span>
                  </div>
                  <div className="flex justify-between text-secondary-600">
                    <span>Shipping</span>
                    <span className="font-medium text-secondary-900">{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-secondary-900 border-t border-secondary-200 pt-2">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={handleBackToShipping}
                    className="flex-1 py-3 px-4 text-lg font-semibold text-secondary-700 bg-white border border-secondary-300 rounded-lg hover:bg-secondary-50 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={processing}
                    className="flex-1 py-3 px-4 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
                  >
                    {processing ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Processing...
                      </span>
                    ) : (
                      `Pay ${formatPrice(total)}`
                    )}
                  </button>
                </div>

                <p className="mt-4 text-center text-xs text-secondary-500">
                  This is a simulated payment. No real charges will be made.
                </p>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}