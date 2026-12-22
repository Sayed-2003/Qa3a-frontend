import { useState, useLayoutEffect, useRef } from 'react'
import { Megaphone, ArrowRight, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { Avatar } from './ClassCover'
import api from '../services/api'

function Post({ item }) {
  const [expanded, expand] = useState(false)
  const long = item.text.length > 560 || item.text.split('\n').length > 8
  return (
    <article className="cx-box cx-post">
      <div className="cx-person">
        <Avatar name={item.author} />
        <div>
          <strong>{item.author}</strong>
          <time dateTime={item.createdAt}>
            {new Date(item.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
          </time>
        </div>
      </div>
      <p>
        {long && !expanded ? item.text.split('\n').slice(0, 8).join('\n').slice(0, 560) + '…' : item.text}
      </p>
      {long && (
        <button className="cx-link" aria-expanded={expanded} onClick={() => expand(!expanded)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </article>
  )
}
export default function Announcements({ drafts, course, teacher, overview, writing, compose, showAll }) {
  const [posts, setPosts] = useState(() => course.announcements.slice().reverse())
  const [text, setText] = useState(() => drafts.get(course._id) || ''),
    [error, fail] = useState(''),
    [busy, setBusy] = useState(false)
  const field = useRef(null)
  function edit(value) {
    setText(value)
    if (value) drafts.set(course._id, value)
    else drafts.delete(course._id)
  }
  const name = course.instructor?.username
  useLayoutEffect(() => {
    if (writing) field.current?.focus()
  }, [writing])
  async function submit(e) {
    e.preventDefault()
    if (busy || !text.trim()) return
    setBusy(true)
    fail('')
    try {
      const { data } = await api.post('/classes/' + course._id + '/announcements', { text })
      setPosts((list) => [data, ...list])
      edit('')
      compose(false)
      toast.success('Announcement posted')
    } catch (err) {
      fail(err.response?.data?.message || 'Unable to post announcement. Try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="cx-feed">
      <div className="cx-line">
        <h2>{overview ? 'Recent announcements' : 'Announcements'}</h2>
        {overview && posts.length > 3 && (
          <button className="cx-link" onClick={showAll}>
            View all <ArrowRight size={16} />
          </button>
        )}
      </div>
      {teacher && (
        <div className="cx-box" id="cx-compose">
          {!writing ? (
            <button className="cx-prompt" onClick={() => compose(true)}>
              <Avatar name={name} />
              Announce something to your class…
              <Megaphone size={19} />
            </button>
          ) : (
            <form onSubmit={submit}>
              <div className="cx-person">
                <Avatar name={name} />
                <strong>{name}</strong>
              </div>
              <textarea
                aria-label="New announcement"
                placeholder="What should your class know?"
                ref={field}
                value={text}
                maxLength={3000}
                rows={3}
                disabled={busy}
                required
                onChange={(e) => edit(e.target.value)}
              />
              {error && <p role="alert">{error}</p>}
              <div className="cx-actions">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (!text.trim() || confirm('Discard this announcement draft?')) {
                      edit('')
                      fail('')
                      compose(false)
                    }
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={busy || !text.trim()}>
                  <Send size={16} />
                  {busy ? 'Posting…' : 'Post announcement'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
      {!posts.length && (
        <div className="cx-empty">
          <Megaphone size={28} />
          <h3>No announcements yet</h3>
          <p>
            {teacher
              ? 'Share your first update with the class.'
              : 'Your instructor’s updates will appear here.'}
          </p>
        </div>
      )}
      {posts.slice(0, overview ? 3 : posts.length).map((item) => (
        <Post key={item._id} item={item} />
      ))}
    </section>
  )
}
