import { useState } from 'react'
import { Users, GraduationCap, BookOpen, Shield, UserX } from 'lucide-react'
import { PageHeader, Status } from '../components/Workspace'
import { getAllUsers, updateUserRole, updateUserStatus } from '../services/userService'
import { Table, Records, Metrics, Filters, Person, Sheet } from '../admin/ui'
import { matches } from '../admin/data'
import { dayKey } from '../utils/campusTime'

const roles = ['student', 'instructor', 'admin']
function Account({ person: p, self, close, update }) {
  const [role, set] = useState(p.role),
    [confirm, ask] = useState('')
  const action = p.isActive ? 'Disable account' : 'Enable account'
  const changing = confirm === 'Change role'
  return (
    <Sheet title="Account details" dirty={role !== p.role} close={close}>
      <Person user={p} detail={p.email} />
      <div className="ad-line">
        <Status value={p.isActive ? 'active' : 'disabled'} />
        <span>{p.role}</span>
      </div>
      {p.createdAt && <p>Registered {dayKey(p.createdAt)}</p>}
      {self ? (
        <p>You cannot change your own role or disable your account.</p>
      ) : (
        <>
          <label>
            Account role
            <select value={role} onChange={(e) => set(e.target.value)}>
              {roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <button
            className="btn-primary"
            disabled={role === p.role}
            onClick={() => ask('Change role')}
            type="button"
          >
            Change role
          </button>
          <button
            type="button"
            disabled={role !== p.role}
            className={p.isActive ? 'btn-danger' : ''}
            onClick={() => ask(action)}
          >
            {action}
          </button>
        </>
      )}
      {confirm && (
        <Sheet
          title={confirm + '?'}
          label={confirm}
          confirm
          danger={!changing && p.isActive}
          close={() => ask('')}
          success="Account updated."
          save={async () => {
            const saved = changing
              ? await updateUserRole(p._id, role)
              : await updateUserStatus(p._id, !p.isActive)
            update(saved)
            close()
          }}
        >
          <p>
            <bdi>{p.username}</bdi> · {p.email}
          </p>
          <p>
            {changing
              ? 'Change from ' +
                p.role +
                ' to ' +
                role +
                '? This changes which pages and actions this user can access.'
              : p.isActive
                ? 'This user will lose access to the platform. Their records will be retained.'
                : 'This user will be able to sign in again.'}
          </p>
        </Sheet>
      )}
    </Sheet>
  )
}
export default function ManageUsersPage({ user }) {
  const [f, filter] = useState({}),
    [selected, open] = useState(null)
  return (
    <main className="ad">
      <PageHeader title="Manage Users" description="Review accounts, permissions and access." />
      <Records load={getAllUsers}>
        {(users, set) => {
          const visible = users.filter(
            (p) =>
              matches(f.q, p.username, p.email) &&
              (!f.role || f.role === p.role) &&
              (!f.status || f.status === (p.isActive ? 'Active' : 'Disabled')),
          )
          return (
            <>
              <Metrics
                items={[
                  ['All users', users.length, null, Users, () => filter({}), !f.role && !f.status],
                  ...roles.map((r, i) => [
                    ['Students', 'Instructors', 'Admins'][i],
                    users.filter((p) => p.role === r).length,
                    null,
                    [GraduationCap, BookOpen, Shield][i],
                    () => filter({ role: r }),
                    f.role === r,
                  ]),
                  [
                    'Disabled',
                    users.filter((p) => !p.isActive).length,
                    null,
                    UserX,
                    () => filter({ status: 'Disabled' }),
                    f.status === 'Disabled',
                  ],
                ]}
              />
              <Filters
                value={f}
                onChange={filter}
                placeholder="Username or email"
                options={[
                  ['role', 'All roles', roles],
                  ['status', 'All accounts', ['Active', 'Disabled']],
                ]}
              />
              <Table
                rows={visible}
                label="accounts"
                columns={[
                  [
                    'User',
                    (p) => <Person user={p} detail={p._id === user._id ? 'Your account' : ''} />,
                    (p) => p.username,
                  ],
                  ['Email', (p) => p.email, (p) => p.email],
                  [
                    'Role',
                    (p) => (
                      <span key={p.role} className={'ad-tag ' + p.role}>
                        {p.role}
                      </span>
                    ),
                    (p) => p.role,
                  ],
                  ['Access', (p) => <Status value={p.isActive ? 'active' : 'disabled'} />, (p) => p.isActive],
                  ['Details', (p) => <button onClick={() => open(p)}>View account</button>],
                ]}
              />
              {selected && (
                <Account
                  person={selected}
                  self={user._id === selected._id}
                  close={() => open(null)}
                  update={(saved) => set(users.map((p) => (p._id === saved._id ? saved : p)))}
                />
              )}
            </>
          )
        }}
      </Records>
    </main>
  )
}
