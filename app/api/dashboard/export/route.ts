import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isProUser } from '@/lib/plan'

export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const pro = await isProUser(user.id)
  if (!pro) {
    return NextResponse.json({ error: 'Pro plan required', upgradeRequired: true }, { status: 403 })
  }

  const adminSupabase = createAdminClient()
  const { data: payments, error } = await adminSupabase
    .from('failed_payments')
    .select('created_at, customer_email, amount, currency, status, retry_count')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: 'DB error' }, { status: 500 })

  const rows = payments ?? []
  const header = 'date,customer_email,amount,currency,status,retry_count'
  const csvRows = rows.map(r =>
    [
      new Date(r.created_at).toISOString().split('T')[0],
      `"${r.customer_email}"`,
      r.amount,
      r.currency,
      r.status,
      r.retry_count,
    ].join(',')
  )
  const csv = [header, ...csvRows].join('\n')

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="dunninglite-payments-${new Date().toISOString().split('T')[0]}.csv"`,
    },
  })
}
