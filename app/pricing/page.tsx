'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'

// Dynamically import PayPalButton to prevent SSR issues with window.paypal
const PayPalButton = dynamic(() => import('@/components/PayPalButton'), { ssr: false })

export default function PricingPage() {
  const [isPro, setIsPro] = useState<boolean | null>(null)
  const [showPayPal, setShowPayPal] = useState(false)

  useEffect(() => {
    // Check if user already has Pro via API
    fetch('/api/licenses/verify')
      .then(r => r.json())
      .then(data => setIsPro(data.isPro))
      .catch(() => setIsPro(false))
  }, [])

  function handleUpgradeSuccess(licenseKey: string) {
    setIsPro(true)
    console.log('License activated:', licenseKey)
  }

  return (
    <main className="max-w-4xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Pricing</h1>
        <p className="text-gray-600 text-lg">
          Simple pricing that grows with your business
        </p>
      </div>

      {isPro && (
        <div className="mb-8 bg-green-50 border border-green-200 rounded-xl p-4 text-center text-green-800 font-medium">
          You are on the Pro plan. Enjoy all features!
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-8">
        {/* Free */}
        <div className="border border-gray-200 rounded-2xl p-8">
          <div className="text-lg font-semibold text-gray-700 mb-1">Free</div>
          <div className="text-4xl font-bold text-gray-900 mb-2">$0</div>
          <p className="text-gray-500 text-sm mb-6">Forever free</p>
          <ul className="space-y-3 text-sm text-gray-600 mb-8">
            {[
              '1 Stripe account',
              'Up to 10 failed payments / month',
              'Fixed retry schedule (1, 3, 7 days)',
              'Default email templates',
              'Basic dashboard',
            ].map(item => (
              <li key={item} className="flex items-center gap-2">
                <span className="text-green-500">✓</span> {item}
              </li>
            ))}
            {[
              'Custom retry intervals',
              'Custom branded templates',
              'Slack notifications',
              'Weekly digest reports',
            ].map(item => (
              <li key={item} className="flex items-center gap-2 opacity-40">
                <span>✗</span> {item}
              </li>
            ))}
          </ul>
          <Link
            href="/auth/signup"
            className="block text-center border border-gray-300 hover:bg-gray-50 font-semibold px-6 py-3 rounded-lg transition-colors text-sm"
          >
            Get Started Free
          </Link>
        </div>

        {/* Pro */}
        <div className="border-2 border-indigo-600 rounded-2xl p-8 relative">
          <div className="absolute -top-3 left-6 bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full">
            BEST VALUE
          </div>
          <div className="text-lg font-semibold text-indigo-700 mb-1">Pro</div>
          <div className="text-4xl font-bold text-gray-900 mb-2">
            $29<span className="text-lg font-normal text-gray-500"> one-time</span>
          </div>
          <p className="text-gray-500 text-sm mb-6">Pay once, use forever. No recurring charges.</p>
          <ul className="space-y-3 text-sm text-gray-600 mb-8">
            {[
              'Unlimited Stripe accounts',
              'Unlimited failed payments',
              'Custom retry intervals',
              'Custom branded email templates',
              'Slack notifications',
              'Weekly digest reports',
              'Advanced analytics',
              'Priority support',
            ].map(item => (
              <li key={item} className="flex items-center gap-2">
                <span className="text-indigo-500">✓</span> {item}
              </li>
            ))}
          </ul>

          {isPro ? (
            <div className="text-center py-3 bg-green-100 text-green-800 font-semibold rounded-lg text-sm">
              Active Plan
            </div>
          ) : (
            <>
              {!showPayPal ? (
                <button
                  onClick={() => setShowPayPal(true)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
                >
                  Upgrade to Pro — $29 one-time
                </button>
              ) : (
                <div className="mt-2">
                  <p className="text-sm text-gray-500 mb-3 text-center">Secure payment via PayPal</p>
                  <PayPalButton onSuccess={handleUpgradeSuccess} />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="mt-12 text-center text-sm text-gray-500">
        <p>Questions? <a href="mailto:support@dunninglite.com" className="text-indigo-600 hover:underline">Contact us</a></p>
      </div>
    </main>
  )
}
