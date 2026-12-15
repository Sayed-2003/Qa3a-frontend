import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import { fetchClassroomQrCode, regenerateClassroomQrCode } from '../services/attendanceService'

function ClassroomQrPage() {
  const [qrData, setQrData] = useState(null)
  const [message, setMessage] = useState('')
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
      setMessage('New QR code made. Print it and replace the old one')
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not make a new QR code')
    }
  }

  function handlePrint() {
    window.print()
  }

  const checkInLink = qrData
    ? `${window.location.origin}/check-in?classroom=${qrData.classroom._id}&code=${qrData.checkInCode}`
    : ''

  return (
    <div className="qr-page">
      <h1>Classroom QR Code</h1>

      {message && <p className="no-print">{message}</p>}

      {qrData ? (
        <div className="qr-poster">
          <h2>{qrData.classroom.name}</h2>
          <p>{qrData.classroom.building}</p>
          <QRCodeSVG value={checkInLink} size={260} />
          <p>Scan to check in to your booking</p>
        </div>
      ) : (
        !message && <p>Loading...</p>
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
