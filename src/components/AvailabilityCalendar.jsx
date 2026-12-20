import { useEffect, useState } from "react";
import { getAvailability } from "../services/classroomService";
import { TIME_ZONE_LABEL, campusToday } from "../utils/campusTime"

function AvailabilityCalendar({ classroomId }) {
  const [date, setDate] = useState(campusToday());
  const [availability, setAvailability] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadAvailability() {
      try {
        const data = await getAvailability(classroomId, date);
        if (!cancelled) setAvailability(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message || "Unable to load availability.",
          );
        }
      }
    }

    loadAvailability();

    return () => {
      cancelled = true;
    };
  }, [classroomId, date]);

  function handleDateChange(event) {
    setError("");
    setDate(event.target.value);
  }

  const loading = !error && (!availability || availability.date !== date);

  return (
    <section className="availability">
      <h2>Availability</h2>
      <label htmlFor="availability-date">Date:</label>
      <input
        type="date"
        id="availability-date"
        value={date}
        onChange={handleDateChange}
      />

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading...</p>}

      {!error && !loading && (
        <div>
          <p>
            Operating hours: {availability.operatingHours.startTime} -{" "}
            {availability.operatingHours.endTime} ({TIME_ZONE_LABEL})
          </p>

          <h3>Free slots</h3>
          {availability.classroom.status === "maintenance" ? (
            <p>This classroom is under maintenance.</p>
          ) : availability.freeSlots.length === 0 ? (
            <p>No free slots on this date.</p>
          ) : (
            <ul className="slot-list slot-list--free">
              {availability.freeSlots.map((slot) => (
                <li key={slot.startTime}>
                  {slot.startTime} - {slot.endTime}
                </li>
              ))}
            </ul>
          )}

          <h3>Booked slots</h3>
          {availability.bookedSlots.length === 0 ? (
            <p>Nothing booked on this date.</p>
          ) : (
            <ul className="slot-list slot-list--booked">
              {availability.bookedSlots.map((slot) => (
                <li key={slot.bookingId}>
                  {slot.startTime} - {slot.endTime} ({slot.status})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

export default AvailabilityCalendar;