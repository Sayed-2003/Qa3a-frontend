import { useEffect } from "react"
import { Link, useLocation } from "react-router"
import { ArrowRight, CalendarDays, CircleCheckBig, GraduationCap, ScanLine, Search } from "lucide-react"
import { getUserFromToken } from "../services/authService"

const steps = [
  { Icon: Search, title: "Find a classroom", detail: "Filter rooms by building, capacity, and the equipment you need." },
  { Icon: CalendarDays, title: "Choose a time", detail: "Check live availability from 08:00 to 22:00 daily, Bahrain time." },
  { Icon: CircleCheckBig, title: "Request your booking", detail: "Submit your request and track its approval in My Bookings." },
]

export default function Homepage({ user = getUserFromToken() }) {
  const location = useLocation()
  useEffect(() => {
    if (location.hash === "#how-it-works") document.getElementById("how-it-works").scrollIntoView()
    else window.scrollTo(0, 0)
  }, [location])

  return (
    <main className="campus">
      <section className="welcome">
        <div>
          <div className="campus-label"><GraduationCap size={21} /> Campus room booking</div>
          <h1>Find your room.<br /><em>Book your time.</em></h1>
          <p>Explore classrooms, check live availability, and reserve a space for your next lecture, workshop, or study session.</p>
          <div className="campus-actions">
            <Link to="/classrooms" className="btn btn-primary">Browse Classrooms <ArrowRight size={19} /></Link>
            {user?.role === "admin" ? (
              <Link to="/admin/bookings" className="btn">Booking Approvals</Link>
            ) : user ? (
              <Link to="/my-bookings" className="btn">My Bookings</Link>
            ) : (
              <Link to="/sign-in" className="btn">Sign in</Link>
            )}
          </div>
        </div>
        <div className="campus-scene" aria-hidden="true">
          <img src="/classroom.png" fetchPriority="high" alt="" />
          <span><CalendarDays size={21} /> Live availability</span>
          <span><ScanLine size={21} /> QR check-in</span>
        </div>
      </section>
      <section id="how-it-works">
        <h2>How it works</h2>
        <ol>
          {steps.map(({ Icon, title, detail }, index) => (
            <li key={title}>
              <div><Icon size={25} /><span>0{index + 1}</span></div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
