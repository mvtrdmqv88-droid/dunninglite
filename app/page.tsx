import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="bg-white">
      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 text-sm font-medium px-3 py-1 rounded-full mb-6">
          Recover 30–70% of failed payments automatically
        </div>
        <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
          Dunning automation for<br />
          <span className="text-indigo-600">small subscription businesses</span>
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          DunningLite monitors your Stripe account, retries failed payments on a smart schedule,
          and sends friendly emails — all in 5 minutes of setup.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link
            href="/auth/signup"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
          >
            Start Free — No Credit Card
          </Link>
          <Link
            href="/pricing"
            className="text-indigo-600 hover:underline font-medium"
          >
            See Pricing →
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Everything you need to recover lost revenue
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: '⚡',
                title: 'Smart Retry Schedule',
                desc: 'Automatic retries at +1, +3, and +7 days. Pro users can customise the exact intervals.',
              },
              {
                icon: '📧',
                title: 'Friendly Email Sequences',
                desc: '3 pre-written dunning emails — reminder, re-reminder, and last-chance — sent automatically via Resend.',
              },
              {
                icon: '📊',
                title: 'Recovery Dashboard',
                desc: 'See every failed payment, its current status, and how much revenue you have recovered this month.',
              },
              {
                icon: '🔗',
                title: 'Stripe Webhook Integration',
                desc: 'Paste your webhook secret and you\'re done. Supports multiple Stripe accounts on Pro.',
              },
              {
                icon: '🔔',
                title: 'Owner Notifications',
                desc: 'Get an email when a payment is recovered. Pro: weekly digest + Slack notifications.',
              },
              {
                icon: '🛡️',
                title: 'Auto-Cancel Churned Users',
                desc: 'After all retries are exhausted, the subscription is cancelled automatically.',
              },
            ].map(f => (
              <div key={f.title} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="text-3xl mb-3">{f.icon}</div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-600 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-16 max-w-4xl mx-auto px-4" id="pricing">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Simple Pricing</h2>
        <div className="grid md:grid-cols-2 gap-8">
          {/* Free */}
          <div className="border border-gray-200 rounded-2xl p-8">
            <div className="text-lg font-semibold text-gray-700 mb-1">Free</div>
            <div className="text-4xl font-bold text-gray-900 mb-6">$0</div>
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
            </ul>
            <Link
              href="/auth/signup"
              className="block text-center border border-indigo-600 text-indigo-600 hover:bg-indigo-50 font-semibold px-6 py-3 rounded-lg transition-colors"
            >
              Get Started Free
            </Link>
          </div>

          {/* Pro */}
          <div className="border-2 border-indigo-600 rounded-2xl p-8 relative">
            <div className="absolute -top-3 left-6 bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full">
              MOST POPULAR
            </div>
            <div className="text-lg font-semibold text-indigo-700 mb-1">Pro</div>
            <div className="text-4xl font-bold text-gray-900 mb-6">
              $29<span className="text-lg font-normal text-gray-500"> one-time</span>
            </div>
            <p className="text-gray-500 text-sm -mt-4 mb-6">Pay once, use forever. No recurring charges.</p>
            <ul className="space-y-3 text-sm text-gray-600 mb-8">
              {[
                'Unlimited Stripe accounts',
                'Unlimited failed payments',
                'Custom retry intervals',
                'Custom branded email templates',
                'Slack notifications',
                'Weekly digest reports',
                'Advanced analytics',
              ].map(item => (
                <li key={item} className="flex items-center gap-2">
                  <span className="text-indigo-500">✓</span> {item}
                </li>
              ))}
            </ul>
            <Link
              href="/pricing"
              className="block text-center bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
            >
              Upgrade to Pro
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
