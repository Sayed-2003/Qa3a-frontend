import { useEffect, useState } from "react";
import { cancelBooking, getMyBookings } from "../services/bookingService";

function MyBookingsPage() {
  const [bookings, setBookings] = useState({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  async function loadBookings() {
    try {
      setError("");
      setBookings(await getMyBookings());
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to load bookings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function handleCancel(id) {
    try {
      setCancellingId(id);
      setError("");
      await cancelBooking(id);
      await loadBookings();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  }

  function renderBookings(items) {
    if (items.length === 0) return <p>No bookings found.</p>;

    return (
      <table>
        <thead>
          <tr>
            <th>Classroom</th>
            <th>Date</th>
            <th>Time</th>
            <th>Purpose</th>
            <th>Attendees</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((booking) => (
            <tr key={booking._id}>
              <td>{booking.classroom?.name || "-"}</td>
              <td>{new Date(booking.date).toLocaleDateString()}</td>
              <td>{booking.startTime} - {booking.endTime}</td>
              <td>{booking.purpose}</td>
              <td>{booking.attendees}</td>
              <td>{booking.status}</td>
              <td>
                {!['cancelled', 'rejected'].includes(booking.status) && (
                  <button
                    type="button"
                    disabled={cancellingId === booking._id}
                    onClick={() => handleCancel(booking._id)}
                  >
                    {cancellingId === booking._id ? "Cancelling..." : "Cancel"}
                  </button>
                )}
              </td>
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
          {renderBookings(bookings.upcoming || [])}

          <h2>Past bookings</h2>
          {renderBookings(bookings.past || [])}
        </>
      )}
    </main>
  );
}

export default MyBookingsPage;
