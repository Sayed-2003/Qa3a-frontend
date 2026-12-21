import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, LogIn, Mail, UserRound, UserRoundPlus } from 'lucide-react'
import AuthAside from './AuthAside'

function Field({ icon: Icon, label, type = 'text', name, ...props }) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      <div className="field-control">
        <Icon size={19} aria-hidden="true" />
        <input type={visible ? 'text' : type} id={name} name={name} required {...props} />
        {isPassword && (
          <button type="button" aria-pressed={visible} aria-controls={name} aria-label={visible ? 'Hide ' + label.toLowerCase() : 'Show ' + label.toLowerCase()}
            onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
    </div>
  )
}

export default function AuthForm({ signup = false, formData, error, submitting, onSubmit, onChange }) {
  const { state } = useLocation()
  const Emblem = signup ? UserRoundPlus : LogIn
  return (
    <main className={'auth-page' + (state?.signedOut ? ' signed-out' : '')}>
      <AuthAside />
      <section className="auth-pane">
        <Link to="/" className="auth-back"><ArrowLeft size={16} /> Back to home</Link>
        <div className="auth-content">
          <div className="auth-emblem"><Emblem size={26} /></div>
          <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p>{signup ? 'Create an account to start booking classrooms.' : 'Sign in to manage your classroom bookings.'}</p>
          <form onSubmit={onSubmit} aria-describedby={error ? "auth-feedback" : undefined} aria-busy={submitting}>
            <Field icon={UserRound} name="username" label="Username" autoComplete="username"
              placeholder={signup ? 'Choose a username' : 'Enter your username'} value={formData.username} onChange={onChange} />
            {signup && (
              <Field icon={Mail} name="email" type="email" label="Email address" autoComplete="email"
                placeholder="you@example.com" value={formData.email} onChange={onChange} />
            )}
            <Field icon={LockKeyhole} name="password" type="password" label="Password"
              placeholder={signup ? 'At least 6 characters' : 'Enter your password'} minLength={signup ? 6 : undefined}
              autoComplete={signup ? 'new-password' : 'current-password'} value={formData.password} onChange={onChange} />
            {signup && (
              <Field icon={LockKeyhole} name="passwordConf" type="password" label="Confirm password" minLength={6}
                autoComplete="new-password" placeholder="Repeat your password" value={formData.passwordConf} onChange={onChange} />
            )}
            {error && <p className="error" id="auth-feedback" role="alert">{error}</p>}
            <button type="submit" className={signup ? undefined : 'signin-submit'} disabled={submitting}>
              {submitting ? (
                <><LoaderCircle className="spinner" size={19} aria-hidden="true" /> {signup ? 'Creating account...' : 'Signing in...'}</>
              ) : (
                <>{signup ? 'Create account' : 'Sign in'} <ArrowRight size={19} /></>
              )}
            </button>
          </form>
          <p className="auth-switch">
            {signup ? 'Already have an account? ' : 'New here? '}
            <Link to={signup ? '/sign-in' : '/sign-up'}>{signup ? 'Sign in' : 'Create an account'}</Link>
          </p>
        </div>
      </section>
    </main>
  )
}
