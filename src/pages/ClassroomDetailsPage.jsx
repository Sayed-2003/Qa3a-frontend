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
    async function loadClassroom() {
      try {
        setClassroom(await getClassroom(id));
      } catch (err) {
        setError(err?.response?.data?.message || "Unable to load this classroom.");
      }
    }

    loadClassroom();
  }, [id]);

  function handleBook() {
    if (!user) {
      navigate("/sign-in");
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
        <p>Loading...</p>
      </main>
    );
  }

  const underMaintenance = classroom.status === "maintenance";

  return (
    <main className="classroom-details">
      <Link to="/classrooms">Back to classrooms</Link>
      <h1>{classroom.name}</h1>

      {classroom.image && (
        <img src={classroom.image} alt={`${classroom.name} classroom`} />
      )}

      <p>
        Location: {classroom.building}
        {classroom.floor !== undefined && `, floor ${classroom.floor}`}
      </p>
      <p>Capacity: {classroom.capacity}</p>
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
        Book this classroom
      </button>
      {underMaintenance && <p>This classroom is under maintenance and cannot be booked.</p>}

      <AvailabilityCalendar classroomId={classroom._id} />
    </main>
  );
}

export default ClassroomDetailsPage;