export type PaymentStatus = 'pending' | 'retrying' | 'recovered' | 'churned'

export interface StripeConnection {
  id: string
  user_id: string
  stripe_webhook_secret: string
  stripe_account_name: string | null
  created_at: string
}

export interface FailedPayment {
  id: string
  user_id: string
  connection_id: string | null
  stripe_invoice_id: string
  stripe_customer_id: string
  customer_email: string
  amount: number
  currency: string
  status: PaymentStatus
  retry_count: number
  next_retry_at: string | null
  recovered_at: string | null
  created_at: string
}

export interface EmailLog {
  id: string
  payment_id: string
  template: string
  sent_at: string
  resend_id: string | null
}

export interface License {
  id: string
  user_id: string
  license_key: string
  plan: string
  expires_at: string | null
  paypal_order_id: string | null
  created_at: string
}

export interface DashboardStats {
  totalFailed: number
  totalRecovered: number
  totalChurned: number
  recoveryRate: number
  recoveredAmount: number
  pendingAmount: number
  allTimeRecovered: number
}
