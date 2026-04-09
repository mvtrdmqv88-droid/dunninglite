/**
 * Vercel Cron endpoint — runs every hour.
 * Picks up failed_payments where next_retry_at <= now and status in (pending, retrying).
 * Calls Stripe to pay the invoice, then updates the record.
 */
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { computeNextRetry, getEmailTemplate, DEFAULT_RETRY_DAYS } from '@/lib/retry'
import { sendDunningEmail, sendRecoveryNotification } from '@/lib/emails'

export async function GET(req: NextRequest) {
  // Validate cron secret
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  const now = new Date().toISOString()

  // Fetch payments due for retry
  const { data: payments, error } = await supabase
    .from('failed_payments')
    .select('*, stripe_connections(*)')
    .in('status', ['pending', 'retrying'])
    .lte('next_retry_at', now)
    .limit(50)

  if (error) {
    console.error('[Cron] DB error', error)
    return NextResponse.json({ error: 'DB error' }, { status: 500 })
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)
  const results: { id: string; action: string }[] = []

  for (const payment of payments ?? []) {
    try {
      // Attempt to pay the invoice via Stripe
      let recovered = false
      let stripeInvoice: Stripe.Invoice | null = null
      try {
        stripeInvoice = await stripe.invoices.pay(payment.stripe_invoice_id)
        if (stripeInvoice.status === 'paid') {
          recovered = true
        }
      } catch {
        // Payment still failing — continue with dunning
      }

      const connection = payment.stripe_connections as { stripe_account_name?: string; user_id?: string } | null
      const brandName = connection?.stripe_account_name ?? 'Your Subscription'
      const ownerUserId: string = payment.user_id

      if (recovered) {
        await supabase
          .from('failed_payments')
          .update({ status: 'recovered', recovered_at: new Date().toISOString() })
          .eq('id', payment.id)

        // Notify owner
        const { data: ownerProfile } = await supabase.auth.admin.getUserById(ownerUserId)
        if (ownerProfile?.user?.email) {
          await sendRecoveryNotification(ownerProfile.user.email, payment.customer_email, payment.amount, payment.currency)
        }

        results.push({ id: payment.id, action: 'recovered' })
      } else {
        const newRetryCount = payment.retry_count + 1

        const nextRetryDate = computeNextRetry(payment.created_at, newRetryCount)
        // Only treat as last retry when there is genuinely no next date scheduled
        const isLastRetry = !nextRetryDate

        if (isLastRetry) {
          // Cancel subscription and mark churned
          try {
            const subscriptions = await stripe.subscriptions.list({ customer: payment.stripe_customer_id, limit: 1 })
            if (subscriptions.data.length > 0) {
              await stripe.subscriptions.cancel(subscriptions.data[0].id)
            }
          } catch {
            // Subscription may not exist
          }

          // Send last-chance / cancellation email
          await sendDunningEmail({
            to: payment.customer_email,
            brandName,
            amount: payment.amount,
            currency: payment.currency,
            invoiceId: payment.stripe_invoice_id,
            template: 'last-chance',
            updatePaymentUrl: stripeInvoice?.hosted_invoice_url ?? undefined,
          })

          await supabase
            .from('failed_payments')
            .update({ status: 'churned', retry_count: newRetryCount, next_retry_at: null })
            .eq('id', payment.id)

          results.push({ id: payment.id, action: 'churned' })
        } else {
          // Schedule next retry
          const template = getEmailTemplate(newRetryCount)
          const resendId = await sendDunningEmail({
            to: payment.customer_email,
            brandName,
            amount: payment.amount,
            currency: payment.currency,
            invoiceId: payment.stripe_invoice_id,
            template,
            updatePaymentUrl: stripeInvoice?.hosted_invoice_url ?? undefined,
          })

          await supabase.from('email_logs').insert({
            payment_id: payment.id,
            template,
            resend_id: resendId,
          })

          await supabase
            .from('failed_payments')
            .update({
              status: 'retrying',
              retry_count: newRetryCount,
              next_retry_at: nextRetryDate.toISOString(),
            })
            .eq('id', payment.id)

          results.push({ id: payment.id, action: 'retrying' })
        }
      }
    } catch (err) {
      console.error(`[Cron] Error processing payment ${payment.id}`, err)
      results.push({ id: payment.id, action: 'error' })
    }
  }

  return NextResponse.json({ processed: results.length, results })
}
