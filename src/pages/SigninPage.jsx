import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router'
import toast from 'react-hot-toast'
import { signIn } from '../services/authService'
import AuthForm from '../components/AuthForm'

function SignIn({ setUser }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const { username, password } = formData

  function handleChange(event){
    setError('')
    setFormData({ ...formData, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event){
    event.preventDefault()

    if (!username.trim() || !password) {
      const message = 'Username and password are required.'
      setError(message)
      return
    }

    try {
      setSubmitting(true)
      const signedInUser = await signIn({ username: username.trim(), password })
      setUser(signedInUser)
      toast.success(`Welcome back, ${signedInUser.username}!`)
      navigate(location.state?.from || '/dashboard')
    } catch (err) {
      const message = err?.response?.data?.message || 'Unable to sign in. Please try again.'
      setError(message)
      setSubmitting(false)
    }
  }

  return (
    <AuthForm
      formData={formData}
      error={error}
      submitting={submitting}
      onChange={handleChange}
      onSubmit={handleSubmit}
    />
  )
}

export default SignIn
