'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCartCount } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';

const navigation = [
  { name: 'Home', href: '/client' },
  { name: 'Catalog', href: '/client/catalog' },
  { name: 'Cart', href: '/client/cart' },
  { name: 'Account', href: '/client/account' },
];

export function Header() {
  const pathname = usePathname();
  const { user, loading: authLoading, signOut, isAuthenticated } = useAuth();
  const { count: cartCount, loading: cartLoading } = useCartCount();

  return (
    <header className="bg-white border-b border-secondary-200 sticky top-0 z-40">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link href="/client" className="flex items-center space-x-2">
              <svg className="w-8 h-8 text-primary-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
              <span className="text-xl font-bold text-secondary-900">ShopSense AI</span>
            </Link>

            <div className="hidden md:flex md:items-center md:space-x-1">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    pathname === item.href
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-secondary-600 hover:text-secondary-900 hover:bg-secondary-50'
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Search */}
            <div className="hidden lg:block">
              <form action="/client/catalog" className="relative">
                <input
                  type="search"
                  name="q"
                  placeholder="Search products..."
                  className="w-64 pl-10 pr-4 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-secondary-50"
                  aria-label="Search products"
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </form>
            </div>

            {/* Cart Link */}
            <Link href="/client/cart" className="relative p-2 text-secondary-600 hover:text-secondary-900 transition-colors rounded-lg hover:bg-secondary-50" aria-label="Shopping cart">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2zm0 0l4 4m-4-4h-4m4 4l-4 4m4-4V7" />
              </svg>
              {(cartCount > 0 || cartLoading) && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center bg-primary-600 text-white text-xs font-medium rounded-full animate-pulse">
                  {cartLoading ? '…' : cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </Link>

            {/* User Menu */}
            {isAuthenticated && user ? (
              <div className="hidden sm:flex sm:items-center sm:space-x-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-secondary-900">{user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'}</p>
                  <p className="text-xs text-secondary-500">{user.email}</p>
                </div>
                <button
                  onClick={signOut}
                  className="px-3 py-2 text-sm font-medium text-secondary-600 rounded-lg hover:bg-secondary-100 hover:text-secondary-900 transition-colors"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex sm:items-center sm:space-x-2">
                <Link href="/login" className="px-3 py-2 text-sm font-medium text-secondary-600 rounded-lg hover:bg-secondary-100 hover:text-secondary-900 transition-colors">
                  Sign in
                </Link>
                <Link href="/register" className="px-3 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors">
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button className="lg:hidden p-2 text-secondary-600 hover:text-secondary-900 transition-colors rounded-lg hover:bg-secondary-50" aria-label="Open menu">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}