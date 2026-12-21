import { useState, useRef, useEffect } from 'react'
import { ScanLine } from 'lucide-react'
import { useNavigate } from 'react-router'

import { readLink } from '../utils/checkIn'

export default function CheckInScanner() {
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const video = useRef(null)
  const scanner = useRef(null)
  const navigate = useNavigate()

  function release() {
    const current = scanner.current
    if (!current) return
    scanner.current = null
    clearTimeout(current.timer)
    current.stream?.getTracks().forEach((track) => track.stop())
    if (video.current) video.current.srcObject = null
  }
  useEffect(() => release, [])

  async function start() {
    if (scanner.current) return
    setStatus('Waiting for camera permission…')
    setError('')
    const current = {}
    scanner.current = current
    function fail(message) {
      if (scanner.current !== current) return
      release()
      setStatus('')
      setError(message)
    }
    try {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      })
      if (scanner.current !== current) return stream.getTracks().forEach((t) => t.stop())
      current.stream = stream
      video.current.srcObject = stream
      await video.current.play()
      if (scanner.current !== current) return
      setStatus('Center the classroom QR code in the frame.')
      stream.getVideoTracks()[0].onended = () => fail('The camera disconnected. Try again.')
      async function scan() {
        if (scanner.current !== current) return
        try {
          const [symbol] = document.hidden ? [] : await detector.detect(video.current)
          if (scanner.current !== current) return
          if (symbol) {
            const path = readLink(symbol.rawValue)
            if (!path) return fail('This isn’t a Qaa’a classroom code. Try the code on the classroom door.')
            release()
            navigate(path, { replace: true })
            return
          }
          current.timer = setTimeout(scan, 240)
        } catch {
          fail('Unable to scan here. Use your phone’s camera to open the classroom link.')
        }
      }
      scan()
    } catch (err) {
      fail(
        err.name === 'NotAllowedError'
          ? 'Camera access denied. Allow it in browser settings or use your phone’s camera.'
          : 'Camera scanning is unavailable. Use your phone’s camera to open the classroom link.',
      )
    }
  }

  return (
    <>
      <div hidden={!status} className="qr-frame">
        <video ref={video} playsInline muted aria-label="QR scanner" />
      </div>
      {status && <p role="status">{status}</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {status ? (
        <button
          onClick={() => {
            release()
            setStatus('')
          }}
        >
          Stop camera
        </button>
      ) : (
        <button onClick={start}>
          <ScanLine size={18} />
          Scan QR code
        </button>
      )}
    </>
  )
}
