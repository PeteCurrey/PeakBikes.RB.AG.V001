import { requireAdminSession } from '@/lib/admin/auth'
import { createSupabaseServiceClient } from '@/lib/supabase/server'
import { loadNotices, NoticeList } from '@/components/admin/NoticeList'

export const dynamic = 'force-dynamic'

export default async function AdminNotificationsPage() {
  await requireAdminSession('dashboard:read')
  const db = createSupabaseServiceClient()
  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="text-xl text-ink tracking-tight">Notifications</h1>
        <p className="text-xs text-muted mt-0.5">The last 100, newest first.</p>
      </div>
      <div className="rounded-lg bg-surface border border-line overflow-hidden">
        <NoticeList notices={db && (await loadNotices(db, 100))} />
      </div>
    </div>
  )
}
