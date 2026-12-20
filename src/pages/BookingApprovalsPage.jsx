import Loading from "../components/Loading"
import { useEffect, useState } from "react";
import {
  approveBooking,
  approveSeries,
  getAllBookings,
  rejectBooking,
} from "../services/bookingService";
import { campusNow, campusTimestamp } from "../utils/campusTime"

function hasEnded(booking) {
  return campusTimestamp(booking.date, booking.endTime) <= campusNow().getTime()
}

function BookingApprovalsPage() {
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0)

  useEffect(() => {
    async function loadBookings() {
      try {
        setLoading(true)
        setError("")
        setBookings(await getAllBookings(status))
      } catch (err) {
        setError(err?.response?.data?.message || "Unable to load bookings.")
      } finally {
        setLoading(false)
      }
    }

    loadBookings()
  }, [status, refreshCount])

  async function handleApproveSeries(booking) {
    const adminNote = window.prompt("Admin note for all weeks:", "")
    if (adminNote === null) return

    try {
      setSavingId(booking._id)
      setError("")
      await approveSeries(booking.seriesId, adminNote)
      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to approve the weekly bookings.")
    } finally {
      setSavingId(null)
    }
  }

  async function handleAction(booking, action) {
    const adminNote = window.prompt("Admin note:", "");
    if (adminNote === null) return;

    try {
      setSavingId(booking._id);
      setError("");

      if (action === "approve") {
        await approveBooking(booking._id, adminNote);
      } else {
        await rejectBooking(booking._id, adminNote);
      }

      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to update booking.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main>
      <h1>Booking Approvals</h1>

      <div className="toolbar">
      <label htmlFor="booking-status">Status:</label>
      <select
        id="booking-status"
        value={status}
        onChange={(event) => setStatus(event.target.value)}
      >
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
        <option value="cancelled">Cancelled</option>
      </select>
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <Loading />}
      {!loading && bookings.length === 0 && <p>No bookings found.</p>}

      {!loading && bookings.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Classroom</th>
              <th>Date</th>
              <th>Time</th>
              <th>Purpose</th>
              <th>Attendees</th>
              <th>Status</th>
              <th>Admin note</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking._id}>
                <td>{booking.user?.username || "-"}</td>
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
                <td>
                  {booking.status === "pending" && hasEnded(booking) && (
                    <>
                      Ended{" "}
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={savingId === booking._id}
                        onClick={() => handleAction(booking, "reject")}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {booking.status === "pending" && !hasEnded(booking) && (
                    <>
                      <button
                        type="button"
                        className="btn-success"
                        disabled={savingId === booking._id}
                        onClick={() => handleAction(booking, "approve")}
                      >
                        Approve
                      </button>
                      {booking.seriesId && (
                        <button
                          type="button"
                          className="btn-success"
                          disabled={savingId === booking._id}
                          onClick={() => handleApproveSeries(booking)}
                        >
                          Approve all weeks
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={savingId === booking._id}
                        onClick={() => handleAction(booking, "reject")}
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

export default BookingApprovalsPage;
