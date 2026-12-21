import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { fetchActiveCalls, createNewCall } from '../services/callService'
import { getClassrooms } from '../services/classroomService'
import { CALL_REFRESH_MS, loadPageData, refreshWhenVisible } from '../utils/requestControl'

function VideoCallsPage({ user, classId }) {
  const [calls, setCalls] = useState([])
  const [classrooms, setClassrooms] = useState([])
  const [formData, setFormData] = useState({ title: '', classroom: '' })
  const [error, setError] = useState('')
  const [callError, setCallError] = useState('')
  const [roomError, setRoomError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const poll = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const calls = refreshWhenVisible(() => {
      setRefreshing(true)
      return fetchActiveCalls(classId)
    }, {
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
    })
    poll.current = calls
    return calls.stop
  }, [classId])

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
    try {
      const createdCall = await createNewCall({ ...formData, classId })
      navigate(`/calls/${createdCall.roomId}`, { state: { classId } })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the call')
    }
  }

  return (
    <div>
      {(error || roomError) && <p className='error'>{error || roomError}</p>}

      {user.role === 'instructor' && (
        <form className='call-form' onSubmit={handleSubmit}>
          <h2>Start a call with your students</h2>
          <label htmlFor='title'>Title: </label>
          <input
            type='text'
            name='title'
            id='title'
            placeholder='Web Dev - Lecture 5'
            onChange={handleChange}
            value={formData.title}
          />
          <br />
          <label htmlFor='classroom'>Classroom: </label>
          <select
            name='classroom'
            id='classroom'
            onChange={handleChange}
            value={formData.classroom}
          >
            <option value=''>Online only</option>
            {classrooms.map((oneClassroom) => (
              <option key={oneClassroom._id} value={oneClassroom._id}>{oneClassroom.name}</option>
            ))}
          </select>
          <br />
          <button>Start Call</button>
        </form>
      )}

      <div className="workspace-heading">
        <h2>Live calls</h2>
        <button type="button" disabled={refreshing} onClick={() => poll.current?.refresh()}>
          {refreshing ? 'Refreshing...' : 'Refresh calls'}
        </button>
      </div>
      {callError && callError !== roomError && <p role="status">{callError}</p>}
      {!refreshing && !callError && calls.length === 0 && <p>No calls right now.</p>}
      {calls.map((oneCall) => (
        <div key={oneCall.roomId} className='call-card'>
          <b>{oneCall.title}</b> by {oneCall.instructorName}
          {oneCall.classroomName && ` in ${oneCall.classroomName}`} ({oneCall.participantsCount} in the call) {' '}
          <button onClick={() => navigate(`/calls/${oneCall.roomId}`, { state: { classId } })}>Join</button>
        </div>
      ))}
    </div>
  )
}

export default VideoCallsPage
