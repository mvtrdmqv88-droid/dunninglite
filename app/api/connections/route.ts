import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isProUser, connectionCount, FREE_LIMITS } from '@/lib/plan'

export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const adminSupabase = createAdminClient()
  const { data: connections, error } = await adminSupabase
    .from('stripe_connections')
    .select('id, stripe_account_name, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: 'DB error' }, { status: 500 })
  return NextResponse.json({ connections })
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const isPro = await isProUser(user.id)
  const currentCount = await connectionCount(user.id)

  // Free plan: max 1 connection
  if (!isPro && currentCount >= FREE_LIMITS.maxConnections) {
    return NextResponse.json(
      {
        error: 'free_limit_reached',
        message: `Free plan allows only ${FREE_LIMITS.maxConnections} Stripe connection. Upgrade to Pro for unlimited accounts.`,
        upgradeRequired: true,
      },
      { status: 403 }
    )
  }

  const body = await req.json()
  const { stripe_webhook_secret, stripe_account_name } = body

  if (!stripe_webhook_secret) {
    return NextResponse.json({ error: 'Missing stripe_webhook_secret' }, { status: 400 })
  }

  const adminSupabase = createAdminClient()
  const { data: connection, error: insertError } = await adminSupabase
    .from('stripe_connections')
    .insert({
      user_id: user.id,
      stripe_webhook_secret,
      stripe_account_name: stripe_account_name ?? null,
    })
    .select()
    .single()

  if (insertError) return NextResponse.json({ error: 'DB error' }, { status: 500 })
  return NextResponse.json({ connection }, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const adminSupabase = createAdminClient()
  const { error: deleteError } = await adminSupabase
    .from('stripe_connections')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (deleteError) return NextResponse.json({ error: 'DB error' }, { status: 500 })
  return NextResponse.json({ deleted: true })
}
