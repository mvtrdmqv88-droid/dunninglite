/**
 * Called from the frontend after PayPal onApprove.
 * Creates a license record in Supabase and returns the license key.
 */
import { NextRequest, NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  // Authenticate the user
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const body = await req.json()
  const { paypalOrderId } = body

  if (!paypalOrderId) {
    return NextResponse.json({ error: 'Missing paypalOrderId' }, { status: 400 })
  }

  const adminSupabase = createAdminClient()

  // Check for duplicate order
  const { data: existing } = await adminSupabase
    .from('licenses')
    .select('license_key')
    .eq('paypal_order_id', paypalOrderId)
    .single()

  if (existing) {
    return NextResponse.json({ licenseKey: existing.license_key })
  }

  // Verify PayPal order is actually COMPLETED before creating license
  const paypalRes = await fetch(
    `https://api-m.paypal.com/v2/checkout/orders/${paypalOrderId}`,
    {
      headers: {
        Authorization: `Basic ${Buffer.from(
          `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`
        ).toString('base64')}`,
      },
    }
  )
  const paypalOrder = await paypalRes.json()
  if (paypalOrder.status !== 'COMPLETED') {
    return NextResponse.json({ error: 'Payment not completed' }, { status: 402 })
  }

  const licenseKey = uuidv4()

  const { error: insertError } = await adminSupabase.from('licenses').insert({
    user_id: user.id,
    license_key: licenseKey,
    plan: 'pro',
    paypal_order_id: paypalOrderId,
    // No expiry — lifetime license per purchase
    expires_at: null,
  })

  if (insertError) {
    console.error('[License] Insert error', insertError)
    return NextResponse.json({ error: 'Failed to create license' }, { status: 500 })
  }

  return NextResponse.json({ licenseKey })
}
