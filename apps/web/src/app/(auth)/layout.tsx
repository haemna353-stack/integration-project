// apps/web/src/app/(auth)/layout.tsx
// Auth layout - no navigation, centered forms

import Link from 'next/link';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2 text-primary-600 font-bold text-2xl">
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
            <span>ShopSense AI</span>
          </Link>
          <p className="mt-2 text-secondary-600">E-commerce with intelligent recommendations</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-secondary-200 p-8">
          {children}
        </div>
        <p className="mt-6 text-center text-sm text-secondary-600">
          © 2024 ShopSense AI. All rights reserved.
        </p>
      </div>
    </div>
  );
}