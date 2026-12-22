import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { photoUrls } from '../utils/photoUrls'
import '../styles/photos.css'

export default function PhotoGallery({ record, detail = false, fallback, children, single = false }) {
  const photos = photoUrls(record)
  const [selected, select] = useState(null)
  const [failed, fail] = useState(null)
  const index = single ? 0 : Math.max(0, photos.indexOf(selected))
  const photo = photos[index]
  if (!photo && !fallback) return null
  const example = !photo || failed === photo
  const multiple = !single && photos.length > 1
  function move(step) {
    select(photos[(index + step + photos.length) % photos.length])
  }
  return (
    <div
      className={
        fallback
          ? detail
            ? 'room-banner'
            : 'room-cover'
          : 'class-photos' + (detail ? ' class-photos-detail' : '')
      }
      data-room-photo={fallback ? record._id : undefined}
      role="group"
      aria-label={(record.name || 'Preview') + ' photos'}
    >
      {example && !fallback ? (
        <span>Photo unavailable</span>
      ) : (
        <img
          key={photo}
          src={example ? fallback : photo}
          alt={example ? '' : (record.name || 'Preview') + ' · Photo ' + (index + 1)}
          loading={detail ? 'eager' : 'lazy'}
          onError={example ? undefined : () => fail(photo)}
        />
      )}
      {example && fallback && <span className="example-photo">Example photo</span>}
      {children}
      {multiple && (
        <div className="photo-controls">
          <button type="button" aria-label="Previous photo" onClick={() => move(-1)}>
            <ChevronLeft size={19} />
          </button>
          <span aria-live="polite" aria-atomic="true">
            {index + 1} / {photos.length}
          </span>
          <button type="button" aria-label="Next photo" onClick={() => move(1)}>
            <ChevronRight size={19} />
          </button>
        </div>
      )}
    </div>
  )
}
