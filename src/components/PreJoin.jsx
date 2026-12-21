import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Mic, MicOff, Video, VideoOff, ArrowRight } from 'lucide-react'
import { fetchActiveCalls } from '../services/callService'
import { loadPageData } from '../utils/requestControl'
import VideoTile from './VideoTile'

const notices = {
  NotAllowedError: 'Permission denied. Allow access in your browser settings to try again.',
  NotFoundError: 'No matching device was found.',
  NotReadableError: 'The device may be busy in another application.',
  OverconstrainedError: 'That device is no longer available.',
}

export default function PreJoin({ user, roomId, back, join }) {
  const location = useLocation()
  const classId = location.state?.classId
  const [room, setRoom] = useState(location.state?.call)
  const [error, setError] = useState('')
  const [pending, setPending] = useState('')
  const [devices, setDevices] = useState([])
  const [stream, setStream] = useState(null)
  const current = useRef(null)
  const handedOff = useRef(false)
  const request = useRef(0)

  useEffect(() => {
    if (room) return
    return loadPageData(() => fetchActiveCalls(classId), {
      onData: (calls) => setRoom(calls.find((c) => c.roomId === roomId)),
      setError,
      fallback: 'Unable to look up the meeting. You can still try to join.',
    })
  }, [room, roomId, classId])
  useEffect(
    () => () => {
      request.current++
      if (!handedOff.current) current.current?.getTracks().forEach((t) => t.stop())
    },
    [],
  )

  async function toggle(kind, deviceId) {
    const ticket = ++request.current
    const previous = current.current?.getTracks() || []
    const other = previous.filter((t) => t.kind !== kind)
    const old = previous.find((t) => t.kind === kind)
    setError('')
    if (old && !deviceId) {
      old.stop()
      current.current = new MediaStream(other)
      setStream(current.current)
      return
    }
    if (!navigator.mediaDevices?.getUserMedia)
      return setError('Device access is unavailable. Join without devices or open this page over HTTPS.')
    setPending(kind)
    try {
      const result = await navigator.mediaDevices.getUserMedia({
        [kind]: deviceId ? { deviceId: { exact: deviceId } } : true,
      })
      if (request.current !== ticket) {
        result.getTracks().forEach((t) => t.stop())
        return
      }
      old?.stop()
      current.current = new MediaStream([...other, ...result.getTracks()])
      setStream(current.current)
      const [track] = result.getTracks()
      track.onended = () => {
        if (!handedOff.current && current.current?.getTracks().includes(track)) {
          current.current = new MediaStream(current.current.getTracks().filter((t) => t !== track))
          setStream(current.current)
          setError('A device disconnected. Choose another device or join without it.')
        }
      }
      if (navigator.mediaDevices.enumerateDevices) {
        const options = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        if (ticket === request.current) setDevices(options)
      }
    } catch (err) {
      if (ticket === request.current)
        setError(
          (kind === 'video' ? 'Camera · ' : 'Microphone · ') +
            (notices[err.name] || 'Unable to use this device.'),
        )
    } finally {
      if (ticket === request.current) setPending('')
    }
  }

  function enter(withDevices) {
    if (handedOff.current) return
    request.current++
    if (!withDevices) current.current?.getTracks().forEach((t) => t.stop())
    handedOff.current = true
    join({ stream: withDevices && current.current ? current.current : new MediaStream(), room })
  }
  const camera = stream?.getVideoTracks()[0]
  const mic = stream?.getAudioTracks()[0]
  return (
    <main className="prejoin">
      <Link to={back}>{classId ? 'Back to class' : 'My Classes'}</Link>
      <div className="lobby">
        <section>
          <div className="preview-frame">
            <VideoTile stream={stream} name={user.username} muted preview camera={!!camera} mic={!!mic} />
            <div className="preview-controls">
              <button
                aria-label={mic ? 'Turn off microphone' : 'Turn on microphone'}
                title="Microphone"
                aria-pressed={!!mic}
                disabled={!!pending}
                onClick={() => toggle('audio')}
              >
                {mic ? <Mic /> : <MicOff />}
              </button>
              <button
                aria-label={camera ? 'Turn off camera' : 'Turn on camera'}
                title="Camera"
                aria-pressed={!!camera}
                disabled={!!pending}
                onClick={() => toggle('video')}
              >
                {camera ? <Video /> : <VideoOff />}
              </button>
            </div>
          </div>
          <div className="device-options">
            {[camera, mic].map(
              (t) =>
                t &&
                devices.some((d) => d.kind === t.kind + 'input') && (
                  <label key={t.kind}>
                    {t.kind === 'video' ? 'Camera' : 'Microphone'}
                    <select
                      disabled={!!pending}
                      value={t.getSettings().deviceId}
                      onChange={(e) => toggle(t.kind, e.target.value)}
                    >
                      {devices
                        .filter((d) => d.kind === t.kind + 'input' && d.deviceId)
                        .map((d, i) => (
                          <option key={d.deviceId} value={d.deviceId}>
                            {d.label || 'Device ' + (i + 1)}
                          </option>
                        ))}
                    </select>
                  </label>
                ),
            )}
          </div>
        </section>
        <section>
          <div className="campus-label">Device check</div>
          <h1>{room?.title || 'Join video call'}</h1>
          {room && (
            <strong>
              {room.classroomName || 'Online only'} · {room.instructorName}
            </strong>
          )}
          <p>Turn on the devices you want to use. You can also join to watch, listen and chat.</p>
          {pending && (
            <p role="status">Waiting for {pending === 'video' ? 'camera' : 'microphone'} permission…</p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button
            className="btn-primary"
            disabled={!!pending || (!camera && !mic)}
            onClick={() => enter(true)}
          >
            Join class <ArrowRight size={18} />
          </button>
          <button onClick={() => enter(false)}>Join without camera or microphone</button>
        </section>
      </div>
    </main>
  )
}
