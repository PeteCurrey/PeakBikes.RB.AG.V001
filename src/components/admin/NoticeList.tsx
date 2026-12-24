import Link from 'next/link'
import type { SupabaseClient } from '@supabase/supabase-js'

export interface Notice {
  id: string
  severity: string
  title: string
  body: string | null
  action_url: string | null
  created_at: string
}

/** Notices for all staff, newest first. Null when they could not be read. */
export async function loadNotices(db: SupabaseClient, count: number): Promise<Notice[] | null> {
  const { data } = await db
    .from('admin_notifications')
    .select('id, severity, title, body, action_url, created_at')
    .is('recipient_id', null)
    .order('created_at', { ascending: false })
    .limit(count)
  return data
}

export function NoticeList({ notices }: { notices: Notice[] | null }) {
  if (!notices) return <p className="px-4 py-3 text-sm text-body">Notices are unavailable at the moment.</p>
  if (notices.length === 0) {
    return <p className="px-4 py-3 text-sm text-body">Nothing yet. New orders, bookings and problems appear here.</p>
  }
  return (
    <ul className="divide-y divide-line">
        {notices.map((notice) => (
          <li key={notice.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className={`text-sm ${notice.severity === 'info' ? 'text-ink' : 'text-amber-800'}`}>{notice.title}</p>
              {notice.body && <p className="text-xs text-muted mt-0.5">{notice.body}</p>}
            </div>
            <div className="shrink-0 flex items-center gap-3 text-xs">
              <time dateTime={notice.created_at} className="text-muted">
                {new Date(notice.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London' })}
              </time>
              {notice.action_url && <Link href={notice.action_url} className="text-brand hover:underline">Open</Link>}
            </div>
          </li>
        ))}
      </ul>
  )
}
