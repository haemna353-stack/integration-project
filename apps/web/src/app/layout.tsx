// apps/web/src/app/layout.tsx
// Root layout for ShopSense AI

import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: {
    default: 'ShopSense AI - Intelligent E-commerce',
    template: '%s | ShopSense AI',
  },
  description: 'E-commerce platform with hybrid recommendation system',
  keywords: ['e-commerce', 'recommendations', 'AI', 'shopping', 'personalization'],
  authors: [{ name: 'ShopSense AI' }],
  creator: 'ShopSense AI',
  publisher: 'ShopSense AI',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://shopsense.ai',
    siteName: 'ShopSense AI',
    title: 'ShopSense AI - Intelligent E-commerce',
    description: 'E-commerce platform with hybrid recommendation system',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ShopSense AI',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ShopSense AI',
    description: 'E-commerce platform with hybrid recommendation system',
    images: ['/og-image.png'],
  },
  verification: {
    google: 'google-site-verification-code',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-secondary-50 font-sans">
        {children}
      </body>
    </html>
  );
}