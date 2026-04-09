import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const adminSupabase = createAdminClient()

  // Get this month's stats
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const [{ data: payments }, { data: allTimePayments }] = await Promise.all([
    adminSupabase
      .from('failed_payments')
      .select('status, amount, currency')
      .eq('user_id', user.id)
      .gte('created_at', startOfMonth.toISOString()),
    adminSupabase
      .from('failed_payments')
      .select('status, amount')
      .eq('user_id', user.id)
      .eq('status', 'recovered'),
  ])

  const allPayments = payments ?? []
  const totalFailed = allPayments.length
  const totalRecovered = allPayments.filter(p => p.status === 'recovered').length
  const totalChurned = allPayments.filter(p => p.status === 'churned').length
  const recoveredAmount = allPayments
    .filter(p => p.status === 'recovered')
    .reduce((sum, p) => sum + (p.amount ?? 0), 0)
  const pendingAmount = allPayments
    .filter(p => ['pending', 'retrying'].includes(p.status))
    .reduce((sum, p) => sum + (p.amount ?? 0), 0)
  const recoveryRate = totalFailed > 0 ? (totalRecovered / totalFailed) * 100 : 0
  const allTimeRecovered = (allTimePayments ?? []).reduce((sum, p) => sum + (p.amount ?? 0), 0)

  return NextResponse.json({
    totalFailed,
    totalRecovered,
    totalChurned,
    recoveryRate: Math.round(recoveryRate),
    recoveredAmount,
    pendingAmount,
    allTimeRecovered,
  })
}
