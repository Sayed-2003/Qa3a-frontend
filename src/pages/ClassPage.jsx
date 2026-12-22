import PhotoGallery from "../components/PhotoGallery"
import ClassAttendance from "../components/ClassAttendance"
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import Loading from "../components/Loading"
import api from "../services/api"
import VideoCallsPage from "./VideoCallsPage"

export default function ClassPage({ user }) {
  const { classId } = useParams()
  const [course, setCourse] = useState(null)
  const [error, setError] = useState("")
  const [posting, setPosting] = useState(false)
  const [text, setText] = useState("")
  const path = "/classes/" + classId

  useEffect(() => {
    api.get(path).then(({ data }) => setCourse(data))
      .catch(err => setError(err.response?.data?.message || "Unable to open this class."))
  }, [path])

  async function post(event) {
    event.preventDefault()
    setPosting(true)
    setError("")
    try {
      const { data } = await api.post(path + "/announcements", { text })
      setCourse(current => ({ ...current, announcements: [...current.announcements, data] }))
      setText("")
    } catch (err) {
      setError(err.response?.data?.message || "Unable to post the announcement.")
    } finally {
      setPosting(false)
    }
  }

  return (
    <main>
      <Link to="/classes">&larr; My Classes</Link>
      {error && <p className="error" role="alert">{error}</p>}
      {!course && !error && <Loading />}
      {course && (
        <>
          <h1>{course.code} &middot; {course.name}</h1>
          <PhotoGallery record={course} detail />
          <p className="page-intro">Instructor: {course.instructor?.username}</p>
          {user.role === "instructor" && <ClassAttendance course={course} />}
          <VideoCallsPage user={user} classId={course._id} />
          <h2>Announcements</h2>
          {user.role === "instructor" && (
            <form className="card" onSubmit={post}>
              <label htmlFor="announcement">New announcement</label>
              <textarea id="announcement" rows={4} required maxLength={3000}
                disabled={posting} value={text} onChange={event => setText(event.target.value)} />
              <button disabled={posting || !text.trim()}>{posting ? "Posting..." : "Post announcement"}</button>
            </form>
          )}
          {!course.announcements.length && <p>No announcements yet.</p>}
          {course.announcements.slice().reverse().map(item => (
            <article className="card" key={item._id}>
              <strong>{item.author}</strong> &middot; <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{item.text}</p>
            </article>
          ))}
        </>
      )}
    </main>
  )
}
