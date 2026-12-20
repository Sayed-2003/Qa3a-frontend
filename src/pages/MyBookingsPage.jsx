import { useEffect, useState } from "react";
import { Link } from "react-router"
import { getUserFromToken } from "../services/authService"
import { cancelBooking, getMyBookings } from "../services/bookingService";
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

  useEffect(() => {
    async function loadBookings() {
      try {
        setError("")
        setBookings(await getMyBookings())
      } catch (err) {
        setError(err?.response?.data?.message || "Unable to load bookings.")
      } finally {
        setLoading(false)
      }
    }

    loadBookings()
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

  function renderBookings(items, upcoming = false) {
    if (items.length === 0) return <p>No bookings found.</p>;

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
              <td>{booking.date.slice(0, 10)}</td>
              <td>{booking.startTime} - {booking.endTime}</td>
              <td>{booking.purpose}</td>
              <td>{booking.attendees}</td>
              <td>{booking.status}</td>
              <td>{booking.adminNote || "-"}</td>
              {upcoming && (
                <td>
                  {canCancel(booking) && (
                    <button
                      type="button"
                      disabled={cancellingId !== null}
                      onClick={() => handleCancel(booking)}
                    >
                      {cancellingId === booking._id ? "Cancelling..." : "Cancel"}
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
      <h1>My Bookings</h1>
      {error && <p className="error">{error}</p>}
      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          <h2>Upcoming bookings</h2>
          {renderBookings(bookings.upcoming || [], true)}

          <h2>Past bookings</h2>
          {renderBookings(bookings.past || [])}
        </>
      )}
    </main>
  );
}

export default MyBookingsPage;
