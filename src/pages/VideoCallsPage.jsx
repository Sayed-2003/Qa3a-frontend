import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { fetchActiveCalls, createNewCall } from '../services/callService'
import { getClassrooms } from '../services/classroomService'

function VideoCallsPage({ user }) {
  const [calls, setCalls] = useState([])
  const [classrooms, setClassrooms] = useState([])
  const [formData, setFormData] = useState({ title: '', classroom: '' })
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    async function getAllCalls() {
      try {
        const response = await fetchActiveCalls()
        setCalls(response)
      } catch {
        setError('Could not load the calls')
      }
    }

    getAllCalls()
    const interval = setInterval(getAllCalls, 5000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    async function getAllClassrooms() {
      try {
        const response = await getClassrooms()
        setClassrooms(response)
      } catch {
        setClassrooms([])
      }
    }

    if (user.role === 'instructor') getAllClassrooms()
  }, [user.role])

  function handleChange(event) {
    setFormData({ ...formData, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    try {
      const createdCall = await createNewCall(formData)
      navigate(`/calls/${createdCall.roomId}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the call')
    }
  }

  return (
    <div>
      <h1>Video Calls</h1>
      {error && <p className='error'>{error}</p>}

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

      <h2>Live calls</h2>
      {calls.length === 0 && <p>No calls right now.</p>}
      {calls.map((oneCall) => (
        <div key={oneCall.roomId} className='call-card'>
          <b>{oneCall.title}</b> by {oneCall.instructorName}
          {oneCall.classroomName && ` in ${oneCall.classroomName}`} ({oneCall.participantsCount} in the call) {' '}
          <button onClick={() => navigate(`/calls/${oneCall.roomId}`)}>Join</button>
        </div>
      ))}
    </div>
  )
}

export default VideoCallsPage
