import { useEffect, useLayoutEffect, useRef } from 'react'
import { MicOff, MonitorUp } from 'lucide-react'

export default function VideoTile({ stream, name, muted, camera, mic, presenting, preview, pip }) {
  const video = useRef(null)
  const tile = useRef(null)
  const meter = useRef(null)
  const previous = useRef(null)
  // Animate the original tile between the stage and the filmstrip, leaving
  // the playing video and its audio stream intact during the move.
  useLayoutEffect(() => {
    const el = tile.current
    const rect = el.getBoundingClientRect()
    const last = previous.current
    previous.current = { rect, pip }
    if (
      !last ||
      last.pip === pip ||
      !el.animate ||
      !rect.width ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const x = last.rect.left - rect.left + (last.rect.width - rect.width) / 2
    const y = last.rect.top - rect.top + (last.rect.height - rect.height) / 2
    const zoom = Math.min(last.rect.width / rect.width, last.rect.height / rect.height)
    const move = el.animate(
      [{ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')' }, { transform: 'none' }],
      { duration: 300, easing: 'cubic-bezier(.2,0,0,1)' },
    )
    return () => move.cancel()
  }, [pip])
  const track = stream?.getAudioTracks()[0]
  useEffect(() => {
    const element = video.current
    element.srcObject = stream || null
    return () => {
      element.srcObject = null
    }
  }, [stream])
  useEffect(() => {
    if (!track || mic === false || !window.AudioContext || presenting) return
    const host = tile.current
    const bar = meter.current
    let audio
    try {
      audio = new AudioContext()
      const source = audio.createMediaStreamSource(new MediaStream([track]))
      const analyser = audio.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      const samples = new Uint8Array(analyser.fftSize)
      const timer = setInterval(() => {
        if (document.hidden) return
        analyser.getByteTimeDomainData(samples)
        let peak = 0
        for (const v of samples) peak = Math.max(peak, Math.abs(v - 128))
        host.classList.toggle('speaking', peak > 9)
        if (bar) bar.value = Math.min(1, peak / 55)
      }, 120)
      return () => {
        clearInterval(timer)
        host.classList.remove('speaking')
        source.disconnect()
        audio.close().catch(() => {})
      }
    } catch {
      audio?.close().catch(() => {})
    }
  }, [track, mic, presenting])
  return (
    <div ref={tile} className={'media-tile' + (presenting ? ' presenting' : '') + (pip ? ' pip' : '')}>
      <video
        ref={video}
        autoPlay
        playsInline
        muted={!!muted}
        className={!camera ? 'camera-hidden' : muted || pip || mic != null ? 'camera-feed' : ''}
        aria-label={name}
      />
      {!camera && <span className="person-avatar">{name.slice(0, 1).toUpperCase()}</span>}
      <div className="media-caption">
        {mic === false && <MicOff size={16} />}
        {presenting && <MonitorUp size={16} />}
        <bdi>{name}</bdi>
      </div>
      {preview && track && mic && (
        <meter ref={meter} aria-label="Microphone activity" min="0" max="1" value="0" />
      )}
    </div>
  )
}
