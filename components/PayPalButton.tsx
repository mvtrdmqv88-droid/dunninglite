'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

// PayPal Client ID (production)
const PAYPAL_CLIENT_ID = 'AbKIUzxbk0URdoGFNZ4LTcOoB6be21SEa6taKVtCtN3TogbgflMQsHQwwbi4rB6-t_ocWNA1Z2TkoxBs'

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    paypal?: any
  }
}

interface PayPalButtonProps {
  onSuccess?: (licenseKey: string) => void
}

export default function PayPalButton({ onSuccess }: PayPalButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'processing' | 'done' | 'error'>('loading')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    // Load PayPal SDK
    const scriptId = 'paypal-sdk'
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script')
      script.id = scriptId
      script.src = `https://www.paypal.com/sdk/js?client-id=${PAYPAL_CLIENT_ID}&currency=USD`
      script.async = true
      script.onload = () => renderButtons()
      script.onerror = () => {
        setStatus('error')
        setErrorMsg('Failed to load PayPal SDK. Please refresh.')
      }
      document.head.appendChild(script)
    } else if (window.paypal) {
      renderButtons()
    }

    function renderButtons() {
      if (!containerRef.current || !window.paypal) return
      setStatus('ready')

      // Clear previous renders
      containerRef.current.innerHTML = ''

      window.paypal.Buttons({
        style: {
          layout: 'vertical',
          color: 'blue',
          shape: 'rect',
          label: 'pay',
        },

        createOrder: (_data: unknown, actions: { order: { create: (o: unknown) => Promise<string> } }) => {
          return actions.order.create({
            intent: 'CAPTURE',
            purchase_units: [
              {
                amount: { currency_code: 'USD', value: '29.00' },
                description: 'DunningLite Pro — Monthly subscription',
                custom_id: 'dunninglite-pro',
              },
            ],
          })
        },

        onApprove: async (_data: unknown, actions: { order: { capture: () => Promise<{ id: string }> } }) => {
          setStatus('processing')
          try {
            const order = await actions.order.capture()
            const orderId = order.id

            // Call our API to create a license
            const res = await fetch('/api/licenses/create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ paypalOrderId: orderId }),
            })

            if (!res.ok) {
              throw new Error('Failed to create license')
            }

            const { licenseKey } = await res.json()

            // Store license key in localStorage
            localStorage.setItem('dunninglite_license', licenseKey)

            setStatus('done')
            onSuccess?.(licenseKey)

            // Redirect to dashboard
            setTimeout(() => router.push('/dashboard'), 1500)
          } catch (err) {
            console.error('[PayPal] onApprove error', err)
            setStatus('error')
            setErrorMsg('Payment captured but license creation failed. Please contact support.')
          }
        },

        onError: (err: unknown) => {
          console.error('[PayPal] Button error', err)
          setStatus('error')
          setErrorMsg('PayPal encountered an error. Please try again.')
        },
      }).render(containerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (status === 'done') {
    return (
      <div className="text-center py-6">
        <div className="text-4xl mb-3">🎉</div>
        <p className="font-semibold text-green-700">Payment successful!</p>
        <p className="text-gray-500 text-sm mt-1">Activating your Pro plan…</p>
      </div>
    )
  }

  if (status === 'processing') {
    return (
      <div className="text-center py-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-3" />
        <p className="text-gray-600 text-sm">Processing your payment…</p>
      </div>
    )
  }

  return (
    <div>
      {status === 'loading' && (
        <div className="text-center py-4 text-gray-500 text-sm">Loading payment options…</div>
      )}
      {errorMsg && (
        <div className="mb-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
          {errorMsg}
        </div>
      )}
      <div ref={containerRef} className="min-h-[50px]" />
    </div>
  )
}
