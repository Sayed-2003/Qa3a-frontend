import PhotoPicker from '../admin/PhotoPicker'
import { usePhotos } from '../admin/usePhotos'
import PhotoGallery from '../components/PhotoGallery'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Plus, Minus } from 'lucide-react'
import { PageHeader } from '../components/Workspace'
import { createClass, deleteClass, getMyClasses, updateClass } from '../services/classService'
import { getAllUsers } from '../services/userService'
import { Table, Records, Filters, Person, Sheet } from '../admin/ui'
import { matches } from '../admin/data'

function Roster({ people, course, close, save }) {
  const [name, setName] = useState(course.name || ''),
    [code, setCode] = useState(course.code || '')
  const [teacher, assign] = useState(course.instructor?._id || ''),
    [query, search] = useState(''),
    [teacherQ, find] = useState('')
  const [ids, enroll] = useState(() => new Set(course.students?.map((s) => s._id)))
  const photos = usePhotos(course)
  const [dirty, mark] = useState(false)
  const instructors = people.filter((p) => p.role === 'instructor' && p.isActive)
  const available = people.filter(
    (p) => p.role === 'student' && p.isActive && !ids.has(p._id) && matches(query, p.username, p.email),
  )
  const selected = people.filter((p) => ids.has(p._id))
  const instructor = instructors.find((t) => t._id === teacher)
  function toggle(id) {
    const next = new Set(ids)
    if (!next.delete(id)) next.add(id)
    enroll(next)
    mark(true)
  }
  return (
    <Sheet
      wide
      title={course._id ? 'Edit class' : 'Create class'}
      dirty={dirty || photos.dirty}
      disabled={selected.some((p) => !p.isActive || p.role !== 'student')}
      close={close}
      save={async () =>
        save({ name, code, instructor: teacher, students: [...ids], ...(await photos.save()) })
      }
      label={course._id ? 'Save roster' : 'Create class'}
      success="Class saved."
    >
      <div className="ad-fields" onChange={() => mark(true)}>
        <label>
          Class name *
          <input required pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Class code *
          <input required pattern=".*\S.*" value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
      </div>
      <div className="ad-fields">
        <label>
          Find instructor
          <input
            type="search"
            placeholder="Name or email"
            value={teacherQ}
            onChange={(e) => find(e.target.value)}
          />
        </label>
        <label>
          Instructor *
          <select
            required
            value={instructor ? teacher : ''}
            onChange={(e) => {
              assign(e.target.value)
              mark(true)
            }}
          >
            <option value="">Choose instructor</option>
            {instructors
              .filter((p) => p._id === teacher || matches(teacherQ, p.username, p.email))
              .map((p) => (
                <option key={p._id} value={p._id}>
                  {p.username}
                </option>
              ))}
          </select>
        </label>
      </div>
      <PhotoPicker photos={photos} />
      <h3>Student enrollment</h3>
      <input
        type="search"
        aria-label="Find students"
        placeholder="Find available students by name or email"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className="ad-fields">
        {[available, selected].map((list, i) => (
          <div key={i}>
            <Table
              key={i ? 'selected' : query}
              label={i ? 'selected' : 'available'}
              rows={list}
              size={6}
              columns={[]}
              empty={i ? 'No students selected' : 'No students found'}
              hint={i ? 'Add students from the available list.' : 'Check your search or selection.'}
              card={(p) => (
                <button
                  key={p._id}
                  aria-label={(i ? 'Remove ' : 'Add ') + p.username}
                  className="ad-request"
                  type="button"
                  onClick={() => toggle(p._id)}
                >
                  <Person
                    user={p}
                    detail={
                      !p.isActive || p.role !== 'student' ? 'Ineligible · Remove before saving' : p.email
                    }
                  />
                  {i ? <Minus aria-label="Remove" /> : <Plus aria-label="Add" />}
                </button>
              )}
            />
          </div>
        ))}
      </div>
      <strong aria-live="polite">
        {code} {name} · {instructor?.username || 'No instructor'} · {ids.size} enrolled
      </strong>
    </Sheet>
  )
}
export default function ManageClassesPage() {
  const [params, replace] = useSearchParams()
  const [editing, open] = useState(null),
    [remove, ask] = useState(null),
    [f, filter] = useState({})
  const course = editing || (params.has('new') ? {} : null)
  function close() {
    open(null)
    ask(null)
    if (params.has('new')) replace({}, { replace: true })
  }
  return (
    <main className="ad">
      <PageHeader title="Manage Classes" description="Assign instructors and manage student enrollment.">
        <button className="btn-primary" onClick={() => open({})}>
          <Plus size={18} />
          Create class
        </button>
      </PageHeader>
      <Records load={getMyClasses}>
        {(rows, set) => {
          const teachers = new Map(
            rows.filter((r) => r.instructor).map((r) => [r.instructor._id, r.instructor.username]),
          )
          return (
            <>
              <Filters
                value={f}
                onChange={filter}
                placeholder="Class name or code"
                options={[['teacher', 'All instructors', [...teachers]]]}
              />
              <Table
                label="classes"
                empty={rows.length ? 'No matching classes' : 'No classes yet'}
                hint={
                  rows.length
                    ? 'Try a different instructor or class name.'
                    : 'Use Create class to assign an instructor and enroll students.'
                }
                rows={rows.filter(
                  (r) => matches(f.q, r.name, r.code) && (!f.teacher || r.instructor?._id === f.teacher),
                )}
                columns={[
                  ['Code', (r) => <span className="ad-tag">{r.code}</span>, (r) => r.code],
                  [
                    'Class',
                    (r) => (
                      <>
                        <PhotoGallery record={r} single />
                        {r.name}
                      </>
                    ),
                    (r) => r.name,
                  ],
                  ['Instructor', (r) => <Person user={r.instructor} />, (r) => r.instructor?.username],
                  ['Enrolled', (r) => r.students.length, (r) => r.students.length],
                  [
                    'Actions',
                    (r) => (
                      <div className="ad-line">
                        <button onClick={() => open(r)}>Edit roster</button>
                        <button className="btn-danger" onClick={() => ask(r)}>
                          Delete
                        </button>
                      </div>
                    ),
                  ],
                ]}
              />
              {course && (
                <Records
                  load={getAllUsers}
                  pending={(notice) => (
                    <Sheet title="Class roster" close={close}>
                      {notice}
                    </Sheet>
                  )}
                >
                  {(people) => (
                    <Roster
                      people={people}
                      course={course}
                      close={close}
                      save={async (form) => {
                        const saved = course._id
                          ? await updateClass(course._id, form)
                          : await createClass(form)
                        set(
                          course._id ? rows.map((r) => (r._id === saved._id ? saved : r)) : [saved, ...rows],
                        )
                      }}
                    />
                  )}
                </Records>
              )}
              {remove && (
                <Sheet
                  confirm
                  danger
                  title="Delete class?"
                  label="Delete class"
                  close={close}
                  success="Class deleted."
                  save={async () => {
                    await deleteClass(remove._id)
                    set(rows.filter((r) => r !== remove))
                  }}
                >
                  <p>
                    Remove {remove.code} · {remove.name} and its roster of {remove.students.length} students?
                    This cannot be undone.
                  </p>
                </Sheet>
              )}
            </>
          )
        }}
      </Records>
    </main>
  )
}
