import { useRef } from 'react'
import toast, { useToaster, resolveValue } from 'react-hot-toast'
import { CircleAlert, Info, LoaderCircle, CheckCircle2, TriangleAlert, X } from 'lucide-react'

const icons = {
  success: CheckCircle2,
  error: CircleAlert,
  blank: Info,
  loading: LoaderCircle,
  warning: TriangleAlert,
}
const options = {
  duration: 4000,
  removeDelay: 180,
  success: { duration: 3000 },
  error: { duration: Infinity },
}

export default function Feedback() {
  const { toasts, handlers } = useToaster(options)
  const paused = useRef(false)
  function pause() {
    if (!paused.current) handlers.startPause()
    paused.current = true
  }
  function resume(event) {
    const stack = event.currentTarget
    if (stack.matches(':hover') || stack.contains(event.relatedTarget)) return
    if (event.type === 'mouseleave' && stack.matches(':focus-within')) return
    paused.current = false
    handlers.endPause()
  }
  const shown = new Set()
  return (
    <div
      className="feedback-stack"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      {toasts.map((t) => {
        const message = resolveValue(t.message, t)
        const key = typeof message === 'string' ? t.type + message : t.id
        if (shown.has(key)) return null
        if (t.visible) shown.add(key)
        const type = t.icon === 'warning' ? 'warning' : t.type
        const Icon = icons[type] || Info
        return (
          <div key={t.id} className={'feedback feedback-' + type + (t.visible ? '' : ' leaving')}>
            <Icon size={20} className={type === 'loading' ? 'spinner' : ''} aria-hidden="true" />
            <span {...t.ariaProps}>{message}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              className="toast-close"
              onClick={() => {
                paused.current = false
                handlers.endPause()
                toasts
                  .filter((item) => item.id === t.id || (item.type === t.type && item.message === t.message))
                  .forEach((item) => toast.dismiss(item.id))
              }}
            >
              <X size={18} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
