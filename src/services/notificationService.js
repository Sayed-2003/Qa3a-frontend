import api from './api'

async function fetchMyNotifications() {
    const response = await api.get('/notifications')
    return response.data
}

async function markNotificationRead(notificationId) {
    const response = await api.put(`/notifications/${notificationId}/read`)
    return response.data
}

async function markAllNotificationsRead() {
    const response = await api.put('/notifications/read-all')
    return response.data
}

export {
    fetchMyNotifications,
    markNotificationRead,
    markAllNotificationsRead
}
