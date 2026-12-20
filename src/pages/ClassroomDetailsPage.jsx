import RoomCover from "../components/RoomCover"
import { loadPageData } from "../utils/requestControl"
import Loading from "../components/Loading"
import { CalendarPlus, MapPin, Users } from "lucide-react"
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import AvailabilityCalendar from "../components/AvailabilityCalendar";
import { getClassroom } from "../services/classroomService";
import { EQUIPMENT } from "../utils/equipment";

function ClassroomDetailsPage({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [classroom, setClassroom] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    return loadPageData(() => getClassroom(id), {
      onData: setClassroom,
      setError,
      fallback: "Unable to load this classroom.",
    })
  }, [id])

  function handleBook() {
    if (!user) {
      navigate("/sign-in", { state: { from: `/classrooms/${id}` } });
      return;
    }
    navigate(`/classrooms/${id}/book`);
  }

  if (error) {
    return (
      <main>
        <p className="error">{error}</p>
        <Link to="/classrooms">Back to classrooms</Link>
      </main>
    );
  }

  if (!classroom) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  const underMaintenance = classroom.status === "maintenance";

  return (
    <main className="classroom-details">
      <Link to="/classrooms">Back to classrooms</Link>
      <h1>{classroom.name}</h1>

      <RoomCover room={classroom} detail />

      <p>
        <MapPin size={17} /> {classroom.building}
        {classroom.floor !== undefined && `, floor ${classroom.floor}`}
      </p>
      <p><Users size={17} /> {classroom.capacity} seats</p>
      <p>Status: <span className={`badge badge--${classroom.status}`}>{classroom.status}</span></p>
      {classroom.description && <p className="classroom-description">{classroom.description}</p>}

      <h2>Equipment</h2>
      <ul className="equipment-list">
        {EQUIPMENT.map(({ key, label }) => (
          <li key={key} className={classroom.equipment?.[key] ? "is-yes" : "is-no"}>
            {label}: {classroom.equipment?.[key] ? "Yes" : "No"}
          </li>
        ))}
      </ul>

      <button onClick={handleBook} disabled={underMaintenance}>
        <CalendarPlus size={18} /> {user ? "Book this classroom" : "Sign in to book"}
      </button>
      {underMaintenance && <p>This classroom is under maintenance and cannot be booked.</p>}

      <AvailabilityCalendar classroomId={classroom._id} />
    </main>
  );
}

export default ClassroomDetailsPage;