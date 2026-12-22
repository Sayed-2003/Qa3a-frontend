import { useState, useEffect, useRef } from 'react'
import { Video, RefreshCw, Users, Monitor } from 'lucide-react'
import { Dialog, Failure, Skeleton, Illustration } from '../components/Workspace'
import { localTime } from '../utils/campusTime'
import { useNavigate } from 'react-router'
import { fetchActiveCalls, createNewCall } from '../services/callService'
import { getClassrooms } from '../services/classroomService'
import { CALL_REFRESH_MS, loadPageData, refreshWhenVisible } from '../utils/requestControl'

export default function VideoCallsPage({ teacher, course, compact, meeting, open }) {
  const classId = course._id
  const [calls, setCalls] = useState(null)
  const [creating, setCreating] = useState(false)
  const [classrooms, setClassrooms] = useState([])
  const [formData, setFormData] = useState({ title: '', classroom: '' })
  const [error, setError] = useState('')
  const [callError, setCallError] = useState('')
  const [roomError, setRoomError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const poll = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const calls = refreshWhenVisible(
      () => {
        setRefreshing(true)
        return fetchActiveCalls(classId)
      },
      {
        interval: CALL_REFRESH_MS,
        onData: (data) => {
          setCalls(data)
          setCallError('')
          setRefreshing(false)
        },
        onError: (err) => {
          setCallError(err.response?.data?.message || 'Could not load the calls')
          setRefreshing(false)
        },
      },
    )
    poll.current = calls
    return calls.stop
  }, [classId])

  useEffect(() => {
    if (!teacher || !meeting) return
    return loadPageData(getClassrooms, {
      onData: setClassrooms,
      setError: setRoomError,
      fallback: 'Could not load classrooms',
    })
  }, [teacher, meeting])

  function handleChange(event) {
    setFormData({ ...formData, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (creating) return
    setCreating(true)
    setError('')
    try {
      const createdCall = await createNewCall({ ...formData, classId })
      navigate('/calls/' + createdCall.roomId, { state: { call: createdCall, classId } })
    } catch (err) {
      setCreating(false)
      setError(err.response?.data?.message || 'Could not start the call')
    }
  }

  return (
    <section className="cx-box cx-live">
      <div className="cx-line">
        <h2>{compact ? 'Live session' : 'Live classes'}</h2>
        <div className="cx-actions">
          <button
            className="icon-button"
            title="Refresh sessions"
            aria-label="Refresh sessions"
            disabled={refreshing}
            onClick={() => poll.current?.refresh()}
          >
            <RefreshCw size={17} className={refreshing ? 'spinner' : ''} />
          </button>
          {!compact && teacher && (
            <button className="btn-primary" onClick={() => open(true)}>
              <Video size={17} />
              Start live class
            </button>
          )}
        </div>
      </div>
      {callError ? (
        <Failure message={callError} retry={() => poll.current?.refresh()} />
      ) : !calls ? (
        <Skeleton count={2} />
      ) : !calls.length ? (
        <div className="cx-offline">
          {!meeting && <Illustration name="video" />}
          <div>
            <h3>No live classes right now</h3>
            <p>
              {teacher
                ? 'Start a session when you’re ready to teach.'
                : 'Join here when your instructor starts a session.'}
            </p>
          </div>
        </div>
      ) : (
        calls.map((call) => (
          <article key={call.roomId}>
            <div>
              <strong>
                {call.participantsCount ? 'Live' : 'Room open'} · {course.code}
              </strong>
              <h3>{call.title}</h3>
              <p>
                {call.instructorName} · {call.classroomName || 'Online only'}
              </p>
              <div className="cx-person">
                {call.createdAt && (
                  <>
                    <Monitor size={16} />
                    {localTime(call.createdAt)}
                  </>
                )}
                {call.participantsCount != null && (
                  <>
                    <Users size={16} />
                    {call.participantsCount} in call
                  </>
                )}
              </div>
            </div>
            <button
              className="btn-primary"
              onClick={() => navigate('/calls/' + call.roomId, { state: { call, classId } })}
            >
              Join class
            </button>
          </article>
        ))
      )}
      {teacher && meeting && (
        <Dialog
          title="Start a live class"
          className="cx-meeting"
          onClose={(event) => {
            if (creating) {
              event?.preventDefault()
              return
            }
            setError('')
            open(false)
          }}
        >
          <div className="cx-person">
            <Illustration name="video" />
            <strong>
              {course.code} · {course.name}
            </strong>
          </div>
          <form onSubmit={handleSubmit}>
            <label>
              Meeting title
              <input
                autoFocus
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Project review"
              />
            </label>
            <label>
              Classroom
              <select name="classroom" value={formData.classroom} onChange={handleChange}>
                <option value="">Online only</option>
                {classrooms.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <p>You can check your camera and microphone before joining.</p>
            {(error || roomError) && <p role="alert">{error || roomError}</p>}
            <div className="cx-actions">
              <button
                type="button"
                disabled={creating}
                onClick={() => {
                  setError('')
                  open(false)
                }}
              >
                Cancel
              </button>
              <button type="submit" disabled={creating}>
                {creating ? 'Starting…' : 'Start class'}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  )
}
