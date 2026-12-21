import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router'
import { connectSocket } from '../services/callService'
import VideoTile from '../components/VideoTile'
import VideoCallChat from '../components/VideoCallChat'
import { addCallMedia } from '../utils/callMedia'

import toast from 'react-hot-toast'
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Maximize2,
  Minimize2,
  Users,
  MessageSquare,
  Copy,
  MonitorUp,
  MonitorOff,
  PhoneOff,
  X,
} from 'lucide-react'
import PreJoin from '../components/PreJoin'
import { Dialog } from '../components/Workspace'

function Elapsed({ since }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const elapsed = Math.max(0, Math.floor((now - Date.parse(since)) / 1000))
  if (!Number.isFinite(elapsed)) return null
  return (
    <time dir="ltr">
      {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
    </time>
  )
}

function Control({ icon: Icon, label, children, ...props }) {
  return (
    <button type="button" title={label} aria-label={label} {...props}>
      <Icon size={21} />
      {children}
    </button>
  )
}

const configuration = {
  iceServers: [{ urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }],
  iceCandidatePoolSize: 10,
}

function findVideoTransceiver(peer) {
  const videoTransceivers = peer
    .getTransceivers()
    .filter((oneTransceiver) => oneTransceiver.receiver.track.kind === 'video' && !oneTransceiver.stopped)
  return videoTransceivers.find((oneTransceiver) => oneTransceiver.mid !== null) || videoTransceivers[0]
}

function VideoRoomPage({ user }) {
  const classId = useLocation().state?.classId
  const back = classId ? '/classes/' + classId : '/classes'
  const { roomId } = useParams()
  const navigate = useNavigate()

  const [localStream, setLocalStream] = useState(null)
  const [remoteUsers, setRemoteUsers] = useState([])
  const [room, setRoom] = useState(null)
  const [panel, setPanel] = useState('')
  const [unread, setUnread] = useState(0)
  const [retryAllowed, setRetryAllowed] = useState(false)
  const [full, setFull] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const root = useRef(null)
  const flags = useRef({})
  const [error, setError] = useState('')
  const [micOn, setMicOn] = useState(false)
  const [cameraOn, setCameraOn] = useState(false)
  const [mediaMode, setMediaMode] = useState(null)
  const [mediaNotice, setMediaNotice] = useState('')
  const [socket, setSocket] = useState(null)
  const [joined, setJoined] = useState(false)
  const [screenStream, setScreenStream] = useState(null)

  const socketRef = useRef(null)
  const streamRef = useRef(null)
  const peersRef = useRef({})
  const waitingCandidatesRef = useRef({})
  const screenTrackRef = useRef(null)

  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  // Keep presentation metadata out of signaling and separate from track replacement.
  useEffect(() => {
    flags.current = { mic: micOn, camera: cameraOn, sharing: !!screenStream }
    for (const peer of Object.values(peersRef.current)) {
      const channel = peer.stateChannel
      if (channel?.readyState === 'open') channel.send(JSON.stringify(flags.current))
    }
  }, [micOn, cameraOn, screenStream])

  function attachState(peer, id, channel) {
    if (channel.label !== 'media-state') return
    peer.stateChannel = channel
    channel.onopen = () => channel.send(JSON.stringify(flags.current))
    channel.onmessage = ({ data }) => {
      if (peersRef.current[id] !== peer || typeof data !== 'string' || data.length > 128) return
      try {
        const { mic, camera, sharing } = JSON.parse(data)
        if ([mic, camera, sharing].every((v) => typeof v === 'boolean')) {
          setRemoteUsers((users) =>
            users.map((u) => (u.socketId === id ? { ...u, mic, camera, sharing } : u)),
          )
        }
      } catch {
        /* Ignore invalid metadata from an incompatible peer. */
      }
    }
  }

  function createPeer(socketId, otherUser) {
    const peer = new RTCPeerConnection(configuration)

    const remote = { socketId, username: otherUser.username, role: otherUser.role, stream: new MediaStream() }
    setRemoteUsers((users) => [...users.filter((u) => u.socketId !== socketId), remote])
    peer.ondatachannel = ({ channel }) => attachState(peer, socketId, channel)
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === 'failed') setMediaNotice('A participant lost their media connection.')
    }
    addCallMedia(peer, streamRef.current)

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('calling', { type: 'candidate', to: socketId, candidate: event.candidate })
      }
    }

    function showTrack(track, isShown) {
      if (peersRef.current[socketId] !== peer) return
      setRemoteUsers((users) =>
        users.map((u) => {
          if (u.socketId !== socketId) return u
          const other = u.stream.getTracks().filter((t) => t.kind !== track.kind)
          return { ...u, stream: new MediaStream(isShown ? [...other, track] : other) }
        }),
      )
    }

    peer.ontrack = (event) => {
      const track = event.track
      if (track.kind === 'video') {
        track.onmute = () => showTrack(track, false)
        track.onunmute = () => showTrack(track, true)
      }
      showTrack(track, !track.muted || track.kind === 'audio')
    }

    peersRef.current[socketId] = peer
    return peer
  }

  function removePeer(socketId) {
    if (peersRef.current[socketId]) {
      peersRef.current[socketId].close()
      delete peersRef.current[socketId]
    }
    delete waitingCandidatesRef.current[socketId]
    setRemoteUsers((prev) => prev.filter((oneUser) => oneUser.socketId !== socketId))
  }

  async function addWaitingCandidates(socketId) {
    const waitingCandidates = waitingCandidatesRef.current[socketId] || []
    delete waitingCandidatesRef.current[socketId]
    for (const candidate of waitingCandidates) {
      await peersRef.current[socketId].addIceCandidate(candidate)
    }
  }

  async function sendScreenIfSharing(peer) {
    if (!screenTrackRef.current) return
    const transceiver = findVideoTransceiver(peer)
    if (!transceiver) return
    transceiver.direction = 'sendrecv'
    await transceiver.sender.replaceTrack(screenTrackRef.current)
  }

  async function sendVideoTrack(socketId, peer, track) {
    const transceiver = findVideoTransceiver(peer)
    if (!transceiver) return
    await transceiver.sender.replaceTrack(track)
    const direction = track ? 'sendrecv' : 'recvonly'
    if (transceiver.direction === direction) return
    transceiver.direction = direction
    const offer = await peer.createOffer()
    await peer.setLocalDescription(offer)
    socketRef.current.emit('calling', { type: 'offer', to: socketId, sdp: offer.sdp })
  }

  async function makeCall(other) {
    const peer = createPeer(other.socketId, other)
    if (peer.createDataChannel) attachState(peer, other.socketId, peer.createDataChannel('media-state'))
    await sendScreenIfSharing(peer)
    const offer = await peer.createOffer()
    await peer.setLocalDescription(offer)
    socketRef.current.emit('calling', { type: 'offer', to: other.socketId, sdp: offer.sdp })
  }

  async function handleOffer(message) {
    const peer = peersRef.current[message.from] || createPeer(message.from, message.user)
    await peer.setRemoteDescription({ type: 'offer', sdp: message.sdp })
    await addWaitingCandidates(message.from)
    await sendScreenIfSharing(peer)
    const answer = await peer.createAnswer()
    await peer.setLocalDescription(answer)
    socketRef.current.emit('calling', { type: 'answer', to: message.from, sdp: answer.sdp })
  }

  async function handleAnswer(message) {
    const peer = peersRef.current[message.from]
    if (!peer) return
    await peer.setRemoteDescription({ type: 'answer', sdp: message.sdp })
    await addWaitingCandidates(message.from)
  }

  async function handleCandidate(message) {
    const peer = peersRef.current[message.from]
    if (peer && peer.remoteDescription) {
      await peer.addIceCandidate(message.candidate)
    } else {
      waitingCandidatesRef.current[message.from] = [
        ...(waitingCandidatesRef.current[message.from] || []),
        message.candidate,
      ]
    }
  }

  useEffect(() => {
    if (!mediaMode) return
    let leftPage = false

    function startCall() {
      const { stream } = mediaMode
      streamRef.current = stream
      setLocalStream(stream)
      setMicOn(!!stream.getAudioTracks().length)
      setCameraOn(!!stream.getVideoTracks().length)
      stream.getTracks().forEach((track) => {
        track.onended = () => {
          if (leftPage) return
          if (track.kind === 'audio') setMicOn(false)
          else setCameraOn(false)
          setMediaNotice('A device disconnected. You can keep listening and chatting.')
        }
      })
      const socket = connectSocket()
      socketRef.current = socket
      setSocket(socket)

      socket.on('connect_error', () =>
        setError(
          socket.active
            ? 'Unable to reach the call server. Reconnecting…'
            : 'Unable to connect. Leave and sign in again.',
        ),
      )
      socket.on('disconnect', () => {
        if (!leftPage) {
          setJoined(false)
          setError(
            socket.active ? 'Connection lost. Reconnecting…' : 'Disconnected. Leave and rejoin the class.',
          )
        }
      })

      socket.on('calling', async (message) => {
        try {
          if (message.type === 'offer') await handleOffer(message)
          if (message.type === 'answer') await handleAnswer(message)
          if (message.type === 'candidate') await handleCandidate(message)
        } catch {
          setMediaNotice('A media connection failed. Check your connection and rejoin if needed.')
        }
      })

      socket.on('user-left', ({ socketId }) => removePeer(socketId))

      socket.on('call-ended', () => {
        toast('The instructor ended the class.')
        navigate(back)
      })

      socket.on('connect', () => {
        Object.values(peersRef.current).forEach((peer) => peer.close())
        peersRef.current = {}
        waitingCandidatesRef.current = {}
        setRemoteUsers([])
        socket.emit('join-room', { roomId }, async (response) => {
          if (leftPage) return
          if (response.message) {
            setRetryAllowed(true)
            setError(response.message)
            return
          }
          setRetryAllowed(false)
          setRoom(response.room)
          setError('')
          setJoined(true)
          for (const other of response.others) {
            if (leftPage || !socket.connected) break
            try {
              await makeCall(other)
            } catch {
              setMediaNotice('A media connection failed. Check your connection and rejoin if needed.')
            }
          }
        })
      })
    }

    startCall()

    return () => {
      leftPage = true
      if (screenTrackRef.current) screenTrackRef.current.stop()
      screenTrackRef.current = null
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      Object.values(peersRef.current).forEach((peer) => peer.close())
      peersRef.current = {}
      waitingCandidatesRef.current = {}
      socketRef.current?.removeAllListeners()
      socketRef.current?.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, mediaMode, back])

  function handleToggleMic() {
    streamRef.current.getAudioTracks().forEach((track) => (track.enabled = !micOn))
    setMicOn(!micOn)
  }

  function handleToggleCamera() {
    streamRef.current.getVideoTracks().forEach((track) => (track.enabled = !cameraOn))
    setCameraOn(!cameraOn)
  }

  async function stopScreenShare() {
    const screenTrack = screenTrackRef.current
    if (!screenTrack) return
    screenTrackRef.current = null
    screenTrack.stop()
    setScreenStream(null)
    const cameraTrack = streamRef.current?.getVideoTracks()[0] || null
    for (const [socketId, peer] of Object.entries(peersRef.current)) {
      try {
        await sendVideoTrack(socketId, peer, cameraTrack)
      } catch {
        setMediaNotice('Unable to update video for a participant. Try sharing again.')
      }
    }
  }

  async function handleShareScreen() {
    if (screenTrackRef.current) return stopScreenShare()

    if (choosing) return
    const source = streamRef.current
    setChoosing(true)
    setMediaNotice('')
    let displayStream
    try {
      displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
    } catch {
      setMediaNotice('Screen sharing was cancelled or is not allowed in this browser.')
      return
    } finally {
      setChoosing(false)
    }
    if (streamRef.current !== source) {
      displayStream.getTracks().forEach((t) => t.stop())
      return
    }

    const screenTrack = displayStream.getVideoTracks()[0]
    screenTrack.onended = () => stopScreenShare()
    screenTrackRef.current = screenTrack
    setScreenStream(displayStream)
    for (const [socketId, peer] of Object.entries(peersRef.current)) {
      try {
        await sendVideoTrack(socketId, peer, screenTrack)
      } catch {
        setMediaNotice('Unable to update video for a participant. Try sharing again.')
      }
    }
  }

  if (!mediaMode) return <PreJoin user={user} roomId={roomId} back={back} join={setMediaMode} />

  const info = room || mediaMode.room
  const host = !!room && user.role === 'instructor' && info?.instructorName === user.username
  const count = remoteUsers.length + 1
  const presenter = screenStream ? 'local' : remoteUsers.find((u) => u.sharing)?.socketId
  const cols = Math.ceil(Math.sqrt(count))
  const micLabel = !localStream?.getAudioTracks().some((t) => t.readyState === 'live')
    ? 'No microphone'
    : micOn
      ? 'Mute'
      : 'Unmute'
  const cameraLabel = !localStream?.getVideoTracks().some((t) => t.readyState === 'live')
    ? 'No camera'
    : cameraOn
      ? 'Turn off camera'
      : 'Turn on camera'
  function toggle(name) {
    if (name === 'chat') setUnread(0)
    setPanel(panel === name ? '' : name)
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href)
      toast.success('Class link copied')
    } catch {
      setMediaNotice('Copy the meeting link from your address bar to invite your class.')
    }
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await root.current.requestFullscreen()
    } catch {
      setMediaNotice('Fullscreen is unavailable.')
    }
  }

  return (
    <main
      ref={root}
      className="meeting"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setPanel('')
      }}
    >
      <header>
        <span className={joined ? 'live-dot' : ''}>{joined ? 'Live' : error ? 'Offline' : 'Joining…'}</span>
        <h1>{info?.title || 'Video class'}</h1>
        {joined && <Elapsed since={info?.createdAt} />}
        <Control icon={Copy} label="Copy class link" onClick={copyLink}>
          <code dir="ltr" title={roomId}>
            {roomId}
          </code>
        </Control>
        {document.fullscreenEnabled && (
          <Control
            icon={full ? Minimize2 : Maximize2}
            label={full ? 'Exit fullscreen' : 'Fullscreen'}
            onClick={fullscreen}
          />
        )}
      </header>
      {(error || mediaNotice) && (
        <div className="meeting-notice" role="status">
          {error || mediaNotice}
          {retryAllowed && (
            <button
              onClick={() => {
                setRetryAllowed(false)
                setError('')
                socket.disconnect().connect()
              }}
            >
              Retry joining
            </button>
          )}
          {!error && <Control icon={X} label="Dismiss" onClick={() => setMediaNotice('')} />}
        </div>
      )}
      <div className="meeting-body">
        <div
          className={'stage' + (presenter ? ' sharing' : '')}
          style={{
            '--cols': cols,
            '--rows': Math.ceil(count / cols),
            '--people': presenter && !screenStream ? count - 1 : count,
          }}
        >
          {screenStream && (
            <VideoTile
              key="share"
              stream={screenStream}
              muted
              name="You’re sharing your screen"
              presenting
              camera
            />
          )}
          <VideoTile
            key="me"
            stream={localStream}
            camera={cameraOn}
            mic={micOn}
            muted
            name={user.username + ' (you)'}
            pip={!!presenter}
          />
          {remoteUsers.map((u) => (
            <VideoTile
              key={u.socketId}
              stream={u.stream}
              name={u.username}
              mic={u.mic}
              presenting={presenter === u.socketId}
              pip={!!presenter && presenter !== u.socketId}
              camera={u.sharing || (u.camera !== false && !!u.stream.getVideoTracks().length)}
            />
          ))}
        </div>
        <aside className="meeting-side" hidden={!panel}>
          <header>
            <h2>{panel === 'chat' ? 'Class chat' : 'Participants (' + count + ')'}</h2>
            <Control icon={X} label="Close panel" onClick={() => setPanel('')} />
          </header>
          {panel === 'people' && (
            <ul>
              {[
                { socketId: 'me', username: user.username + ' (you)', role: user.role, mic: micOn },
                ...remoteUsers,
              ].map((u) => (
                <li key={u.socketId}>
                  <span>
                    {u.username} · {u.role}
                  </span>
                  {u.mic === false && <MicOff aria-label="Muted" size={16} />}
                </li>
              ))}
            </ul>
          )}
          <VideoCallChat
            socket={socket}
            joined={joined}
            user={user}
            open={panel === 'chat'}
            onUnread={setUnread}
          />
        </aside>
      </div>
      <footer>
        <Control
          icon={micOn ? Mic : MicOff}
          label={micLabel}
          aria-pressed={micOn}
          onClick={handleToggleMic}
          disabled={micLabel === 'No microphone'}
        />
        <Control
          icon={cameraOn ? Video : VideoOff}
          label={cameraLabel}
          aria-pressed={cameraOn}
          onClick={handleToggleCamera}
          disabled={cameraLabel === 'No camera'}
        />
        {navigator.mediaDevices?.getDisplayMedia && (
          <Control
            icon={screenStream ? MonitorOff : MonitorUp}
            label={screenStream ? 'Stop sharing' : 'Share screen'}
            aria-pressed={!!screenStream}
            onClick={handleShareScreen}
            disabled={!joined || choosing}
          >
            {screenStream && <span>Stop sharing</span>}
          </Control>
        )}
        <Control
          icon={Users}
          label="Participants"
          aria-expanded={panel === 'people'}
          onClick={() => toggle('people')}
        >
          {count}
        </Control>
        <Control
          icon={MessageSquare}
          label="Class chat"
          aria-expanded={panel === 'chat'}
          onClick={() => toggle('chat')}
        >
          {unread > 0 && <b>{unread}</b>}
        </Control>
        <Control
          icon={PhoneOff}
          className="end-call"
          label={host ? 'End class' : 'Leave'}
          onClick={() => (host ? setConfirm(true) : navigate(back))}
        >
          <span>{host ? 'End class' : 'Leave'}</span>
        </Control>
      </footer>
      {confirm && (
        <Dialog title="End class for everyone?" onClose={() => setConfirm(false)}>
          <p>Leaving as the host will disconnect everyone in this class.</p>
          <div className="actions">
            <button onClick={() => setConfirm(false)}>Stay</button>
            <button className="btn-danger" onClick={() => navigate(back)}>
              End class
            </button>
          </div>
        </Dialog>
      )}
    </main>
  )
}

export default VideoRoomPage
