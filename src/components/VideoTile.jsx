import { useEffect, useRef } from 'react'

function VideoTile({ stream, name, muted }) {
  const videoRef = useRef(null)

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream
  }, [stream])

  return (
    <div className='video-tile'>
      <video ref={videoRef} autoPlay playsInline muted={muted} />
      <p>{name}</p>
    </div>
  )
}

export default VideoTile
