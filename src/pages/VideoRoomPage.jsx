import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router'
import { connectSocket } from '../services/callService'
import VideoTile from '../components/VideoTile'
import VideoCallChat from '../components/VideoCallChat'
import { acquireCallMedia, addCallMedia } from '../utils/callMedia'

const configuration = {
  iceServers: [
    { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
  ],
  iceCandidatePoolSize: 10,
}

function findVideoTransceiver(peer) {
  const videoTransceivers = peer.getTransceivers().filter((oneTransceiver) => oneTransceiver.receiver.track.kind === 'video' && !oneTransceiver.stopped)
  return videoTransceivers.find((oneTransceiver) => oneTransceiver.mid !== null) || videoTransceivers[0]
}

function VideoRoomPage({ user }) {
  const classId = useLocation().state?.classId
  const back = classId ? `/classes/${classId}` : '/classes'
  const { roomId } = useParams()
  const navigate = useNavigate()

  const [localStream, setLocalStream] = useState(null)
  const [remoteUsers, setRemoteUsers] = useState([])
  const [roomTitle, setRoomTitle] = useState('')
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

  function createPeer(socketId, otherUser) {
    const peer = new RTCPeerConnection(configuration)

    addCallMedia(peer, streamRef.current)

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current.emit('calling', { type: 'candidate', to: socketId, candidate: event.candidate })
      }
    }

    function showTrack(track, isShown) {
      setRemoteUsers((prev) => {
        const foundUser = prev.find((oneUser) => oneUser.socketId === socketId)
        const otherTracks = foundUser ? foundUser.stream.getTracks().filter((oneTrack) => oneTrack.kind !== track.kind) : []
        const stream = new MediaStream(isShown ? [...otherTracks, track] : otherTracks)
        return [
          ...prev.filter((oneUser) => oneUser.socketId !== socketId),
          { socketId, username: otherUser.username, role: otherUser.role, stream },
        ]
      })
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
      waitingCandidatesRef.current[message.from] = [...(waitingCandidatesRef.current[message.from] || []), message.candidate]
    }
  }

  useEffect(() => {
    if (!mediaMode) return
    let leftPage = false

    async function startCall() {
      const { stream, unavailable } = await acquireCallMedia({
        mode: mediaMode,
        mediaDevices: navigator.mediaDevices,
        createStream: () => new MediaStream(),
        isCancelled: () => leftPage,
        onStream: (pendingStream) => { streamRef.current = pendingStream },
      })
      if (leftPage) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      setLocalStream(stream)
      setMicOn(stream.getAudioTracks().length > 0)
      setCameraOn(stream.getVideoTracks().length > 0)
      if (unavailable.length) {
        const devices = unavailable.map((kind) => kind === 'video' ? 'Camera' : 'Microphone').join(' and ')
        setMediaNotice(`${devices} unavailable. You can still listen, watch and chat.`)
      } else if (mediaMode === 'none') {
        setMediaNotice('Joined without a camera or microphone. You can still listen, watch and chat.')
      }

      const socket = connectSocket()
      socketRef.current = socket
      setSocket(socket)

      socket.on('connect_error', () => setError('Could not connect to the call server, try to sign in again.'))
      socket.on('disconnect', () => {
        if (!leftPage) setJoined(false)
      })

      socket.on('calling', async (message) => {
        try {
          if (message.type === 'offer') await handleOffer(message)
          if (message.type === 'answer') await handleAnswer(message)
          if (message.type === 'candidate') await handleCandidate(message)
        } catch (err) {
          console.log(err)
        }
      })

      socket.on('user-left', ({ socketId }) => removePeer(socketId))

      socket.on('call-ended', () => {
        alert('The instructor ended the call.')
        navigate(back)
      })

      socket.on('connect', () => {
        Object.values(peersRef.current).forEach((peer) => peer.close())
        peersRef.current = {}
        waitingCandidatesRef.current = {}
        setRemoteUsers([])
        socket.emit('join-room', { roomId }, async (response) => {
          if (leftPage) return
          if (response.message) return setError(response.message)
          setRoomTitle(response.room.title)
          setJoined(true)
          for (const other of response.others) {
            try {
              await makeCall(other)
            } catch (err) {
              console.log(err)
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
      if (socketRef.current) socketRef.current.disconnect()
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
      } catch (err) {
        console.log(err)
      }
    }
  }

  async function handleShareScreen() {
    if (screenTrackRef.current) return stopScreenShare()

    let displayStream
    try {
      displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
    } catch {
      setMediaNotice('Screen sharing was cancelled or is not allowed in this browser.')
      return
    }

    const screenTrack = displayStream.getVideoTracks()[0]
    screenTrack.onended = () => stopScreenShare()
    screenTrackRef.current = screenTrack
    setScreenStream(displayStream)
    for (const [socketId, peer] of Object.entries(peersRef.current)) {
      try {
        await sendVideoTrack(socketId, peer, screenTrack)
      } catch (err) {
        console.log(err)
      }
    }
  }

  function handleLeave() {
    if (user.role === 'instructor' && !window.confirm('Leaving will end the call for all students. Continue?')) return
    navigate(back)
  }

  if (error) {
    return (
      <div>
        <h1>Video Call</h1>
        <p className='error'>{error}</p>
        <button onClick={() => navigate(back)}>Back to classes</button>
      </div>
    )
  }

  if (!mediaMode) {
    return (
      <main className='center-card'>
        <h1>Join video call</h1>
        <p>Choose how to join. You can listen, watch, and chat even without a camera or microphone.</p>
        <button type='button' onClick={() => setMediaMode('available')}>Join with available devices</button>{' '}
        <button type='button' onClick={() => setMediaMode('none')}>Join without camera or microphone</button>{' '}
        <button type='button' onClick={() => navigate(back)}>Back to classes</button>
      </main>
    )
  }

  return (
    <div>
      <h1>{roomTitle || 'Joining...'}</h1>
      <p>Room code: <code>{roomId}</code></p>
      {mediaNotice && <p role='status'>{mediaNotice}</p>}
      {mediaMode === 'available' && !localStream && (
        <button type='button' onClick={() => setMediaMode('none')}>Continue without camera or microphone</button>
      )}

      <div className='video-call-layout'>
        <div>
          <div className='video-grid'>
            {screenStream && <VideoTile stream={screenStream} name='Your screen (everyone sees this)' muted />}
            {!screenStream && localStream?.getVideoTracks().length > 0 && <VideoTile stream={localStream} name={`${user.username} (you)`} muted />}
            {remoteUsers.map((oneUser) => (
              <VideoTile key={oneUser.socketId} stream={oneUser.stream} name={`${oneUser.username} (${oneUser.role})`} />
            ))}
          </div>

          {remoteUsers.length === 0 && <p>Waiting for others to join...</p>}

          <div className='call-controls'>
            <button onClick={handleToggleMic} disabled={!localStream?.getAudioTracks().length}>{localStream && !localStream.getAudioTracks().length ? 'No microphone' : micOn ? 'Mute' : 'Unmute'}</button>
            <button onClick={handleToggleCamera} disabled={!localStream?.getVideoTracks().length}>{localStream && !localStream.getVideoTracks().length ? 'No camera' : cameraOn ? 'Camera Off' : 'Camera On'}</button>
            {navigator.mediaDevices?.getDisplayMedia && (
              <button onClick={handleShareScreen} disabled={!joined}>{screenStream ? 'Stop sharing' : 'Share screen'}</button>
            )}
            <button className='btn-danger' onClick={handleLeave}>{user.role === 'instructor' ? 'End Call' : 'Leave'}</button>
          </div>
        </div>
        <VideoCallChat socket={socket} joined={joined} user={user} />
      </div>
    </div>
  )
}

export default VideoRoomPage
