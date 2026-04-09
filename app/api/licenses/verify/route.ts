import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ isPro: false })
  }

  const adminSupabase = createAdminClient()
  const { data: license } = await adminSupabase
    .from('licenses')
    .select('id, expires_at, plan')
    .eq('user_id', user.id)
    .eq('plan', 'pro')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (!license) {
    return NextResponse.json({ isPro: false })
  }

  const expired = license.expires_at ? new Date(license.expires_at) <= new Date() : false
  return NextResponse.json({ isPro: !expired })
}
