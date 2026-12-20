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
    async function loadClassrooms() {
      try {
        setClassrooms(await getClassrooms());
      } catch (err) {
        setError(err?.response?.data?.message || "Unable to load classrooms.");
      } finally {
        setLoading(false);
      }
    }

    loadClassrooms();
  }, []);

  function handleChange(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  function handleEquipmentChange(event) {
    setFilters({
      ...filters,
      equipment: { ...filters.equipment, [event.target.name]: event.target.checked },
    });
  }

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
    <main>
      <h1>Classrooms</h1>

      <form onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="search">Search:</label>
          <input
            type="text"
            id="search"
            name="search"
            placeholder="Name or building"
            value={filters.search}
            onChange={handleChange}
          />
        </div>
        <div>
          <label htmlFor="building">Building:</label>
          <select
            id="building"
            name="building"
            value={filters.building}
            onChange={handleChange}
          >
            <option value="">All</option>
            {buildings.map((building) => (
              <option key={building} value={building}>
                {building}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="minCapacity">Minimum capacity:</label>
          <input
            type="number"
            min="1"
            id="minCapacity"
            name="minCapacity"
            value={filters.minCapacity}
            onChange={handleChange}
          />
        </div>
        <div>
          <label htmlFor="status">Status:</label>
          <select
            id="status"
            name="status"
            value={filters.status}
            onChange={handleChange}
          >
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
        <fieldset>
          <legend>Equipment</legend>
          {EQUIPMENT.map(({ key, label }) => (
            <label key={key}>
              <input
                type="checkbox"
                name={key}
                checked={Boolean(filters.equipment[key])}
                onChange={handleEquipmentChange}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <button type="button" onClick={() => setFilters(emptyFilters)}>
          Clear filters
        </button>
      </form>

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading...</p>}

      {!loading && !error && (
        <>
          <p className="results-count">
            Showing {visibleClassrooms.length} of {classrooms.length} classrooms
          </p>
          {visibleClassrooms.length === 0 ? (
            <p>No classrooms match your search.</p>
          ) : (
            <ul className="classroom-grid">
              {visibleClassrooms.map((room) => (
                <li key={room._id} className="classroom-card">
                  <h2>
                    <Link to={`/classrooms/${room._id}`}>{room.name}</Link>
                  </h2>                  <p>
                    {room.building}
                    {room.floor !== undefined && `, floor ${room.floor}`}
                  </p>
                  <p>Capacity: <strong>{room.capacity}</strong></p>
                  <p>Status: <span className={`badge badge--${room.status}`}>{room.status}</span></p>
                  <p>
                    Equipment:{" "}
                    {EQUIPMENT.filter(({ key }) => room.equipment?.[key])
                      .map(({ label }) => label)
                      .join(", ") || "None"}
                  </p>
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