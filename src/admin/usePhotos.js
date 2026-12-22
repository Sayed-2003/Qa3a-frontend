import { useEffect, useState, useRef } from 'react'
import { uploadClassroomImage } from '../services/classroomService'
import { photoUrls } from '../utils/photoUrls'

export function usePhotos(record) {
  const [items, setItems] = useState(() => photoUrls(record).map((src) => ({ src })))
  const [error, setError] = useState('')
  const [progress, track] = useState('')
  const [dirty, mark] = useState(false)
  const previews = useRef(new Set())
  const uploaded = useRef(new WeakMap())
  useEffect(() => {
    const urls = previews.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])
  function change(next) {
    setItems(next)
    mark(true)
    setError('')
  }
  function add(files) {
    const batch = Array.from(files)
    if (!batch.length) return
    if (
      batch.some(
        (f) =>
          !['image/png', 'image/jpeg', 'image/webp'].includes(f.type) || !f.size || f.size > 5 * 1024 * 1024,
      )
    ) {
      setError('No photos added. Choose JPEG, PNG or WebP files up to 5 MB each.')
      return
    }
    const next = [...items]
    for (const file of batch) {
      if (
        next.some(
          (p) =>
            p.file?.name === file.name &&
            p.file.size === file.size &&
            p.file.lastModified === file.lastModified,
        )
      )
        continue
      const src = URL.createObjectURL(file)
      previews.current.add(src)
      next.push({ src, file })
    }
    if (next.length !== items.length) change(next)
    else setError('These photos are already selected.')
  }
  function remove(item) {
    if (previews.current.delete(item.src)) URL.revokeObjectURL(item.src)
    change(items.filter((p) => p !== item))
  }
  function cover(item) {
    change([item, ...items.filter((p) => p !== item)])
  }
  async function save() {
    if (!dirty) return {}
    const urls = []
    // Reuse completed uploads if another file or the record save failed.
    try {
      for (const [i, { src, file }] of items.entries()) {
        if (file && !uploaded.current.has(file)) {
          const report = (n) => track('Uploading photo ' + (i + 1) + ' of ' + items.length + ' · ' + n + '%')
          report(0)
          const { url } = await uploadClassroomImage(file, report)
          if (!url) throw Error('Photo upload failed. Try again.')
          uploaded.current.set(file, url)
        }
        urls.push(file ? uploaded.current.get(file) : src)
      }
      return { images: urls }
    } finally {
      track('')
    }
  }
  return { items, dirty, progress, error, add, remove, cover, save }
}
