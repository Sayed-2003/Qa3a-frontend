import { loadPageData } from "../utils/requestControl"
import Loading from "../components/Loading"
import { ArrowUpRight, MapPin, SearchX, Users } from "lucide-react"
import ClassroomFilters from "../components/ClassroomFilters";
import RoomCover from "../components/RoomCover"
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { getClassrooms } from "../services/classroomService";
import { EQUIPMENT } from "../utils/equipment";

const emptyFilters = {
  search: "",
  building: "",
  minCapacity: "",
  status: "",
  equipment: {},
};

function ClassroomsPage() {
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(emptyFilters);

  useEffect(() => {
    return loadPageData(getClassrooms, {
      onData: setClassrooms,
      setError,
      setLoading,
      fallback: "Unable to load classrooms.",
    })
  }, [])

  const buildings = [...new Set(classrooms.map((room) => room.building))].sort();

  const visibleClassrooms = classrooms.filter((room) => {
    const search = filters.search.trim().toLowerCase();
    if (
      search &&
      !room.name.toLowerCase().includes(search) &&
      !room.building.toLowerCase().includes(search)
    ) {
      return false;
    }
    if (filters.building && room.building !== filters.building) return false;
    if (filters.minCapacity && room.capacity < Number(filters.minCapacity)) return false;
    if (filters.status && room.status !== filters.status) return false;
    return EQUIPMENT.every(({ key }) => !filters.equipment[key] || room.equipment?.[key]);
  });

  return (
    <main className="directory">
      <h1>Classrooms</h1>
      <p>Find a room and check its schedule before you book.</p>

      <ClassroomFilters
        filters={filters}
        setFilters={setFilters}
        buildings={buildings}
        onReset={() => setFilters(emptyFilters)}
      >
        {!loading && !error && (
          <p className="results-count" role="status">
            <strong>{visibleClassrooms.length}</strong> of {classrooms.length} classrooms
          </p>
        )}
      </ClassroomFilters>

      {error && <p className="error">{error}</p>}
      {loading && <Loading />}

      {!loading && !error && (
        <>
          {visibleClassrooms.length === 0 ? (
            <div className="empty-state">
              <SearchX size={28} /> No classrooms match these filters.
              <button type="button" onClick={() => setFilters(emptyFilters)}>Show all rooms</button>
            </div>
          ) : (
            <ul className="classroom-grid">
              {visibleClassrooms.map((room) => (
                <li key={room._id} className="classroom-card">
                  <RoomCover room={room} />
                  <h2>
                    <Link to={`/classrooms/${room._id}`}>{room.name}<ArrowUpRight size={20} /></Link>
                  </h2>
                  <p>
                    <MapPin size={16} /> {room.building}
                    {room.floor !== undefined && `, floor ${room.floor}`}
                  </p>
                  <p><Users size={16} /> {room.capacity} seats</p>
                  <div className="equipment-tags">
                    {EQUIPMENT.filter(({ key }) => room.equipment?.[key])
                      .map(({ key, label }) => <span key={key}>{label}</span>)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}

export default ClassroomsPage;