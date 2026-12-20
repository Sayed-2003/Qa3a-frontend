import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router'
import toast from 'react-hot-toast'
import { signIn } from '../services/authService'
import AuthAside from '../components/AuthAside'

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
      toast.error(message)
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
      toast.error(message)
      setSubmitting(false)
    }
  }

  return (
    <main className='auth-page'>
      <AuthAside />
      <h1>Sign In</h1>
      <p className='error'>{error}</p>
      <form autoComplete='off' onSubmit={handleSubmit}>
        <div>
          <label htmlFor='username'>Username:</label>
          <input
            type='text'
            autoComplete='off'
            id='username'
            value={username}
            name='username'
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor='password'>Password:</label>
          <input
            type='password'
            autoComplete='off'
            id='password'
            value={password}
            name='password'
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <button type='submit' disabled={submitting}>{submitting ? 'Signing in...' : 'Sign In'}</button>
          <button type='button' onClick={() => navigate('/')}>Cancel</button>
        </div>
      </form>
    </main>
  )
}

export default SignIn
