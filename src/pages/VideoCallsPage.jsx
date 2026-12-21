import { useState, useEffect, useRef } from 'react'
import { Video, RefreshCw, Users, Monitor, Plus } from 'lucide-react'
import { Empty, Failure, PageHeader, Skeleton, Illustration } from '../components/Workspace'
import { localTime } from '../utils/campusTime'
import { useNavigate } from 'react-router'
import { fetchActiveCalls, createNewCall } from '../services/callService'
import { getClassrooms } from '../services/classroomService'
import { CALL_REFRESH_MS, loadPageData, refreshWhenVisible } from '../utils/requestControl'

export default function VideoCallsPage({ user }) {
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
        return fetchActiveCalls()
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
  }, [])

  useEffect(() => {
    if (user.role !== 'instructor') return
    return loadPageData(getClassrooms, {
      onData: setClassrooms,
      setError: setRoomError,
      fallback: 'Could not load classrooms',
    })
  }, [user.role])

  function handleChange(event) {
    setFormData({ ...formData, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (creating) return
    setCreating(true)
    setError('')
    try {
      const createdCall = await createNewCall(formData)
      navigate('/calls/' + createdCall.roomId, { state: { call: createdCall } })
    } catch (err) {
      setCreating(false)
      setError(err.response?.data?.message || 'Could not start the call')
    }
  }

  return (
    <main className="calls-hub">
      <PageHeader title="Video Calls" description="Meet your class online or connect a teaching space." />
      {user.role === 'instructor' && (
        <form onSubmit={handleSubmit} className="sheet start-class">
          <Illustration name="video" />
          <h2>Start a class</h2>
          <p>Choose a classroom or teach online. You can check your devices before joining.</p>
          <label>
            Meeting title
            <input
              name="title"
              id="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Digital design · Lecture 5"
            />
          </label>
          <label>
            Classroom
            <select name="classroom" id="classroom" value={formData.classroom} onChange={handleChange}>
              <option value="">Online only</option>
              {classrooms.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={creating}>
            <Plus size={18} />
            {creating ? 'Starting…' : 'Start class'}
          </button>
          {(error || roomError) && (
            <p className="error" role="alert">
              {error || roomError}
            </p>
          )}
        </form>
      )}
      <div className="section-line">
        <h2>Live classes</h2>
        <button type="button" disabled={refreshing} onClick={() => poll.current?.refresh()}>
          <RefreshCw size={17} className={refreshing ? 'spinner' : ''} />
          Refresh
        </button>
      </div>
      {callError ? (
        <Failure message={callError} retry={() => poll.current?.refresh()} />
      ) : !calls ? (
        <Skeleton count={2} />
      ) : calls.length === 0 ? (
        <Empty icon="video" title="No live classes right now">
          {user.role === 'instructor'
            ? 'Start a class when you’re ready to teach.'
            : 'Classes appear here when your instructor starts a call.'}
        </Empty>
      ) : (
        <div className="live-list">
          {calls.map((call) => (
            <article className="sheet" key={call.roomId}>
              <div className="call-symbol">
                <Video size={24} />
              </div>
              <div>
                <span className="live-dot">{call.participantsCount ? 'Live' : 'Room open'}</span>
                <h3>{call.title}</h3>
                <p>
                  {call.instructorName} · {call.classroomName || 'Online only'}
                </p>
                <div className="actions">
                  {call.createdAt && (
                    <span>
                      <Monitor size={16} /> {localTime(call.createdAt)}
                    </span>
                  )}
                  {call.participantsCount != null && (
                    <span>
                      <Users size={16} /> {call.participantsCount} in call
                    </span>
                  )}
                </div>
              </div>
              <button
                className="btn-primary"
                onClick={() => navigate('/calls/' + call.roomId, { state: { call } })}
              >
                Join class
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
