'use client'

import { useEffect, useState } from 'react'
import type { FailedPayment } from '@/lib/types'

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
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<(FailedPayment & { email_logs?: { template: string; sent_at: string }[] })[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page) })
    if (statusFilter) params.set('status', statusFilter)

    fetch(`/api/dashboard/payments?${params}`)
      .then(r => r.json())
      .then(data => setPayments(data.payments ?? []))
      .finally(() => setLoading(false))
  }, [page, statusFilter])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">All Payments</h1>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          className="text-sm border border-gray-300 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="retrying">Retrying</option>
          <option value="recovered">Recovered</option>
          <option value="churned">Churned</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
        </div>
      ) : payments.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <div className="text-4xl mb-3">📭</div>
          <p>No payments found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map(payment => (
            <div key={payment.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <button
                className="w-full text-left px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                onClick={() => setExpandedId(expandedId === payment.id ? null : payment.id)}
              >
                <div className="flex items-center gap-4">
                  <span className="font-medium text-gray-900">{payment.customer_email}</span>
                  <span className="text-gray-600">{formatCurrency(payment.amount, payment.currency)}</span>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[payment.status]}`}>
                    {payment.status}
                  </span>
                </div>
                <span className="text-gray-400 text-sm">{formatDate(payment.created_at)}</span>
              </button>

              {expandedId === payment.id && (
                <div className="px-6 pb-5 border-t border-gray-100 pt-4 space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 mb-0.5">Invoice ID</p>
                      <p className="font-mono text-gray-800 text-xs truncate">{payment.stripe_invoice_id}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 mb-0.5">Retry Count</p>
                      <p className="font-semibold">{payment.retry_count} / 3</p>
                    </div>
                    <div>
                      <p className="text-gray-500 mb-0.5">Next Retry</p>
                      <p className="font-semibold">
                        {payment.next_retry_at ? formatDate(payment.next_retry_at) : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 mb-0.5">Recovered At</p>
                      <p className="font-semibold">
                        {payment.recovered_at ? formatDate(payment.recovered_at) : '—'}
                      </p>
                    </div>
                  </div>

                  {payment.email_logs && payment.email_logs.length > 0 && (
                    <div>
                      <p className="text-gray-500 text-sm mb-2 font-medium">Email History</p>
                      <div className="space-y-1">
                        {payment.email_logs.map((log, i) => (
                          <div key={i} className="flex items-center gap-3 text-sm text-gray-600">
                            <span className="text-gray-400">📧</span>
                            <span className="capitalize font-medium">{log.template}</span>
                            <span className="text-gray-400">—</span>
                            <span>{formatDate(log.sent_at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-gray-600">
        <button
          disabled={page === 1}
          onClick={() => setPage(p => p - 1)}
          className="disabled:opacity-40 hover:text-indigo-600 font-medium"
        >
          ← Previous
        </button>
        <span>Page {page}</span>
        <button
          disabled={payments.length < 20}
          onClick={() => setPage(p => p + 1)}
          className="disabled:opacity-40 hover:text-indigo-600 font-medium"
        >
          Next →
        </button>
      </div>
    </div>
  )
}
