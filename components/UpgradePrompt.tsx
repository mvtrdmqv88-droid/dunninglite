'use client'

import Link from 'next/link'

interface UpgradePromptProps {
  reason: 'connections' | 'payments' | 'templates' | 'retry' | 'slack'
  lostRevenue?: number
}

const REASONS: Record<UpgradePromptProps['reason'], { title: string; description: string }> = {
  connections: {
    title: 'You\'ve reached the free plan limit',
    description: 'Free plan allows 1 Stripe account. Upgrade to Pro to connect unlimited Stripe accounts.',
  },
  payments: {
    title: 'Monthly payment limit reached',
    description: 'Free plan processes up to 10 failed payments per month. Upgrade to Pro for unlimited processing.',
  },
  templates: {
    title: 'Custom email templates are a Pro feature',
    description: 'Free plan uses fixed email templates. Upgrade to Pro to fully customise branding and copy.',
  },
  retry: {
    title: 'Custom retry intervals are a Pro feature',
    description: 'Free plan uses a fixed 1/3/7 day schedule. Upgrade to Pro to set your own retry intervals.',
  },
  slack: {
    title: 'Slack notifications are a Pro feature',
    description: 'Get instant Slack alerts on payment events. Available on Pro.',
  },
}

export default function UpgradePrompt({ reason, lostRevenue }: UpgradePromptProps) {
  const { title, description } = REASONS[reason]

  return (
    <div className="border-2 border-amber-300 bg-amber-50 rounded-xl p-6">
      <div className="flex items-start gap-4">
        <div className="text-2xl">🔒</div>
        <div className="flex-1">
          <h3 className="font-semibold text-amber-900 mb-1">{title}</h3>
          <p className="text-amber-800 text-sm mb-1">{description}</p>
          {lostRevenue !== undefined && lostRevenue > 0 && (
            <p className="text-amber-700 text-sm font-medium mb-4">
              You currently have <strong>${lostRevenue.toFixed(2)}</strong> in unmonitored failed payments.
              Upgrade for $29 once — no monthly fees.
            </p>
          )}

          <div className="bg-white rounded-lg p-4 mb-4 text-sm space-y-2">
            <p className="font-medium text-gray-800">Pro plan — $29 one-time includes:</p>
            <ul className="space-y-1 text-gray-600">
              {[
                'Unlimited Stripe accounts',
                'Unlimited failed payment processing',
                'Custom branded email templates',
                'Custom retry intervals',
                'Slack notifications',
                'Weekly digest reports',
                'Advanced analytics',
                'CSV export',
              ].map(item => (
                <li key={item} className="flex items-center gap-2">
                  <span className="text-amber-500">✓</span> {item}
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Upgrade to Pro — $29 one-time →
          </Link>
        </div>
      </div>
    </div>
  )
}
