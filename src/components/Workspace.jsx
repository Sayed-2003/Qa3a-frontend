import { useId, useLayoutEffect, useRef } from 'react'
import { CheckCircle2, Clock3, MinusCircle, X, XCircle } from 'lucide-react'

const icons = ['bell', 'calendar', 'personal', 'records', 'video', 'search', 'maintenance', 'door', 'offline']

export function Illustration({ name }) {
  const index = icons.indexOf(name)
  return (
    <span
      aria-hidden="true"
      className="spot-art"
      style={{ backgroundPosition: (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%' }}
    />
  )
}

export function PageHeader({ title, description, children }) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </header>
  )
}

export function Empty({ icon, title, children, action }) {
  return (
    <section className="blank-slate">
      <Illustration name={icon} />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </section>
  )
}

export function Failure({ message, retry }) {
  return (
    <div role="alert" className="load-error">
      <Illustration name="offline" />
      <span>{message}</span>
      {retry && (
        <button type="button" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function Skeleton({ type = 'rows', count = 4 }) {
  return (
    <div role="status" aria-label="Loading" className={'skeleton skeleton-' + type}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  )
}

export function Status({ value }) {
  const Icon =
    {
      approved: CheckCircle2,
      present: CheckCircle2,
      active: CheckCircle2,
      pending: Clock3,
      late: Clock3,
      rejected: XCircle,
      absent: XCircle,
    }[value] || MinusCircle
  return (
    <span key={value} className={'status-tag status-' + value}>
      <Icon size={15} />
      {value}
    </span>
  )
}

export function Segments({ label, options, value, onChange }) {
  return (
    <div
      className="segments"
      role="group"
      aria-label={label}
      style={{ '--count': options.length, '--selected': options.findIndex(([key]) => key === value) }}
    >
      {options.map(([key, name]) => (
        <button type="button" key={key} aria-pressed={key === value} onClick={() => onChange(key)}>
          {name}
        </button>
      ))}
    </div>
  )
}

export function Dialog({ title, onClose, children, className = '' }) {
  const ref = useRef(null)
  const id = useId()
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className={'q-dialog ' + className}
      aria-labelledby={id}
      ref={ref}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
    >
      <section>
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}
