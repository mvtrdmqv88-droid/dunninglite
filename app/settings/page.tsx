'use client'

import { useEffect, useState } from 'react'
import DashboardNav from '@/components/DashboardNav'
import UpgradePrompt from '@/components/UpgradePrompt'

interface Connection {
  id: string
  stripe_account_name: string | null
  created_at: string
}

export default function SettingsPage() {
  const [connections, setConnections] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [webhookSecret, setWebhookSecret] = useState('')
  const [accountName, setAccountName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [upgradeRequired, setUpgradeRequired] = useState(false)
  const [isPro, setIsPro] = useState(false)
  const [pendingAmount, setPendingAmount] = useState<number>(0)
  const [webhookUrl, setWebhookUrl] = useState('https://your-domain.com/api/webhooks/stripe')

  function loadConnections() {
    setLoading(true)
    Promise.all([
      fetch('/api/connections').then(r => r.json()),
      fetch('/api/licenses/verify').then(r => r.json()),
      fetch('/api/dashboard/stats').then(r => r.json()),
      fetch('/api/settings/webhook-url').then(r => r.json()),
    ])
      .then(([connData, licData, statsData, webhookData]) => {
        setConnections(connData.connections ?? [])
        setIsPro(licData.isPro ?? false)
        setPendingAmount(statsData.pendingAmount ?? 0)
        if (webhookData.url) setWebhookUrl(webhookData.url)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadConnections() }, [])

  async function handleAddConnection(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setUpgradeRequired(false)

    const res = await fetch('/api/connections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stripe_webhook_secret: webhookSecret,
        stripe_account_name: accountName || null,
      }),
    })

    if (res.status === 403) {
      const data = await res.json()
      setError(data.message)
      setUpgradeRequired(true)
      setSaving(false)
      return
    }

    if (!res.ok) {
      setError('Failed to add connection. Please try again.')
      setSaving(false)
      return
    }

    setWebhookSecret('')
    setAccountName('')
    setShowForm(false)
    setSaving(false)
    loadConnections()
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this Stripe connection?')) return
    await fetch(`/api/connections?id=${id}`, { method: 'DELETE' })
    loadConnections()
  }

  return (
    <>
      <DashboardNav />
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-500 text-sm mt-1">Manage your Stripe connections and preferences</p>
        </div>

        {/* Plan badge */}
        <div className={`rounded-xl p-4 flex items-center justify-between ${isPro ? 'bg-indigo-50 border border-indigo-200' : 'bg-gray-50 border border-gray-200'}`}>
          <div>
            <p className="font-semibold text-gray-900">
              {isPro ? 'Pro Plan' : 'Free Plan'}
            </p>
            <p className="text-sm text-gray-500">
              {isPro
                ? 'Unlimited Stripe accounts and failed payments.'
                : `${connections.length}/1 Stripe accounts · 10 failed payments/month`}
            </p>
          </div>
          {!isPro && (
            <a
              href="/pricing"
              className="text-indigo-600 text-sm font-medium hover:underline"
            >
              Upgrade to Pro →
            </a>
          )}
        </div>

        {/* Stripe Connections */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Stripe Connections</h2>
            <button
              onClick={() => { setShowForm(!showForm); setError(null); setUpgradeRequired(false) }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              + Add Connection
            </button>
          </div>

          {/* Upgrade prompt */}
          {upgradeRequired && (
            <div className="mb-4">
              <UpgradePrompt reason="connections" lostRevenue={pendingAmount} />
            </div>
          )}

          {/* Add connection form */}
          {showForm && !upgradeRequired && (
            <form onSubmit={handleAddConnection} className="bg-white rounded-xl border border-gray-200 p-6 mb-4 space-y-4">
              <h3 className="font-medium text-gray-900">New Stripe Connection</h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Account Name <span className="text-gray-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={e => setAccountName(e.target.value)}
                  placeholder="e.g. My SaaS App"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stripe Webhook Signing Secret <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={webhookSecret}
                  onChange={e => setWebhookSecret(e.target.value)}
                  placeholder="whsec_..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Find this in Stripe Dashboard → Developers → Webhooks. Set the webhook URL to{' '}
                  <code className="bg-gray-100 px-1 rounded">https://your-domain.com/api/webhooks/stripe</code>
                </p>
              </div>

              {error && !upgradeRequired && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  {saving ? 'Saving…' : 'Save Connection'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-gray-600 hover:text-gray-900 text-sm font-medium px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Connection list */}
          {loading ? (
            <div className="py-8 flex items-center justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600" />
            </div>
          ) : connections.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-300 py-10 text-center text-gray-500">
              <p className="font-medium mb-1">No Stripe connections yet</p>
              <p className="text-sm">Add your first connection to start monitoring payments.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {connections.map(conn => (
                <div
                  key={conn.id}
                  className="bg-white rounded-xl border border-gray-200 px-5 py-4 flex items-center justify-between"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {conn.stripe_account_name ?? 'Unnamed account'}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Added {new Date(conn.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(conn.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Webhook instructions */}
        <section className="bg-gray-50 rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Webhook Setup Guide</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
            <li>Go to <strong>Stripe Dashboard → Developers → Webhooks</strong></li>
            <li>Click <strong>Add endpoint</strong></li>
            <li>Set URL to <code className="bg-white border border-gray-200 px-1.5 py-0.5 rounded text-xs select-all">{webhookUrl}</code></li>
            <li>Add events: <code className="bg-white border border-gray-200 px-1 py-0.5 rounded text-xs">invoice.payment_failed</code>, <code className="bg-white border border-gray-200 px-1 py-0.5 rounded text-xs">customer.subscription.updated</code></li>
            <li>Copy the <strong>Signing secret</strong> and paste it above</li>
          </ol>
        </section>
      </div>
    </>
  )
}
