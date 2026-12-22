import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Bell, CheckCheck, CalendarDays, Video, ClipboardList, Check } from 'lucide-react'
import {
  fetchMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../services/notificationService'
import { refreshWhenVisible, NOTIFICATION_REFRESH_MS } from '../utils/requestControl'
import { campusToday, campusNow, dayKey, localTime } from '../utils/campusTime'
import { Empty, PageHeader, Segments, Skeleton, Failure } from '../components/Workspace'

export default function NotificationsPage({ user, unreadCount }) {
  const [query, search] = useState('')
  const [items, setItems] = useState(null)
  const [total, setTotal] = useState(null)
  const [params, setParams] = useSearchParams()
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [retry, refresh] = useState(0)
  const unread = params.get('tab') === 'unread'
  useEffect(() => {
    const poll = refreshWhenVisible(fetchMyNotifications, {
      interval: NOTIFICATION_REFRESH_MS,
      onData: (data) => {
        setItems(data.notifications)
        setTotal(data.unreadCount)
        setError('')
      },
      onError: (err) => setError(err.response?.data?.message || 'Unable to load notifications.'),
    })
    return poll.stop
  }, [retry, unreadCount])
  async function read(item) {
    if (item?.isRead || saving) return
    setSaving(true)
    try {
      if (item) await markNotificationRead(item._id)
      else await markAllNotificationsRead()
      setTotal((n) => (item ? Math.max(0, n - 1) : 0))
      setItems((list) => list.map((n) => (!item || item._id === n._id ? { ...n, isRead: true } : n)))
      setError('')
      window.dispatchEvent(new Event('notifications-changed'))
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update notifications.')
    } finally {
      setSaving(false)
    }
  }
  const count = total ?? unreadCount
  const visible = (items || []).filter(
    (n) => (!unread || !n.isRead) && n.message.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const yesterday = new Date(campusNow().getTime() - 86400000).toISOString().slice(0, 10)
  const group = (n) =>
    dayKey(n.createdAt) === campusToday()
      ? 'Today'
      : dayKey(n.createdAt) === yesterday
        ? 'Yesterday'
        : 'Earlier'
  return (
    <main className="inbox">
      <PageHeader title="Notifications" description={count + ' unread'}>
        {count > 0 && (
          <button disabled={saving} onClick={() => read()}>
            <CheckCheck size={18} />
            Mark all as read
          </button>
        )}
      </PageHeader>
      {user.role === 'admin' && (
        <input
          className="ad-find"
          type="search"
          aria-label="Search recent notifications"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Search recent notifications"
        />
      )}
      <Segments
        label="Notification filter"
        value={unread ? 'unread' : 'all'}
        onChange={(tab) => setParams({ tab }, { replace: true })}
        options={[
          ['all', 'All'],
          ['unread', 'Unread'],
        ]}
      />
      {error && <Failure message={error} retry={() => refresh(retry + 1)} />}
      {!items && !error && <Skeleton />}
      {items && !visible.length && !error && query && (
        <Empty
          icon="search"
          title="No matching notifications"
          action={<button onClick={() => search('')}>Clear search</button>}
        />
      )}
      {items && !visible.length && !error && !query && count > 0 && (
        <p>Only the latest 50 updates are shown. Older updates are still unread.</p>
      )}
      {items && !visible.length && !error && !query && !count && (
        <Empty title="You’re all caught up" icon="bell">
          Booking updates and important announcements will appear here.
        </Empty>
      )}
      {['Today', 'Yesterday', 'Earlier'].map((title) => {
        const list = visible.filter((n) => group(n) === title)
        return (
          list.length > 0 && (
            <section key={title}>
              <h2>{title}</h2>
              <ul className="updates">
                {list.map((n) => {
                  const link =
                    n.link?.startsWith('/') &&
                    !n.link.startsWith('//') &&
                    !/^\/(check-in|class-chat|attendance\/session|admin\/classrooms\/[^/]+\/qr)(?:[/?]|$)/.test(n.link) &&
                    !(user.role !== 'student' && n.link === '/attendance/me') &&
                    !(user.role === 'student' && n.link === '/my-bookings') &&
                    n.link
                  const Icon =
                    link && link.includes('booking')
                      ? CalendarDays
                      : link && link.includes('attendance')
                        ? ClipboardList
                        : link && link.includes('calls')
                          ? Video
                          : Bell
                  return (
                    <li key={n._id} className={n.isRead ? '' : 'unread'}>
                      <Icon size={21} />
                      <div>
                        {link ? (
                          <Link to={link} onClick={() => read(n)}>
                            {n.message}
                          </Link>
                        ) : (
                          <span>{n.message}</span>
                        )}
                        <time dateTime={n.createdAt}>
                          {title === 'Earlier' && dayKey(n.createdAt) + ' · '}
                          {localTime(n.createdAt)}
                        </time>
                      </div>
                      {!n.isRead && (
                        <button
                          disabled={saving}
                          aria-label="Mark as read"
                          title="Mark as read"
                          onClick={() => read(n)}
                        >
                          <Check size={18} />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        )
      })}
    </main>
  )
}
