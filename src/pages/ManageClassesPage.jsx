import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import Loading from "../components/Loading"
import { createClass, deleteClass, getMyClasses, updateClass } from "../services/classService"
import { getAllUsers } from "../services/userService"

const blankForm = { name: "", code: "", instructor: "", students: [] }

function messageOf(error, fallback) {
  return error?.response?.data?.message || fallback
}

function ManageClassesPage() {
  const [classes, setClasses] = useState([])
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(blankForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    Promise.all([getMyClasses(), getAllUsers()])
      .then(([loadedClasses, loadedUsers]) => {
        if (!active) return
        setClasses(loadedClasses)
        setUsers(loadedUsers)
      })
      .catch((err) => {
        if (active) setError(messageOf(err, "Unable to load class management data."))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const instructors = users.filter((person) => person.role === "instructor" && person.isActive)
  const students = users.filter((person) => person.role === "student" && person.isActive)

  function changeField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function toggleStudent(id) {
    setForm((current) => ({
      ...current,
      students: current.students.includes(id)
        ? current.students.filter((studentId) => studentId !== id)
        : [...current.students, id],
    }))
  }

  function startEdit(oneClass) {
    setEditingId(oneClass._id)
    setForm({
      name: oneClass.name,
      code: oneClass.code,
      instructor: oneClass.instructor?._id || "",
      students: oneClass.students?.map((student) => student._id) || [],
    })
    setError("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(blankForm)
    setError("")
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError("")
    try {
      const saved = editingId ? await updateClass(editingId, form) : await createClass(form)
      setClasses((current) => editingId
        ? current.map((oneClass) => oneClass._id === saved._id ? saved : oneClass)
        : [...current, saved].sort((a, b) => a.code.localeCompare(b.code)))
      toast.success(editingId ? "Class roster updated." : "Class created.")
      cancelEdit()
    } catch (err) {
      setError(messageOf(err, "Unable to save the class."))
    } finally {
      setSaving(false)
    }
  }

  async function remove(oneClass) {
    if (!window.confirm(`Delete ${oneClass.code} - ${oneClass.name}?`)) return
    try {
      await deleteClass(oneClass._id)
      setClasses((current) => current.filter((item) => item._id !== oneClass._id))
      if (editingId === oneClass._id) cancelEdit()
      toast.success("Class deleted.")
    } catch (err) {
      setError(messageOf(err, "Unable to delete the class."))
    }
  }

  return (
    <main>
      <h1>Manage Classes</h1>
      <p className="page-intro">Assign one instructor and the enrolled students for each class.</p>
      {error && <p className="error">{error}</p>}
      {loading ? <Loading /> : <>
        <form onSubmit={submit}>
          <h2>{editingId ? "Edit class roster" : "Create class"}</h2>
          <div>
            <label htmlFor="class-name">Class name</label>
            <input id="class-name" name="name" value={form.name} onChange={changeField} required />
          </div>
          <div>
            <label htmlFor="class-code">Class code</label>
            <input id="class-code" name="code" value={form.code} onChange={changeField} placeholder="e.g. CS101" required />
          </div>
          <div>
            <label htmlFor="class-instructor">Instructor</label>
            <select id="class-instructor" name="instructor" value={form.instructor} onChange={changeField} required>
              <option value="">Select an instructor</option>
              {instructors.map((person) => <option key={person._id} value={person._id}>{person.username} ({person.email})</option>)}
            </select>
          </div>
          <fieldset>
            <legend>Enrolled students</legend>
            {students.length === 0 ? <p>No active student accounts are available.</p> : students.map((person) => (
              <label key={person._id}>
                <input type="checkbox" checked={form.students.includes(person._id)} onChange={() => toggleStudent(person._id)} />
                {person.username}
              </label>
            ))}
          </fieldset>
          <div>
            <button type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Create class"}</button>
            {editingId && <button type="button" disabled={saving} onClick={cancelEdit}>Cancel</button>}
          </div>
        </form>

        <h2>Existing classes</h2>
        {classes.length === 0 ? <p>No classes have been created yet.</p> : (
          <table>
            <thead><tr><th>Code</th><th>Class</th><th>Instructor</th><th>Students</th><th>Actions</th></tr></thead>
            <tbody>{classes.map((oneClass) => (
              <tr key={oneClass._id}>
                <td>{oneClass.code}</td>
                <td>{oneClass.name}</td>
                <td>{oneClass.instructor?.username || "-"}</td>
                <td>{oneClass.students?.length || 0}</td>
                <td><button type="button" onClick={() => startEdit(oneClass)}>Edit</button><button type="button" className="btn-danger" onClick={() => remove(oneClass)}>Delete</button></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </>}
    </main>
  )
}

export default ManageClassesPage
