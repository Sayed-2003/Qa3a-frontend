import { ImagePlus, X, Star } from 'lucide-react'
export default function PhotoPicker({ photos }) {
  return (
    <div className="photo-picker">
      <label
        className="ad-upload"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (!e.currentTarget.querySelector('input').matches(':disabled')) photos.add(e.dataTransfer.files)
        }}
      >
        <ImagePlus size={21} /> Drop or choose photos
        <small>JPEG, PNG or WebP · 5 MB per photo</small>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            photos.add(e.target.files)
            e.target.value = ''
          }}
        />
      </label>
      {photos.error && (
        <p role="alert" className="error">
          {photos.error}
        </p>
      )}
      {!!photos.items.length && (
        <div className="photo-grid">
          {photos.items.map((item, i) => (
            <div key={item.src}>
              <img src={item.src} alt={'Photo ' + (i + 1)} />
              <button
                type="button"
                className="photo-remove"
                aria-label={'Remove photo ' + (i + 1)}
                onClick={() => photos.remove(item)}
              >
                <X size={17} />
              </button>
              <button
                type="button"
                disabled={!i}
                aria-label={i ? 'Make photo ' + (i + 1) + ' the cover' : 'Cover photo'}
                onClick={() => photos.cover(item)}
              >
                <Star size={14} fill={i ? 'none' : 'currentColor'} />
                {i ? 'Set cover' : 'Cover'}
              </button>
            </div>
          ))}
        </div>
      )}
      {photos.progress && <small role="status">{photos.progress}</small>}
    </div>
  )
}
