import { Link } from "react-router";
import { getUserFromToken } from "../services/authService";

function Homepage({ user = getUserFromToken() }) {
  return (
    <main>
      <section>
        <h1>Qa3a — Classroom Booking System</h1>
        <p>
          Browse available classrooms, check real-time schedules, and reserve
          rooms for lectures, workshops, and study sessions.
        </p>

        <div>
          <Link to="/classrooms">Browse Classrooms</Link>{" "}
          {user?.role === "admin" ? (
            <Link to="/admin/bookings">Booking Approvals</Link>
          ) : user ? (
            <Link to="/my-bookings">My Bookings</Link>
          ) : (
            <>
              <Link to="/sign-in">Sign In</Link>{" "}
              <Link to="/sign-up">Sign Up</Link>
            </>
          )}
        </div>
      </section>

      <section>
        <h2>How It Works</h2>
        <ul>
          <li>Explore classrooms by building, capacity, and equipment.</li>
          <li>Check daily availability between 08:00 and 22:00 (Bahrain time).</li>
          <li>Submit a booking request and track approval status.</li>
        </ul>
      </section>
    </main>
  );
}

export default Homepage;
