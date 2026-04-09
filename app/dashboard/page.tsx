'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { DashboardStats, FailedPayment } from '@/lib/types'

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
      className="ml-2 text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-700 px-2 py-0.5 rounded transition-colors"
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  )
}

function OnboardingGuide({ webhookUrl }: { webhookUrl: string }) {
  return (
    <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-indigo-900 mb-1">Get started in 3 steps</h2>
      <p className="text-indigo-700 text-sm mb-4">You&apos;re 5 minutes away from recovering failed payments automatically.</p>
      <ol className="space-y-3 text-sm text-indigo-800">
        <li className="flex gap-3">
          <span className="flex-shrink-0 w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs font-bold">1</span>
          <span>
            <strong>Add your Stripe webhook secret</strong> in{' '}
            <Link href="/settings" className="underline hover:no-underline">Settings</Link>
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex-shrink-0 w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs font-bold">2</span>
          <span>
            <strong>Point Stripe to this URL:</strong>{' '}
            <code className="bg-white border border-indigo-200 px-1.5 py-0.5 rounded text-xs select-all">{webhookUrl || 'loading…'}</code>
            {webhookUrl && <CopyButton text={webhookUrl} />}
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex-shrink-0 w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs font-bold">3</span>
          <span>
            <strong>Enable the event:</strong>{' '}
            <code className="bg-white border border-indigo-200 px-1 py-0.5 rounded text-xs">invoice.payment_failed</code>
          </span>
        </li>
      </ol>
    </div>
  )
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  retrying: 'bg-blue-100 text-blue-800',
  recovered: 'bg-green-100 text-green-800',
  churned: 'bg-red-100 text-red-800',
}

function formatCurrency(amount: number, currency = 'usd') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(amount)
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [payments, setPayments] = useState<FailedPayment[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [isPro, setIsPro] = useState(false)
  const [hasConnections, setHasConnections] = useState<boolean | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/dashboard/stats').then(r => r.json()),
      fetch(`/api/dashboard/payments${statusFilter ? `?status=${statusFilter}` : ''}`).then(r => r.json()),
      fetch('/api/settings/webhook-url').then(r => r.json()),
      fetch('/api/licenses/verify').then(r => r.json()),
      fetch('/api/connections').then(r => r.json()),
    ])
      .then(([statsData, paymentsData, webhookData, licData, connData]) => {
        setStats(statsData)
        setPayments(paymentsData.payments ?? [])
        if (webhookData.url) setWebhookUrl(webhookData.url)
        setIsPro(licData.isPro ?? false)
        setHasConnections((connData.connections ?? []).length > 0)
      })
      .finally(() => setLoading(false))
  }, [statusFilter])

  function handleExport() {
    if (!isPro) {
      window.location.href = '/pricing'
      return
    }
    window.location.href = '/api/dashboard/export'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">This month&apos;s recovery overview</p>
        </div>
        <Link
          href="/settings"
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Add Stripe Account
        </Link>
      </div>

      {/* Onboarding guide for new users */}
      {hasConnections === false && <OnboardingGuide webhookUrl={webhookUrl} />}

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Failed Payments" value={stats?.totalFailed ?? 0} sub="this month" />
        <StatCard label="Recovered" value={stats?.totalRecovered ?? 0} sub="this month" />
        <StatCard
          label="Recovery Rate"
          value={`${stats?.recoveryRate ?? 0}%`}
          sub="of failed payments"
        />
        <StatCard
          label="Recovered Revenue"
          value={formatCurrency(stats?.recoveredAmount ?? 0)}
          sub="this month"
        />
      </div>

      {/* All-time stat */}
      {(stats?.allTimeRecovered ?? 0) > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-green-700 font-medium">Total Recovered (All Time)</p>
            <p className="text-2xl font-bold text-green-900">{formatCurrency(stats?.allTimeRecovered ?? 0)}</p>
          </div>
          <div className="text-4xl">🎉</div>
        </div>
      )}

      {/* Payments table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Failed Payments</h2>
          <div className="flex items-center gap-3">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="retrying">Retrying</option>
              <option value="recovered">Recovered</option>
              <option value="churned">Churned</option>
            </select>
            <button
              onClick={handleExport}
              className="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
              title={isPro ? 'Export CSV' : 'Pro feature — export CSV'}
            >
              {isPro ? '⬇ Export CSV' : '🔒 Export CSV'}
            </button>
          </div>
        </div>

        {payments.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            <div className="text-4xl mb-3">📭</div>
            <p className="font-medium">No payments yet</p>
            <p className="text-sm mt-1">
              Connect a Stripe account to start monitoring failed payments.
            </p>
            <Link href="/settings" className="mt-4 inline-block text-indigo-600 text-sm hover:underline">
              Add Stripe Account →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Customer</th>
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Amount</th>
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Status</th>
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Retries</th>
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Next Retry</th>
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map(payment => (
                  <tr key={payment.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900">{payment.customer_email}</td>
                    <td className="px-6 py-4 text-gray-700">
                      {formatCurrency(payment.amount, payment.currency)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          STATUS_COLORS[payment.status] ?? 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{payment.retry_count} / 3</td>
                    <td className="px-6 py-4 text-gray-600">
                      {payment.next_retry_at ? formatDate(payment.next_retry_at) : '—'}
                    </td>
                    <td className="px-6 py-4 text-gray-500">{formatDate(payment.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
