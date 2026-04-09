import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

interface DunningEmailParams {
  to: string
  brandName: string
  amount: number
  currency: string
  invoiceId: string
  template: 'reminder' | 're-reminder' | 'last-chance'
  updatePaymentUrl?: string
}

function formatAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount)
}

function buildEmailContent(params: DunningEmailParams): {
  subject: string
  html: string
} {
  const amountStr = formatAmount(params.amount, params.currency)
  const updateUrl = params.updatePaymentUrl ?? '#'

  switch (params.template) {
    case 'reminder':
      return {
        subject: `Action needed: Payment failed for ${params.brandName}`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 24px">
            <h2 style="color:#1a1a1a">Your payment didn't go through</h2>
            <p>Hi there,</p>
            <p>We tried to charge <strong>${amountStr}</strong> for your ${params.brandName} subscription, but the payment didn't succeed.</p>
            <p>No worries — this happens! Please update your payment method to keep your access uninterrupted.</p>
            <a href="${updateUrl}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#6366f1;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">Update Payment Method</a>
            <p style="color:#666;font-size:14px">Invoice ID: ${params.invoiceId}</p>
            <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
            <p style="color:#999;font-size:12px">Sent by ${params.brandName} via DunningLite</p>
          </div>
        `,
      }

    case 're-reminder':
      return {
        subject: `Reminder: Your ${params.brandName} payment is still pending`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 24px">
            <h2 style="color:#1a1a1a">Friendly reminder about your payment</h2>
            <p>Hi there,</p>
            <p>We still haven't been able to process your payment of <strong>${amountStr}</strong> for ${params.brandName}.</p>
            <p>Please update your payment details as soon as possible to avoid any service interruption.</p>
            <a href="${updateUrl}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#6366f1;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">Fix My Payment</a>
            <p style="color:#666;font-size:14px">Invoice ID: ${params.invoiceId}</p>
            <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
            <p style="color:#999;font-size:12px">Sent by ${params.brandName} via DunningLite</p>
          </div>
        `,
      }

    case 'last-chance':
      return {
        subject: `Last chance: Update payment to keep your ${params.brandName} subscription`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 24px">
            <h2 style="color:#dc2626">Final notice: Your subscription will be cancelled</h2>
            <p>Hi there,</p>
            <p>This is our final attempt to collect payment of <strong>${amountStr}</strong> for your ${params.brandName} subscription.</p>
            <p><strong>If we don't hear from you, your subscription will be cancelled.</strong></p>
            <a href="${updateUrl}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#dc2626;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">Save My Subscription</a>
            <p style="color:#666;font-size:14px">Invoice ID: ${params.invoiceId}</p>
            <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
            <p style="color:#999;font-size:12px">Sent by ${params.brandName} via DunningLite</p>
          </div>
        `,
      }
  }
}

export async function sendDunningEmail(params: DunningEmailParams): Promise<string | null> {
  const { subject, html } = buildEmailContent(params)

  try {
    const { data, error } = await resend.emails.send({
      from: `${params.brandName} <noreply@dunninglite.com>`,
      to: params.to,
      subject,
      html,
    })

    if (error) {
      console.error('[Resend] Error sending email:', error)
      return null
    }

    return data?.id ?? null
  } catch (err) {
    console.error('[Resend] Unexpected error:', err)
    return null
  }
}

export async function sendRecoveryNotification(ownerEmail: string, customerEmail: string, amount: number, currency: string): Promise<void> {
  const amountStr = formatAmount(amount, currency)
  try {
    await resend.emails.send({
      from: 'DunningLite <noreply@dunninglite.com>',
      to: ownerEmail,
      subject: `Payment recovered: ${amountStr} from ${customerEmail}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:32px 24px">
          <h2 style="color:#16a34a">Payment successfully recovered!</h2>
          <p>Great news — DunningLite successfully recovered a failed payment.</p>
          <ul>
            <li><strong>Customer:</strong> ${customerEmail}</li>
            <li><strong>Amount:</strong> ${amountStr}</li>
          </ul>
          <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
          <p style="color:#999;font-size:12px">DunningLite — Automated dunning for subscription businesses</p>
        </div>
      `,
    })
  } catch (err) {
    console.error('[Resend] Failed to send recovery notification:', err)
  }
}
