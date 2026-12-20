import { useState } from "react"
import { useNavigate } from "react-router"
import toast from "react-hot-toast"
import { signUp } from "../services/authService"
import AuthForm from "../components/AuthForm"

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
      setSubmitting(false)
    }
  }

  return (
    <AuthForm signup
      formData={formData}
      error={error}
      submitting={submitting}
      onChange={handleChange}
      onSubmit={handleSubmit}
    />
  )
}
export default Signup
