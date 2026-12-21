import api from './api'

async function signUp(formData){
    const response = await api.post('/auth/sign-up',formData)
    return response.data
}

async function signIn(formData){
    const response = await api.post('/auth/sign-in',formData)
    localStorage.setItem('token', response.data.accessToken)
    return { ...response.data.user, ...getUserFromToken() }
}

function getUserFromToken(){
    const token = localStorage.getItem('token')

    if (!token) return null

    try {
        // atob returns bytes. Decode the JSON as UTF-8 so Arabic names survive a refresh.
        const bytes = atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
        const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(bytes, c => c.charCodeAt(0))))
        if (!payload.exp || payload.exp * 1000 <= Date.now()) {
            logout()
            return null
        }
        return payload
    } catch {
        logout()
        return null
    }
}

function logout(){

    localStorage.removeItem("token")

}

export {
  signUp,
  signIn,
  getUserFromToken,
  logout
}
