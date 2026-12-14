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
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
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
