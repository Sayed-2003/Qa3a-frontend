import Loading from "../components/Loading"
import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'
import { fetchAnalyticsSummary } from '../services/analyticsService'

function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null)
  const [message, setMessage] = useState('')
  const [formData, setFormData] = useState({ from: '', to: '' })
  const [dateRange, setDateRange] = useState({})

  useEffect(() => {
    async function getAnalytics() {
      try {
        const response = await fetchAnalyticsSummary(dateRange)
        setAnalytics(response)
        setFormData({ from: response.range.from, to: response.range.to })
      } catch (err) {
        setMessage(err.response?.data?.message || 'Could not load analytics')
      }
    }

    getAnalytics()
  }, [dateRange])

  function handleChange(event) {
    setFormData({ ...formData, [event.target.name]: event.target.value })
  }

  function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setDateRange({ from: formData.from, to: formData.to })
  }

  function handleReset() {
    setMessage('')
    setDateRange({})
  }

  if (!analytics) {
    return (
      <div>
        <h1>Analytics</h1>
        {message ? <p>{message}</p> : <Loading />}
      </div>
    )
  }

  const { totals, attendance, noShows } = analytics

  return (
    <div className="analytics">
      <h1>Analytics</h1>

      <form className="toolbar" onSubmit={handleSubmit}>
        <label htmlFor="from">From: </label>
        <input type="date" name="from" id="from" onChange={handleChange} value={formData.from} />
        <label htmlFor="to"> To: </label>
        <input type="date" name="to" id="to" onChange={handleChange} value={formData.to} />
        <button>Show</button>
        <button type="button" onClick={handleReset}>Last 30 days</button>
      </form>

      {message && <p className="error">{message}</p>}

      <p>
        Showing {analytics.range.from} to {analytics.range.to} ({analytics.range.days} days)
      </p>

      <div className="analytics-cards">
        <div className="analytics-card">
          <h3>Bookings</h3>
          <p className="analytics-number">{totals.bookings.total}</p>
          <p>Approved {totals.bookings.approved} | Pending {totals.bookings.pending}</p>
          <p>Rejected {totals.bookings.rejected} | Cancelled {totals.bookings.cancelled}</p>
        </div>
        <div className="analytics-card">
          <h3>Attendance</h3>
          <p className="analytics-number">{attendance.attendedRate}%</p>
          <p>Present {attendance.present} | Late {attendance.late} | Absent {attendance.absent}</p>
        </div>
        <div className="analytics-card">
          <h3>No-shows</h3>
          <p className="analytics-number">{noShows.total}</p>
          <p>Approved bookings nobody checked in to</p>
        </div>
        <div className="analytics-card">
          <h3>Users</h3>
          <p className="analytics-number">{totals.users.total}</p>
          <p>Students {totals.users.student} | Instructors {totals.users.instructor} | Admins {totals.users.admin}</p>
        </div>
        <div className="analytics-card">
          <h3>Classrooms</h3>
          <p className="analytics-number">{totals.classrooms.total}</p>
          <p>Under maintenance {totals.classrooms.maintenance}</p>
        </div>
      </div>

      <h2>Busiest Classrooms</h2>
      {analytics.busiestRooms.length === 0 ? (
        <p>No approved bookings in this range.</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={analytics.busiestRooms}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="bookings" name="Bookings" fill="#4a7bd0" />
            <Bar dataKey="hours" name="Hours booked" fill="#9bbbe8" />
          </BarChart>
        </ResponsiveContainer>
      )}

      <h2>Peak Hours (Bahrain time)</h2>
      {analytics.peakHours.length === 0 ? (
        <p>No approved bookings in this range.</p>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={analytics.peakHours}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="hour" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="bookings" name="Bookings starting" fill="#4a7bd0" />
          </BarChart>
        </ResponsiveContainer>
      )}

      <h2>Busiest Days</h2>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={analytics.peakDays}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="bookings" name="Bookings" fill="#4a7bd0" />
        </BarChart>
      </ResponsiveContainer>

      <h2>Occupancy Rate</h2>
      <p>Hours booked out of {analytics.occupancy[0]?.availableHours ?? 0} open hours per classroom (08:00 - 22:00 every day)</p>
      {analytics.occupancy.length === 0 ? (
        <p>No classrooms yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={analytics.occupancy}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis unit="%" />
            <Tooltip />
            <Bar dataKey="rate" name="Occupancy %" fill="#4a7bd0" />
          </BarChart>
        </ResponsiveContainer>
      )}

      <h2>Recent No-shows</h2>
      {noShows.recent.length === 0 ? (
        <p>No no-shows in this range.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Classroom</th>
              <th>Date</th>
              <th>Time</th>
              <th>Purpose</th>
              <th>Booked by</th>
            </tr>
          </thead>
          <tbody>
            {noShows.recent.map((oneBooking) => (
              <tr key={oneBooking._id}>
                <td>{oneBooking.room}</td>
                <td>{oneBooking.date.slice(0, 10)}</td>
                <td>{oneBooking.startTime} - {oneBooking.endTime}</td>
                <td>{oneBooking.purpose}</td>
                <td>{oneBooking.bookedBy || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default AnalyticsPage
