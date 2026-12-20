import { loadPageData } from "../utils/requestControl"
import Loading from "../components/Loading"
import BookingSummary from "../components/BookingSummary"
import { Clock3, Send } from "lucide-react"
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { getClassroom } from "../services/classroomService";
import { createBooking } from "../services/bookingService";
import { createNewWaitlistEntry } from "../services/waitlistService"
import toast from "react-hot-toast"
import { TIME_ZONE_LABEL, campusNow, campusToday, campusTimestamp } from "../utils/campusTime"

function validateBooking({ date, startTime, endTime, purpose }) {
  const start = campusTimestamp(date, startTime)
  if (!Number.isFinite(start) || start <= campusNow().getTime()) {
    return `Choose a future date and start time (${TIME_ZONE_LABEL}).`
  }
  if (endTime <= startTime) return "End time must be after start time.";
  if (!purpose.trim()) return "Enter a booking purpose.";
  return "";
}

function BookClassroomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [classroom, setClassroom] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [slotTaken, setSlotTaken] = useState(false)
  const [form, setForm] = useState({
    date: "",
    startTime: "",
    endTime: "",
    purpose: "",
    attendees: "",
    repeatWeeks: "1",
  });

  useEffect(() => {
    return loadPageData(() => getClassroom(id), {
      onData: setClassroom,
      setError,
      fallback: "Unable to load classroom.",
    })
  }, [id])

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setSlotTaken(false)
  }

  async function handleJoinWaitlist() {
    setError("")
    setSaving(true)

    try {
      const createdEntry = await createNewWaitlistEntry({
        classroom: id,
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        purpose: form.purpose.trim(),
        attendees: Number(form.attendees),
      })
      toast.success(`You are number ${createdEntry.position} on the waitlist. We will book it for you if it frees up.`)
      navigate("/my-bookings")
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to join the waitlist.")
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const message = validateBooking(form);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    setSaving(true);

    try {
      await createBooking({
        classroom: id,
        ...form,
        purpose: form.purpose.trim(),
        attendees: Number(form.attendees),
        repeatWeeks: Number(form.repeatWeeks),
      });
      const weeksText = Number(form.repeatWeeks) > 1 ? ` for ${form.repeatWeeks} weeks` : ""
      toast.success(`Booking request sent${weeksText}. Wait for the admin to approve it.`)
      navigate("/my-bookings");
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to create booking.");
      setSlotTaken(err?.response?.status === 409 && Boolean(err?.response?.data?.conflict) && form.repeatWeeks === "1")
    } finally {
      setSaving(false);
    }
  }

  if (!classroom) {
    return (
      <main>
        {error ? <p className="error">{error}</p> : <Loading />}
      </main>
    );
  }

  return (
    <main className="booking-page">
      <Link to={`/classrooms/${id}`}>Back to classroom</Link>
      <h1>Book {classroom.name}</h1>
      <p><Clock3 size={17} /> Booking hours: 08:00–22:00 ({TIME_ZONE_LABEL}).</p>

      {error && <p className="error">{error}</p>}
      {slotTaken && (
        <p>
          This time is taken.{" "}
          <button type="button" disabled={saving} onClick={handleJoinWaitlist}>
            Join the waitlist
          </button>
        </p>
      )}

      <div className="booking-layout">
        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="date">Date</label>
            <input
              type="date"
              id="date"
              name="date"
              min={campusToday()}
              value={form.date}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="startTime">Start time</label>
            <input
              type="time"
              id="startTime"
              name="startTime"
              min="08:00"
              max="21:59"
              value={form.startTime}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="endTime">End time</label>
            <input
              type="time"
              id="endTime"
              name="endTime"
              min="08:00"
              max="22:00"
              value={form.endTime}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="purpose">Purpose</label>
            <input
              type="text"
              id="purpose"
              placeholder="e.g. Project workshop"
              name="purpose"
              value={form.purpose}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="attendees">Attendees</label>
            <input
              type="number"
              id="attendees"
              placeholder={`Up to ${classroom.capacity}`}
              name="attendees"
              min="1"
              max={classroom.capacity}
              value={form.attendees}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="repeatWeeks">Repeat</label>
            <select
              id="repeatWeeks"
              name="repeatWeeks"
              value={form.repeatWeeks}
              onChange={handleChange}
            >
              <option value="1">Does not repeat</option>
              {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((weeks) => (
                <option key={weeks} value={weeks}>Every week for {weeks} weeks</option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={saving || classroom.status === "maintenance"}>
            <Send size={17} /> {saving ? "Submitting..." : "Submit booking"}
          </button>
        </form>
        <BookingSummary room={classroom} form={form} />
      </div>
    </main>
  );
}

export default BookClassroomPage;
