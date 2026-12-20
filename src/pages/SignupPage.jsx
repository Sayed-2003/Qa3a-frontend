import { useState } from "react"
import { useNavigate } from "react-router"
import toast from "react-hot-toast"
import { signUp } from "../services/authService"
import AuthAside from "../components/AuthAside"

function Signup() {
  const navigate = useNavigate()
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    passwordConf: "",
  })
  const [ submitting, setSubmitting ] = useState(false)

  const { username, email, password, passwordConf } = formData

  function handleChange(event){
    setError("")
    setFormData({ ...formData, [event.target.name]: event.target.value })

  }

  function validateForm(){
    if (!username.trim() || !email.trim() || !password || !passwordConf) {
      return "All fields are required."
    }
    if (password.length < 6) {
      return "Password must be at least 6 characters."
    }
    if (password !== passwordConf) {
      return "Passwords do not match."
    }
    return ""
  }

  async function handleSubmit(event){
    event.preventDefault()

    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      toast.error(validationError)
      return
    }

    try {
      setSubmitting(true)
      await signUp({ username: username.trim(), email: email.trim(), password })
      toast.success("Account created. You can now sign in.")
      navigate('/sign-in')
    } catch (err) {
      const message = err?.response?.data?.message || "Unable to sign up. Please try again."
      setError(message)
      toast.error(message)
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <AuthAside />
      <h1>Sign Up</h1>
      <p className="error">{error}</p>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="username">Username:</label>
          <input
            type="text"
            id="username"
            value={username}
            name="username"
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="email">Email:</label>
          <input
            type="email"
            id="email"
            value={email}
            name="email"
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="password">Password:</label>
          <input
            type="password"
            id="password"
            value={password}
            name="password"
            onChange={handleChange}
            minLength={6}
            required
          />
        </div>
        <div>
          <label htmlFor="confirm">Confirm Password:</label>
          <input
            type="password"
            id="confirm"
            value={passwordConf}
            name="passwordConf"
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <button type="submit" disabled={submitting}>{submitting ? 'Signing up...' : 'Sign Up'}</button>
          <button type="button" onClick={() => navigate("/")}>Cancel</button>
        </div>
      </form>
    </main>
  )
}
export default Signup
