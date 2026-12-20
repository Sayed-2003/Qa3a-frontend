import Loading from "../components/Loading"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { getAllUsers, updateUserRole, updateUserStatus } from "../services/userService"

const ROLES = ["student", "instructor", "admin"]

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback
}

function ManageUsersPage({ user }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    async function loadUsers() {
      try {
        setUsers(await getAllUsers())
      } catch (err) {
        setError(getErrorMessage(err, "Unable to load users."))
      } finally {
        setLoading(false)
      }
    }

    loadUsers()
  }, [])

  function replaceUser(updated) {
    setUsers(users.map((item) => (item._id === updated._id ? updated : item)))
  }

  async function handleRoleChange(oneUser, role) {
    setError("")
    setSavingId(oneUser._id)
    try {
      const updated = await updateUserRole(oneUser._id, role)
      replaceUser(updated)
      toast.success(`${updated.username}'s role is now ${updated.role}.`)
    } catch (err) {
      const message = getErrorMessage(err, "Unable to change the role.")
      setError(message)
      toast.error(message)
    } finally {
      setSavingId(null)
    }
  }

  async function handleStatusChange(oneUser) {
    setError("")
    setSavingId(oneUser._id)
    try {
      const updated = await updateUserStatus(oneUser._id, !oneUser.isActive)
      replaceUser(updated)
      toast.success(`${updated.username} has been ${updated.isActive ? "enabled" : "disabled"}.`)
    } catch (err) {
      const message = getErrorMessage(err, "Unable to change the status.")
      setError(message)
      toast.error(message)
    } finally {
      setSavingId(null)
    }
  }

  const searchText = search.trim().toLowerCase()
  const visibleUsers = users.filter((oneUser) => {
    const matchesSearch =
      !searchText ||
      oneUser.username.toLowerCase().includes(searchText) ||
      (oneUser.email || "").toLowerCase().includes(searchText)
    const matchesRole = !roleFilter || oneUser.role === roleFilter
    return matchesSearch && matchesRole
  })

  return (
    <main>
      <h1>Manage Users</h1>

      <div className="toolbar">
        <label htmlFor="search">Search:</label>
        <input
          type="text"
          id="search"
          placeholder="Username or email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label htmlFor="roleFilter">Role:</label>
        <select
          id="roleFilter"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
        >
          <option value="">All</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      {loading && <Loading />}
      {!loading && visibleUsers.length === 0 && <p>No users found.</p>}
      {visibleUsers.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleUsers.map((oneUser) => {
              const isMe = oneUser._id === user._id
              const saving = savingId === oneUser._id
              return (
                <tr key={oneUser._id}>
                  <td>{oneUser.username}{isMe && " (you)"}</td>
                  <td>{oneUser.email}</td>
                  <td>
                    {isMe ? (
                      <span className={`badge badge--${oneUser.role}`}>{oneUser.role}</span>
                    ) : (
                      <select
                        aria-label={`Role for ${oneUser.username}`}
                        value={oneUser.role}
                        disabled={saving}
                        onChange={(event) => handleRoleChange(oneUser, event.target.value)}
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td><span className={`badge badge--${oneUser.isActive ? "active" : "disabled"}`}>{oneUser.isActive ? "Active" : "Disabled"}</span></td>
                  <td>
                    {!isMe && (
                      <button type="button" className={oneUser.isActive ? "btn-danger" : ""} disabled={saving} onClick={() => handleStatusChange(oneUser)}>
                        {oneUser.isActive ? "Disable" : "Enable"}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </main>
  )
}

export default ManageUsersPage
