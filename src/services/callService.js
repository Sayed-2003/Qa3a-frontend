import { io } from 'socket.io-client'
import api from './api'

async function fetchActiveCalls(classId) {
    const response = await api.get('/calls', { params: { classId } })
    return response.data
}

async function createNewCall(newCallBody) {
    const response = await api.post('/calls', newCallBody)
    return response.data
}

function connectSocket() {
    return io(import.meta.env.VITE_BACK_END_SERVER_URL, {
        auth: { token: localStorage.getItem('token') },
        transports: ['websocket'],
    })
}

export {
    fetchActiveCalls,
    createNewCall,
    connectSocket
}
