import { loadPageData } from "../utils/requestControl"
import Loading from "../components/Loading"
import BookingSummary from "../components/BookingSummary"
import { Clock3, Send } from "lucide-react"
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { getAvailability, getClassroom } from "../services/classroomService";
import { commonSlots, timeOptions, weeklyDates } from "../utils/bookingSlots";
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
  const [slotTaken, setSlotTaken] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [refresh, setRefresh] = useState(0);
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

  const { date, repeatWeeks, startTime, endTime } = form;
  const maintenance = classroom?.status === "maintenance";
  const canCheck = date && date >= campusToday() && !maintenance;

  useEffect(() => {
    if (!canCheck) return;
    let active = true;

    async function loadSlots() {
      try {
        const dates = weeklyDates(date, Number(repeatWeeks));
        const days = await Promise.all(dates.map((day) => getAvailability(id, day)));
        const slots = commonSlots(days.map((day) => day.freeSlots));
        if (active) setAvailability({ id, slots });
      } catch {
        if (active) setAvailability({ id, slots: [], failed: true });
      }
    }

    loadSlots();
    return () => { active = false; };
  }, [id, date, repeatWeeks, refresh, canCheck]);

  const result = canCheck && availability?.id === id ? availability : null;
  const now = campusNow().getTime();
  const slots = result?.slots || [];
  const starts = slots.flatMap((slot) => timeOptions(slot).slice(0, -1))
    .filter((time) => campusTimestamp(date, time) > now);
  const selected = slots.find((slot) => slot.startTime <= startTime && startTime < slot.endTime);
  const ends = selected && starts.includes(startTime)
    ? timeOptions(selected).filter((time) => time > startTime)
    : [];

  function refreshSlots() {
    setAvailability(null);
    setRefresh((count) => count + 1);
    setForm((current) => ({ ...current, startTime: "", endTime: "" }));
  }

  function handleChange(event) {
    const { name, value } = event.target;
    const next = { ...form, [name]: value };
    if (name === "date" || name === "repeatWeeks") {
      setAvailability(null);
      next.startTime = "";
      next.endTime = "";
    }
    if (name === "startTime") next.endTime = "";
    setForm(next);
    setSlotTaken(null);
    setError("");
  }

  async function handleJoinWaitlist() {
    setError("")
    setSaving(true)

    try {
      const createdEntry = await createNewWaitlistEntry({
        classroom: id,
        date: form.date,
        startTime: slotTaken.startTime,
        endTime: slotTaken.endTime,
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
    if (saving || !ends.includes(endTime)) return;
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
      if (err?.response?.status === 409) {
        if (err.response.data?.conflict && repeatWeeks === "1") {
          setSlotTaken({ startTime, endTime });
        }
        refreshSlots();
      }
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
          {slotTaken.startTime} – {slotTaken.endTime} is taken.{" "}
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
              disabled={saving || maintenance}
              min={campusToday()}
              value={form.date}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="startTime">Start time</label>
            <select
              id="startTime"
              name="startTime"
              disabled={saving || !starts.length}
              value={starts.includes(startTime) ? startTime : ""}
              onChange={handleChange}
              required
            >
              <option value="">Select start time</option>
              {starts.map((time) => <option key={time}>{time}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="endTime">End time</label>
            <select
              id="endTime"
              name="endTime"
              disabled={saving || !ends.length}
              value={ends.includes(endTime) ? endTime : ""}
              onChange={handleChange}
              required
            >
              <option value="">Select end time</option>
              {ends.map((time) => <option key={time}>{time}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="purpose">Purpose</label>
            <input
              type="text"
              id="purpose"
              placeholder="e.g. Project workshop"
              name="purpose"
              disabled={saving || maintenance}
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
              disabled={saving || maintenance}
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
              disabled={saving || maintenance}
              value={form.repeatWeeks}
              onChange={handleChange}
            >
              <option value="1">Does not repeat</option>
              {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((weeks) => (
                <option key={weeks} value={weeks}>Every week for {weeks} weeks</option>
              ))}
            </select>
          </div>

          {maintenance && <p>This classroom is under maintenance.</p>}
          {canCheck && !result && <p role="status">Checking availability...</p>}
          {result?.failed && (
            <p role="alert">
              Could not check availability.{" "}
              <button type="button" onClick={refreshSlots}>Retry</button>
            </p>
          )}
          {result && !result.failed && !starts.length && (
            <p role="status">
              {repeatWeeks === "1" ? "No available times on this date." : "No times available across all selected weeks."}
            </p>
          )}
          <button type="submit" disabled={saving || maintenance || !ends.includes(endTime)}>
            <Send size={17} /> {saving ? "Submitting..." : "Submit booking"}
          </button>
        </form>
        <BookingSummary room={classroom} form={form} />
      </div>
    </main>
  );
}

export default BookClassroomPage;
