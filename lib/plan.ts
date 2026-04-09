import { createAdminClient } from '@/lib/supabase/admin'

export const FREE_LIMITS = {
  maxConnections: 1,
  maxMonthlyFailedPayments: 10,
}

/**
 * Check whether a user has an active Pro license.
 */
export async function isProUser(userId: string): Promise<boolean> {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('licenses')
    .select('id, expires_at')
    .eq('user_id', userId)
    .eq('plan', 'pro')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (!data) return false
  if (!data.expires_at) return true // lifetime / no expiry
  return new Date(data.expires_at) > new Date()
}

/**
 * Count failed payments recorded for this user in the current calendar month.
 */
export async function monthlyFailedCount(userId: string): Promise<number> {
  const supabase = createAdminClient()
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const { count } = await supabase
    .from('failed_payments')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfMonth.toISOString())

  return count ?? 0
}

/**
 * Count how many Stripe connections a user has.
 */
export async function connectionCount(userId: string): Promise<number> {
  const supabase = createAdminClient()
  const { count } = await supabase
    .from('stripe_connections')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)

  return count ?? 0
}
