// apps/web/src/app/page.tsx
// Home page - marketing landing page

import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-secondary-50">
      <header className="bg-white border-b border-secondary-200">
        <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center">
              <Link href="/" className="flex items-center space-x-2">
                <svg className="w-8 h-8 text-primary-600" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
                <span className="text-xl font-bold text-secondary-900">ShopSense AI</span>
              </Link>
            </div>

            <div className="hidden md:flex md:items-center md:space-x-8">
              <Link href="#features" className="text-sm font-medium text-secondary-600 hover:text-secondary-900 transition-colors">
                Features
              </Link>
              <Link href="#how-it-works" className="text-sm font-medium text-secondary-600 hover:text-secondary-900 transition-colors">
                How it Works
              </Link>
              <Link href="#pricing" className="text-sm font-medium text-secondary-600 hover:text-secondary-900 transition-colors">
                Pricing
              </Link>
            </div>

            <div className="flex items-center space-x-4">
              <Link
                href="/login"
                className="px-4 py-2 text-sm font-medium text-secondary-600 rounded-lg hover:bg-secondary-100 hover:text-secondary-900 transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
              >
                Get Started
              </Link>
            </div>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative overflow-hidden bg-white py-20 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-secondary-900">
                Intelligent E-commerce{' '}
                <span className="text-primary-600">Powered by AI</span>
              </h1>
              <p className="mt-6 text-lg sm:text-xl text-secondary-600 max-w-3xl mx-auto">
                ShopSense AI combines content-based and collaborative filtering to deliver
                personalized product recommendations that increase engagement and drive sales.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/register"
                  className="w-full sm:w-auto px-8 py-3.5 text-base font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Start Free Trial
                </Link>
                <Link
                  href="#features"
                  className="w-full sm:w-auto px-8 py-3.5 text-base font-medium text-secondary-700 border border-secondary-300 rounded-lg hover:bg-secondary-50 transition-colors"
                >
                  Learn More
                </Link>
              </div>
            </div>

            <div className="mt-16 relative">
              <div className="bg-secondary-50 rounded-2xl border border-secondary-200 p-8 sm:p-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                  <div>
                    <div className="text-4xl sm:text-5xl font-bold text-primary-600">95%+</div>
                    <div className="mt-2 text-secondary-600">Recommendation Accuracy</div>
                  </div>
                  <div className="border-l border-r border-secondary-200 md:border-0 md:border-t md:my-8 md:py-8">
                    <div className="text-4xl sm:text-5xl font-bold text-primary-600">3x</div>
                    <div className="mt-2 text-secondary-600">Conversion Increase</div>
                  </div>
                  <div>
                    <div className="text-4xl sm:text-5xl font-bold text-primary-600">Real-time</div>
                    <div className="mt-2 text-secondary-600">Personalization</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="py-20 bg-secondary-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-secondary-900">
                Why Choose ShopSense AI?
              </h2>
              <p className="mt-4 text-lg text-secondary-600">
                Our hybrid recommendation engine combines multiple algorithms for superior results.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="card-hover p-6">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-secondary-900">Hybrid Recommendations</h3>
                <p className="mt-2 text-secondary-600">
                  Combines content-based filtering (TF-IDF + Cosine) with item-based collaborative filtering for best-in-class accuracy.
                </p>
              </div>

              <div className="card-hover p-6">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-secondary-900">Real-time Personalization</h3>
                <p className="mt-2 text-secondary-600">
                  Recommendations update instantly based on user behavior, views, cart additions, and purchases.
                </p>
              </div>

              <div className="card-hover p-6">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-secondary-900">Analytics Dashboard</h3>
                <p className="mt-2 text-secondary-600">
                  Track recommendation performance, user engagement, and conversion metrics in real-time.
                </p>
              </div>

              <div className="card-hover p-6">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-secondary-900">Secure & Scalable</h3>
                <p className="mt-2 text-secondary-600">
                  Built on Supabase with row-level security, automatic scaling, and enterprise-grade infrastructure.
                </p>
              </div>

              <div className="card-hover p-6">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-secondary-900">Easy Integration</h3>
                <p className="mt-2 text-secondary-600">
                  RESTful API with simple endpoints for recommendations and similar products. SDKs for popular frameworks.
                </p>
              </div>

              <div className="card-hover p-6">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-secondary-900">Cold Start Handling</h3>
                <p className="mt-2 text-secondary-600">
                  Smart fallback strategies for new users and products using content-based features and popularity signals.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-secondary-900">
                How It Works
              </h2>
              <p className="mt-4 text-lg text-secondary-600">
                Three simple steps to integrate intelligent recommendations into your store.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="relative text-center">
                <div className="absolute left-1/2 top-0 -translate-x-1/2 w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center text-xl font-bold">
                  1
                </div>
                <div className="pt-8">
                  <h3 className="text-xl font-semibold text-secondary-900">Connect Your Data</h3>
                  <p className="mt-2 text-secondary-600">
                    Sync products, categories, and user interactions via our API or direct database connection.
                  </p>
                </div>
              </div>

              <div className="relative text-center">
                <div className="absolute left-1/2 top-0 -translate-x-1/2 w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center text-xl font-bold">
                  2
                </div>
                <div className="pt-8">
                  <h3 className="text-xl font-semibold text-secondary-900">Train Models</h3>
                  <p className="mt-2 text-secondary-600">
                    Our pipeline automatically trains content-based and collaborative models on your data.
                  </p>
                </div>
              </div>

              <div className="relative text-center">
                <div className="absolute left-1/2 top-0 -translate-x-1/2 w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center text-xl font-bold">
                  3
                </div>
                <div className="pt-8">
                  <h3 className="text-xl font-semibold text-secondary-900">Get Recommendations</h3>
                  <p className="mt-2 text-secondary-600">
                    Call our API for real-time personalized recommendations and similar products.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="py-20 bg-secondary-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-secondary-900">
                Simple, Transparent Pricing
              </h2>
              <p className="mt-4 text-lg text-secondary-600">
                Choose the plan that fits your needs. All plans include a 14-day free trial.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="card-hover p-8">
                <h3 className="text-lg font-semibold text-secondary-900">Starter</h3>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-secondary-900">$49</span>
                  <span className="text-secondary-500">/month</span>
                </div>
                <ul className="mt-6 space-y-3">
                  <li className="flex items-center text-secondary-600">
                    <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Up to 10,000 recommendations/month
                  </li>
                  <li className="flex items-center text-secondary-600">
                    <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Content-based + Collaborative filtering
                  </li>
                  <li className="flex items-center text-secondary-600">
                    <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Basic analytics dashboard
                  </li>
                  <li className="flex items-center text-secondary-600">
                    <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Email support
                  </li>
                </ul>
                <button className="mt-8 w-full btn-outline">Get Started</button>
              </div>

              <div className="card-hover p-8 relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary-600 text-white text-sm font-medium rounded-full">
                  Most Popular
                </div>
                <div className="border-2 border-primary-500 rounded-xl">
                  <h3 className="text-lg font-semibold text-secondary-900">Professional</h3>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-secondary-900">$149</span>
                    <span className="text-secondary-500">/month</span>
                  </div>
                  <ul className="mt-6 space-y-3">
                    <li className="flex items-center text-secondary-600">
                      <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Up to 100,000 recommendations/month
                    </li>
                    <li className="flex items-center text-secondary-600">
                      <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      All algorithms + Hybrid weighting
                    </li>
                    <li className="flex items-center text-secondary-600">
                      <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Advanced analytics & A/B testing
                    </li>
                    <li className="flex items-center text-secondary-600">
                      <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Priority email & chat support
                    </li>
                  </ul>
                  <button className="mt-8 w-full btn-primary">Get Started</button>
                </div>
              </div>

              <div className="card-hover p-8">
                <h3 className="text-lg font-semibold text-secondary-900">Enterprise</h3>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-secondary-900">Custom</span>
                </div>
                <ul className="mt-6 space-y-3">
                  <li className="flex items-center text-secondary-600">
                    <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Unlimited recommendations
                  </li>
                  <li className="flex items-center text-secondary-600">
                    <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Custom model training & deployment
                  </li>
                  <li className="flex items-center text-secondary-600">
                    <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Dedicated infrastructure & SLA
                  </li>
                  <li className="flex items-center text-secondary-600">
                    <svg className="w-5 h-5 text-primary-600 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    24/7 dedicated support & CSM
                  </li>
                </ul>
                <button className="mt-8 w-full btn-outline">Contact Sales</button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-secondary-900 text-secondary-300 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <Link href="/" className="flex items-center space-x-2">
                <svg className="w-8 h-8 text-primary-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
                <span className="text-xl font-bold text-white">ShopSense AI</span>
              </Link>
              <p className="mt-4 text-sm">Intelligent e-commerce recommendations powered by hybrid AI.</p>
            </div>
            <div>
              <h4 className="font-semibold text-white">Product</h4>
              <ul className="mt-4 space-y-2 text-sm">
                <li><Link href="#features" className="hover:text-white transition-colors">Features</Link></li>
                <li><Link href="#pricing" className="hover:text-white transition-colors">Pricing</Link></li>
                <li><Link href="/docs" className="hover:text-white transition-colors">Documentation</Link></li>
                <li><Link href="/api" className="hover:text-white transition-colors">API Reference</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white">Company</h4>
              <ul className="mt-4 space-y-2 text-sm">
                <li><Link href="/about" className="hover:text-white transition-colors">About</Link></li>
                <li><Link href="/blog" className="hover:text-white transition-colors">Blog</Link></li>
                <li><Link href="/careers" className="hover:text-white transition-colors">Careers</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white">Legal</h4>
              <ul className="mt-4 space-y-2 text-sm">
                <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link href="/cookies" className="hover:text-white transition-colors">Cookie Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-secondary-800 pt-8 text-center text-sm">
            <p>© 2024 ShopSense AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}