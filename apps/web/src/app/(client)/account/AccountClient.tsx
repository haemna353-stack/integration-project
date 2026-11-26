'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';

interface OrderItem {
  id: string;
  quantity: number;
  unit_price: number;
  product: {
    id: string;
    name: string;
    image_url: string | null;
    price: number;
  };
}

interface Order {
  id: string;
  total_amount: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  created_at: string;
  items: OrderItem[];
}

interface Profile {
  full_name: string;
  email: string;
  role: string;
  created_at: string;
}

interface AccountClientProps {
  user: any;
  profile: Profile;
  initialOrders: Order[];
}

export function AccountClient({ user, profile, initialOrders }: AccountClientProps) {
  const { signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'orders'>('profile');
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [profileForm, setProfileForm] = useState({
    full_name: profile.full_name,
    email: profile.email,
  });
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'shipped': return 'bg-blue-100 text-blue-800';
      case 'confirmed': return 'bg-primary-100 text-primary-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-secondary-100 text-secondary-800';
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaveSuccess(false);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('USERS')
        .update({ full_name: profileForm.full_name })
        .eq('id', user.id);

      if (error) throw error;

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to update profile:', err);
      setError('Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-secondary-900">My Account</h1>
          <p className="text-secondary-600">Manage your profile and view order history</p>
        </div>
        <button
          onClick={handleSignOut}
          className="px-4 py-2 text-sm font-medium text-secondary-600 bg-white border border-secondary-300 rounded-lg hover:bg-secondary-50 transition-colors"
        >
          Sign Out
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-secondary-200">
        <nav className="flex gap-8" aria-label="Account sections">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'profile'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-secondary-500 hover:text-secondary-700'
            }`}
          >
            Profile
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'orders'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-secondary-500 hover:text-secondary-700'
            }`}
          >
            Order History
          </button>
        </nav>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg" role="alert">
          {error}
        </div>
      )}

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="max-w-2xl">
          <div className="bg-white rounded-xl border border-secondary-200 p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-secondary-900 mb-6">Profile Information</h2>
            
            <form onSubmit={handleProfileSubmit} className="space-y-6">
              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-secondary-700 mb-1">Full Name</label>
                <input
                  type="text"
                  id="fullName"
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm(prev => ({ ...prev, full_name: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-secondary-700 mb-1">Email</label>
                <input
                  type="email"
                  id="email"
                  value={profileForm.email}
                  disabled
                  className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg bg-secondary-50"
                />
                <p className="mt-1 text-xs text-secondary-500">Email cannot be changed. Contact support if you need to update it.</p>
              </div>
              <div className="pt-4 border-t border-secondary-200">
                <p className="text-sm text-secondary-600">Member since {formatDate(profile.created_at)}</p>
              </div>
              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 text-sm font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                {saveSuccess && (
                  <span className="flex items-center text-sm text-green-600">
                    <svg className="w-5 h-5 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    Saved!
                  </span>
                )}
              </div>
            </form>
          </div>

          {/* Account Info */}
          <div className="mt-6 bg-white rounded-xl border border-secondary-200 p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-secondary-900 mb-4">Account Details</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-secondary-600">Role</dt>
                <dd className="font-medium text-secondary-900 capitalize">{profile.role}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-secondary-600">User ID</dt>
                <dd className="font-mono text-secondary-900">{user.id}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div>
          {orders.length === 0 ? (
            <div className="text-center py-16">
              <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2zm0 0l4 4m-4-4h-4m4 4l-4 4m4-4V7" />
              </svg>
              <h2 className="text-xl font-semibold text-secondary-900 mb-2">No orders yet</h2>
              <p className="text-secondary-600 mb-6">When you place an order, it will appear here.</p>
              <a href="/client/catalog" className="px-6 py-3 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors inline-block">
                Start Shopping
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map(order => (
                <div key={order.id} className="bg-white rounded-xl border border-secondary-200 shadow-sm overflow-hidden">
                  <div className="p-4 sm:p-6 border-b border-secondary-200 bg-secondary-50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-secondary-900">Order <span className="font-mono">{order.id.slice(0, 8).toUpperCase()}</span></p>
                        <p className="text-sm text-secondary-600">Placed on {formatDate(order.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                        <span className="text-lg font-bold text-primary-600">{formatPrice(order.total_amount)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 sm:p-6">
                    <div className="space-y-3">
                      {order.items.map(item => (
                        <div key={item.id} className="flex gap-4">
                          <div className="w-16 h-16 bg-secondary-100 rounded-lg flex-shrink-0 overflow-hidden">
                            {item.product.image_url ? (
                              <img src={item.product.image_url} alt={item.product.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="flex items-center justify-center h-full">
                                <svg className="w-6 h-6 text-secondary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-secondary-900 truncate">{item.product.name}</p>
                            <p className="text-sm text-secondary-500">Qty: {item.quantity} × {formatPrice(item.unit_price)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-secondary-900">{formatPrice(item.quantity * item.unit_price)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}