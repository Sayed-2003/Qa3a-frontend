import { Link } from "react-router";
import { getUserFromToken } from "../services/authService";

function Homepage({ user = getUserFromToken() }) {
  return (
    <main className="home">
      <section className="hero">
        <div>
          <span className="hero-eyebrow">Smart classroom booking</span>
          <h1><span className="text-gradient">Qa3a</span> — Classroom Booking System</h1>
          <p className="hero-lead">
            Browse available classrooms, check real-time schedules, and reserve
            rooms for lectures, workshops, and study sessions.
          </p>

          <div className="hero-actions">
            <Link to="/classrooms" className="btn btn-primary">Browse Classrooms</Link>{" "}
            {user?.role === "admin" ? (
              <Link to="/admin/bookings" className="btn">Booking Approvals</Link>
            ) : user ? (
              <Link to="/my-bookings" className="btn">My Bookings</Link>
            ) : (
              <>
                <Link to="/sign-in" className="btn">Sign In</Link>{" "}
                <Link to="/sign-up" className="btn">Sign Up</Link>
              </>
            )}
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section>

      <section className="features">
        <h2>How It Works</h2>
        <ul className="feature-list">
          <li>Explore classrooms by building, capacity, and equipment.</li>
          <li>Check daily availability between 08:00 and 22:00 (Bahrain time).</li>
          <li>Submit a booking request and track approval status.</li>
        </ul>
      </section>
    </main>
  );
}

export default Homepage;
