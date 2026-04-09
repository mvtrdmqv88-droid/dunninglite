import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { isProUser, monthlyFailedCount, FREE_LIMITS } from '@/lib/plan'
import { computeNextRetry, getEmailTemplate } from '@/lib/retry'
import { sendDunningEmail } from '@/lib/emails'

export async function POST(req: NextRequest) {
  const rawBody = await req.text()
  const sig = req.headers.get('stripe-signature')

  // Determine which connection this webhook belongs to by looking up the secret
  // Clients must include X-Webhook-Secret header with the connection's secret
  const webhookSecret = req.headers.get('x-webhook-secret') ?? process.env.STRIPE_WEBHOOK_SECRET ?? ''

  let event: Stripe.Event
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
    event = stripe.webhooks.constructEvent(rawBody, sig!, webhookSecret)
  } catch (err) {
    console.error('[Stripe Webhook] Invalid signature', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = createAdminClient()

  // Identify the connection by webhook secret
  const { data: connection } = await supabase
    .from('stripe_connections')
    .select('*')
    .eq('stripe_webhook_secret', webhookSecret)
    .single()

  if (!connection) {
    return NextResponse.json({ error: 'Unknown webhook secret' }, { status: 404 })
  }

  const userId: string = connection.user_id

  if (event.type === 'invoice.payment_failed') {
    const invoice = event.data.object as Stripe.Invoice

    // Check if already recorded
    const { data: existing } = await supabase
      .from('failed_payments')
      .select('id')
      .eq('stripe_invoice_id', invoice.id)
      .single()

    if (existing) {
      return NextResponse.json({ received: true })
    }

    // Free plan limit check
    const isPro = await isProUser(userId)
    if (!isPro) {
      const monthlyCount = await monthlyFailedCount(userId)
      if (monthlyCount >= FREE_LIMITS.maxMonthlyFailedPayments) {
        console.warn(`[Dunning] Free limit reached for user ${userId}`)
        return NextResponse.json({ received: true, skipped: 'free_limit_reached' })
      }
    }

    // Resolve customer email
    const customerEmail =
      typeof invoice.customer_email === 'string'
        ? invoice.customer_email
        : (invoice as unknown as { customer_details?: { email?: string } }).customer_details?.email ?? 'unknown@example.com'

    const amountDue = (invoice.amount_due ?? 0) / 100
    const currency = invoice.currency ?? 'usd'

    const nextRetry = computeNextRetry(new Date().toISOString(), 0)

    const { data: payment, error: insertError } = await supabase
      .from('failed_payments')
      .insert({
        user_id: userId,
        connection_id: connection.id,
        stripe_invoice_id: invoice.id,
        stripe_customer_id: typeof invoice.customer === 'string' ? invoice.customer : '',
        customer_email: customerEmail,
        amount: amountDue,
        currency,
        status: 'pending',
        retry_count: 0,
        next_retry_at: nextRetry?.toISOString() ?? null,
      })
      .select()
      .single()

    if (insertError) {
      console.error('[Dunning] Failed to insert payment record', insertError)
      return NextResponse.json({ error: 'DB error' }, { status: 500 })
    }

    // Send initial reminder email
    const brandName = connection.stripe_account_name ?? 'Your Subscription'
    const resendId = await sendDunningEmail({
      to: customerEmail,
      brandName,
      amount: amountDue,
      currency,
      invoiceId: invoice.id,
      template: 'reminder',
    })

    // Log the email
    if (resendId && payment) {
      await supabase.from('email_logs').insert({
        payment_id: payment.id,
        template: 'reminder',
        resend_id: resendId,
      })
    }

    return NextResponse.json({ received: true, paymentId: payment?.id })
  }

  if (event.type === 'customer.subscription.updated') {
    const sub = event.data.object as Stripe.Subscription
    // If subscription becomes active again, mark related failed payments as recovered
    if (sub.status === 'active') {
      const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id
      const now = new Date().toISOString()

      await supabase
        .from('failed_payments')
        .update({ status: 'recovered', recovered_at: now })
        .eq('stripe_customer_id', customerId)
        .in('status', ['pending', 'retrying'])

      return NextResponse.json({ received: true, action: 'marked_recovered' })
    }
  }

  return NextResponse.json({ received: true })
}
