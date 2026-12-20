import { loadPageData } from "../utils/requestControl"
import Loading from "../components/Loading"
import { useEffect, useState } from "react";
import { Link } from "react-router"
import { getUserFromToken } from "../services/authService"
import { cancelBooking, cancelSeries, getMyBookings } from "../services/bookingService";
import { fetchMyWaitlist, leaveWaitlist } from "../services/waitlistService"
import { TIME_ZONE_LABEL, campusNow, campusTimestamp } from "../utils/campusTime"

function canCancel(booking) {
  const end = campusTimestamp(booking.date, booking.endTime)
  return ["pending", "approved"].includes(booking.status) && end > campusNow().getTime()
}

function MyBookingsPage() {
  const isInstructor = getUserFromToken()?.role === "instructor"
  const [bookings, setBookings] = useState({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0)
  const [waitlist, setWaitlist] = useState([])

  const [waitlistError, setWaitlistError] = useState("")

  useEffect(() => {
    return loadPageData(getMyBookings, {
      onData: setBookings,
      setError,
      setLoading,
      fallback: "Unable to load bookings.",
    })
  }, [refreshCount])

  useEffect(() => {
    return loadPageData(fetchMyWaitlist, {
      onData: setWaitlist,
      setError: setWaitlistError,
      fallback: "Unable to load the waitlist.",
    })
  }, [refreshCount])

  async function handleCancel(booking) {
    if (!canCancel(booking)) {
      setError("This booking can no longer be cancelled.");
      return;
    }
    if (!window.confirm(`Cancel your booking for ${booking.classroom?.name || "this classroom"}?`)) return
    const id = booking._id;
    try {
      setCancellingId(id);
      setError("");
      await cancelBooking(id);
      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  }

  async function handleCancelSeries(booking) {
    if (!window.confirm("Cancel every upcoming week of this weekly booking?")) return

    try {
      setCancellingId(booking._id)
      setError("")
      await cancelSeries(booking.seriesId)
      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to cancel the weekly bookings.")
    } finally {
      setCancellingId(null)
    }
  }

  async function handleLeaveWaitlist(entry) {
    if (!window.confirm(`Leave the waitlist for ${entry.classroom?.name || "this classroom"}?`)) return

    try {
      setCancellingId(entry._id)
      setError("")
      await leaveWaitlist(entry._id)
      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to leave the waitlist.")
    } finally {
      setCancellingId(null)
    }
  }

  function renderBookings(items, upcoming = false) {
    if (items.length === 0) return <div className="empty-state">{upcoming ? "No upcoming bookings." : "No past bookings."}</div>;

    return (
      <table>
        <thead>
          <tr>
            <th>Classroom</th>
            <th>Date</th>
            <th>Time ({TIME_ZONE_LABEL})</th>
            <th>Purpose</th>
            <th>Attendees</th>
            <th>Status</th>
            <th>Admin note</th>
            {upcoming && <th>Action</th>}
            {isInstructor && <th>Class attendance</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((booking) => (
            <tr key={booking._id}>
              <td>{booking.classroom?.name || "-"}</td>
              <td>
                {booking.date.slice(0, 10)}
                {booking.seriesId && <span className="badge badge--weekly">weekly</span>}
              </td>
              <td>{booking.startTime} - {booking.endTime}</td>
              <td>{booking.purpose}</td>
              <td>{booking.attendees}</td>
              <td><span className={`badge badge--${booking.status}`}>{booking.status}</span></td>
              <td>{booking.adminNote || "-"}</td>
              {upcoming && (
                <td>
                  {canCancel(booking) && (
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={cancellingId !== null}
                      onClick={() => handleCancel(booking)}
                    >
                      {cancellingId === booking._id ? "Cancelling..." : "Cancel"}
                    </button>
                  )}
                  {canCancel(booking) && booking.seriesId && (
                    <button
                      type="button"
                      disabled={cancellingId !== null}
                      onClick={() => handleCancelSeries(booking)}
                    >
                      Cancel all weeks
                    </button>
                  )}
                </td>
              )}
              {isInstructor && (
                <td>
                  {booking.status === "approved" ? (
                    <Link to={`/attendance/session/${booking._id}`}>View attendance</Link>
                  ) : (
                    "-"
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <main>
      <header className="workspace-heading">
        <h1>My Bookings</h1>
        <Link to="/classrooms" className="btn btn-primary">Book a classroom</Link>
      </header>
      {(error || waitlistError) && <p className="error">{error || waitlistError}</p>}
      {loading ? (
        <Loading />
      ) : (
        <>
          <h2>Upcoming bookings</h2>
          {renderBookings(bookings.upcoming || [], true)}

          {waitlist.length > 0 && (
            <>
              <h2>My waitlist</h2>
              <table>
                <thead>
                  <tr>
                    <th>Classroom</th>
                    <th>Date</th>
                    <th>Time ({TIME_ZONE_LABEL})</th>
                    <th>Purpose</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {waitlist.map((oneEntry) => (
                    <tr key={oneEntry._id}>
                      <td>{oneEntry.classroom?.name || "-"}</td>
                      <td>{oneEntry.date.slice(0, 10)}</td>
                      <td>{oneEntry.startTime} - {oneEntry.endTime}</td>
                      <td>{oneEntry.purpose}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-danger"
                          disabled={cancellingId !== null}
                          onClick={() => handleLeaveWaitlist(oneEntry)}
                        >
                          {cancellingId === oneEntry._id ? "Leaving..." : "Leave waitlist"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          <h2>Past bookings</h2>
          {renderBookings(bookings.past || [])}
        </>
      )}
    </main>
  );
}

export default MyBookingsPage;
