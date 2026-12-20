import Loading from "../components/Loading"
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'
import { fetchClassroomQrCode, regenerateClassroomQrCode } from '../services/attendanceService'

function ClassroomQrPage() {
  const [qrData, setQrData] = useState(null)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const { classroomId } = useParams()

  useEffect(() => {
    async function getQrCode() {
      try {
        const response = await fetchClassroomQrCode(classroomId)
        setQrData(response)
      } catch (err) {
        setMessage(err.response?.data?.message || 'Could not load the QR code')
      }
    }

    getQrCode()
  }, [classroomId])

  async function handleRegenerate() {
    const confirmed = window.confirm('Make a new QR code? The printed one on the door will stop working')
    if (!confirmed) return

    try {
      const response = await regenerateClassroomQrCode(classroomId)
      setQrData(response)
      setCopied(false)
      const message = 'New QR code made. Print it and replace the old one'
      setMessage(message)
      toast.success(message)
    } catch (err) {
      const message = err.response?.data?.message || 'Could not make a new QR code'
      setMessage(message)
      toast.error(message)
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(checkInLink)
      setCopied(true)
      toast.success('Check-in link copied.')
    } catch {
      const message = 'Could not copy the link'
      setMessage(message)
      toast.error(message)
    }
  }

  function handlePrint() {
    window.print()
  }

  const checkInPath = qrData
    ? `/check-in?classroom=${qrData.classroom._id}&code=${qrData.checkInCode}`
    : ''
  const checkInLink = `${window.location.origin}${checkInPath}`

  return (
    <div className="qr-page">
      <h1>Classroom QR Code</h1>

      {message && <p className="no-print">{message}</p>}

      {qrData ? (
        <div className="qr-poster">
          <h2>{qrData.classroom.name}</h2>
          <p>{qrData.classroom.building}</p>
          <QRCodeSVG value={checkInLink} size={260} />
          <p>Scan to check in</p>
          <p className="no-print">
            <Link to={checkInPath}>Or click here</Link>
          </p>
          <button className="no-print" onClick={handleCopy}>Copy link</button>
          {copied && <span className="no-print"> Copied</span>}
        </div>
      ) : (
        !message && <Loading />
      )}

      <div className="no-print">
        <button onClick={handlePrint} disabled={!qrData}>Print</button>
        <button onClick={handleRegenerate} disabled={!qrData}>Regenerate</button>
        <p>
          <Link to="/admin/classrooms">Back to Manage Classrooms</Link>
        </p>
      </div>
    </div>
  )
}

export default ClassroomQrPage
