import { useRef, useState } from 'react'
import { signIn } from '../services/authService'
import AuthForm from '../components/AuthForm'

function SignIn({ onSignIn }) {
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)

  const { username, password } = formData

  function handleChange(event){
    setError('')
    setFormData({ ...formData, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event){
    event.preventDefault()
    if (pending.current) return

    if (!username.trim() || !password) {
      const message = 'Username and password are required.'
      setError(message)
      return
    }

    const aside = event.currentTarget.closest('main')?.querySelector('.auth-aside')
    pending.current = true
    setError('')
    setSubmitting(true)
    let signedInUser
    try {
      signedInUser = await signIn({ username: username.trim(), password })
    } catch (err) {
      const message = err?.response?.data?.message || 'Unable to sign in. Please try again.'
      setError(message)
      pending.current = false
      setSubmitting(false)
      return
    }
    onSignIn(signedInUser, aside)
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
