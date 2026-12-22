import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, Users, GraduationCap } from 'lucide-react'
import { Dialog } from './Workspace'
import { photoUrls } from '../utils/photoUrls'

export function Avatar({ name }) {
  return (
    <span className="cx-avatar" aria-hidden="true">
      {name
        ?.trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join('')
        .toUpperCase() || '?'}
    </span>
  )
}
export function Identity({ course, teacher }) {
  const name = course.instructor?.username
  return (
    <div className="cx-id">
      <span>
        <Avatar name={name} />
        {name || 'Unassigned'}
      </span>
      {teacher && (
        <span>
          <Users size={16} />
          {course.count ?? course.students?.length} enrolled
        </span>
      )}
    </div>
  )
}
export default function ClassCover({ course, memory, hero = false }) {
  const photos = photoUrls(course)
  const [selected, select] = useState(() => memory.photos.get(course._id))
  const [failed, fail] = useState(null)
  const [full, show] = useState(false)
  const touch = useRef(null)
  const index = Math.max(0, photos.indexOf(selected)),
    src = photos[index]
  const ok = src && src !== failed
  function move(step) {
    const next = photos[(index + step + photos.length) % photos.length]
    memory.photos.set(course._id, next)
    select(next)
  }
  const controls = photos.length > 1 && (
    <div className="cx-controls">
      <button aria-label="Previous photo" onClick={() => move(-1)}>
        <ChevronLeft />
      </button>
      <span aria-live="polite">
        {index + 1} / {photos.length}
      </span>
      <button aria-label="Next photo" onClick={() => move(1)}>
        <ChevronRight />
      </button>
    </div>
  )
  return (
    <div
      className="cx-cover"
      role="group"
      aria-label={course.name + ' photos'}
      onTouchStart={(e) => (touch.current = e.touches[0])}
      onTouchEnd={(e) => {
        const end = e.changedTouches[0],
          start = touch.current
        if (
          hero &&
          start &&
          photos.length > 1 &&
          Math.abs(end.clientX - start.clientX) > Math.max(45, Math.abs(end.clientY - start.clientY))
        )
          move(start.clientX > end.clientX ? 1 : -1)
      }}
    >
      <div
        className="cx-art"
        data-room-photo={course._id}
        style={ok ? { '--photo': 'url(' + JSON.stringify(src) + ')' } : undefined}
      >
        {ok ? (
          <img
            key={src}
            alt={course.name + ' · Photo ' + (index + 1)}
            src={src}
            loading={hero ? 'eager' : 'lazy'}
            onLoad={(e) => {
              const img = e.currentTarget
              img.classList.toggle('narrow', img.naturalWidth / img.naturalHeight < (hero ? 1.9 : 1.5))
            }}
            onError={() => fail(src)}
          />
        ) : (
          <div className="cx-arch">
            <GraduationCap size={60} />
          </div>
        )}
      </div>
      {hero && ok && (
        <button className="cx-expand" aria-label="View full photo" onClick={() => show(true)}>
          <Expand size={17} />
        </button>
      )}
      {controls}
      {full && (
        <Dialog title={course.name} className="cx-viewer" onClose={() => show(false)}>
          {ok ? <img src={src} alt={course.name} /> : <p>Photo unavailable</p>}
          {controls}
        </Dialog>
      )}
    </div>
  )
}
