import { loadPageData } from "../utils/requestControl"
import Loading from "../components/Loading"
import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { fetchMyNotifications, markNotificationRead, markAllNotificationsRead } from '../services/notificationService'

function NotificationsPage({ user }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    return loadPageData(fetchMyNotifications, {
      onData: (data) => setNotifications(data.notifications),
      setError: setMessage,
      setLoading,
      fallback: "Could not load your notifications",
    })
  }, [])

  async function handleRead(oneNotification) {
    if (oneNotification.isRead) return
    try {
      const updatedNotification = await markNotificationRead(oneNotification._id)
      setNotifications(notifications.map((item) => (item._id === updatedNotification._id ? updatedNotification : item)))
      window.dispatchEvent(new Event('notifications-changed'))
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not update the notification')
    }
  }

  async function handleReadAll() {
    try {
      await markAllNotificationsRead()
      setNotifications(notifications.map((item) => ({ ...item, isRead: true })))
      window.dispatchEvent(new Event('notifications-changed'))
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not update the notifications')
    }
  }

  if (loading) {
    return (
      <div>
        <h1>Notifications</h1>
        <Loading />
      </div>
    )
  }

  return (
    <div>
      <h1>Notifications</h1>
      {message && <p>{message}</p>}

      {notifications.some((oneNotification) => !oneNotification.isRead) && (
        <button onClick={handleReadAll}>Mark all as read</button>
      )}

      {notifications.length === 0 ? (
        <p>You have no notifications yet.</p>
      ) : (
        <ul className="notification-list">
          {notifications.map((oneNotification) => (
            <li key={oneNotification._id} className={oneNotification.isRead ? '' : 'is-unread'}>
              <span>{new Date(oneNotification.createdAt).toLocaleString()}: </span>
              {oneNotification.link && !(user.role === 'student' && oneNotification.link === '/my-bookings') ? (
                <Link to={oneNotification.link} onClick={() => handleRead(oneNotification)}>{oneNotification.message}</Link>
              ) : (
                <span>{oneNotification.message}</span>
              )}
              {!oneNotification.isRead && (
                <>
                  {' '}
                  <button onClick={() => handleRead(oneNotification)}>Mark as read</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default NotificationsPage
