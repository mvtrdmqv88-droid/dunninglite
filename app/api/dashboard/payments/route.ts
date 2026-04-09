import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status') // optional filter
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const pageSize = 20

  const adminSupabase = createAdminClient()
  let query = adminSupabase
    .from('failed_payments')
    .select('*, email_logs(template, sent_at)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1)

  if (status) {
    query = query.eq('status', status)
  }

  const { data: payments, error } = await query

  if (error) return NextResponse.json({ error: 'DB error' }, { status: 500 })
  return NextResponse.json({ payments, page })
}
