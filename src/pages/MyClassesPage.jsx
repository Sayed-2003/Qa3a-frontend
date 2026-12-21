import { Link } from "react-router"
import { useEffect, useState } from "react"
import { BookOpen, Users } from "lucide-react"
import Loading from "../components/Loading"
import { getMyClasses } from "../services/classService"

function MyClassesPage({ user }) {
  const [classes, setClasses] = useState(null)
  const [error, setError] = useState("")

  useEffect(() => {
    getMyClasses().then(setClasses).catch((err) => {
      setError(err?.response?.data?.message || "Unable to load your classes.")
    })
  }, [])

  if (!classes) return <main>{error ? <p className="error">{error}</p> : <Loading />}</main>

  return (
    <main>
      <h1>My Classes</h1>
      <p className="page-intro">Classes assigned to your account.</p>
      {classes.length === 0 ? (
        <div className="empty-state">You have not been assigned to any classes yet.</div>
      ) : (
        <div className="dashboard-cards">
          {classes.map((oneClass) => (
            <section className="dashboard-card" key={oneClass._id}>
              <span className="stat-icon"><BookOpen size={20} /></span>
              <h3>{oneClass.code}</h3>
              <p className="dashboard-number">{oneClass.name}</p>
              <p>Instructor: {oneClass.instructor?.username || "-"}</p>
              {user.role !== "student" && (
                <p><Users size={15} /> {oneClass.students?.length || 0} students enrolled</p>
              )}
              {user.role !== "admin" && (
                <Link className="btn btn-primary" to={`/classes/${oneClass._id}`}>Open class</Link>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  )
}

export default MyClassesPage
