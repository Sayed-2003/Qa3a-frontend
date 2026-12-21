import { useState } from 'react'
import Brand from './Brand'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const slides = [
  {
    image: '/classroom.webp',
    title: 'Find your classroom',
    detail: 'Explore campus spaces by building, seating capacity, and equipment.',
  },
  {
    image: '/calendar.png',
    title: 'Plan your schedule',
    detail: 'Check live availability, request a time, and track your booking in one place.',
  },
  {
    image: '/check-in.png',
    title: 'Check in with a scan',
    detail: 'Scan the classroom QR code when you arrive and keep track of your attendance.',
  },
]

export default function AuthAside() {
  const [index, setIndex] = useState(0)
  const current = slides[index]

  return (
    <aside className="auth-aside" aria-label="How classroom booking works">
      <Brand />
      <div className="auth-scene" aria-hidden="true">
        <div className="orbit" />
        <div className="auth-object" key={current.image}>
          <img src={current.image} alt="" />
        </div>
      </div>
      <div className="tour-caption" aria-live="polite" aria-atomic="true">
        <div key={index}>
          <h2>{current.title}</h2>
          <p>{current.detail}</p>
        </div>
      </div>
      <div className="tour-controls" role="group" aria-label="Campus guide" onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
          event.preventDefault()
          const forward = (event.key === 'ArrowRight') !== event.currentTarget.matches(':dir(rtl)')
          const next = (index + (forward ? 1 : -1) + slides.length) % slides.length
          setIndex(next)
          event.currentTarget.querySelectorAll('.tour-dot')[next].focus()
        }}>
        <button type="button" aria-label="Previous tip" onClick={() => setIndex((index + slides.length - 1) % slides.length)}>
          <ChevronLeft size={19} />
        </button>
        {slides.map(({ title }, i) => (
          <button key={title} type="button" className="tour-dot" aria-label={title}
            aria-current={i === index} onClick={() => setIndex(i)} />
        ))}
        <button type="button" aria-label="Next tip" onClick={() => setIndex((index + 1) % slides.length)}>
          <ChevronRight size={19} />
        </button>
      </div>
    </aside>
  )
}
