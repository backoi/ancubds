import { NextResponse } from 'next/server'
import { getSessionUser, hasRole } from '@/lib/auth/session'
import { syncFeeds } from '@/lib/data/news-feed'

export async function POST() {
  const user = await getSessionUser()
  if (!hasRole(user, 'OPS_ADMIN')) {
    return NextResponse.json({ error: 'Không có quyền' }, { status: 403 })
  }
  return NextResponse.json({ reports: await syncFeeds() })
}
