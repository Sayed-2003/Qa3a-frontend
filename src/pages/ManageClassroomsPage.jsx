import PhotoPicker from '../admin/PhotoPicker'
import { usePhotos } from '../admin/usePhotos'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Plus, Monitor, Presentation, Projector, Snowflake, SquarePen } from 'lucide-react'
import { PageHeader, Status, Segments } from '../components/Workspace'
import RoomCover from '../components/RoomCover'
import { EQUIPMENT } from '../utils/equipment'
import { getAllBookings } from '../services/bookingService'
import { bookingState } from '../utils/campusTime'
import {
  createClassroom,
  deleteClassroom,
  getClassrooms,
  setClassroomStatus,
  updateClassroom,
} from '../services/classroomService'
import { Table, Records, Filters, Sheet } from '../admin/ui'
import { matches, distinct } from '../admin/data'

const icons = {
  projector: Projector,
  computers: Monitor,
  whiteboard: SquarePen,
  ac: Snowflake,
  smartBoard: Presentation,
}
const equipment = (r) =>
  EQUIPMENT.filter((e) => r.equipment?.[e.key])
    .map((e) => e.label)
    .join(' · ')
function Room({ room: r, children }) {
  return (
    <article className="ad-room">
      <RoomCover room={r} />
      <div>
        <h3>{r.name || 'Classroom preview'}</h3>
        <p>
          {r.building || 'Building'} {r.floor !== '' && r.floor != null && ' · Floor ' + r.floor} ·{' '}
          {r.capacity || '—'} seats
        </p>
        <small>{equipment(r) || 'No equipment listed'}</small>
        {children}
      </div>
    </article>
  )
}

function Editor({ room, close, update }) {
  const [form, set] = useState(() => ({
    name: room.name || '',
    capacity: room.capacity || '',
    building: room.building || '',
    floor: room.floor ?? '',
    equipment: room.equipment || {},
    description: room.description || '',
  }))
  const photos = usePhotos(room)
  const [dirty, mark] = useState(false)
  function change(k, v) {
    set({ ...form, [k]: v })
    mark(true)
  }
  function field(k) {
    return { value: form[k], onChange: (e) => change(k, e.target.value) }
  }
  async function save() {
    const data = {
      ...(await photos.save()),
      ...form,
      capacity: Number(form.capacity),
      floor: form.floor === '' ? null : Number(form.floor),
    }
    update(room._id ? await updateClassroom(room._id, data) : await createClassroom(data))
  }
  return (
    <Sheet
      title={room._id ? 'Edit classroom' : 'Add classroom'}
      save={save}
      dirty={dirty || photos.dirty}
      label={room._id ? 'Save changes' : 'Add classroom'}
      close={close}
      success="Classroom saved."
    >
      <Room room={{ ...form, status: room.status || 'active', images: photos.items.map((p) => p.src) }} />
      <div className="ad-fields">
        <label>
          Classroom name *<input required {...field('name')} />
        </label>
        <label>
          Building *<input required {...field('building')} />
        </label>
        <label>
          Floor
          <input type="number" {...field('floor')} />
        </label>
        <label>
          Capacity *<input type="number" required min={1} {...field('capacity')} />
        </label>
      </div>
      <PhotoPicker photos={photos} />
      <label>
        Description
        <textarea {...field('description')} />
      </label>
      <strong>Equipment</strong>
      <div className="ad-tabs">
        {EQUIPMENT.map(({ key, label }) => {
          const Icon = icons[key]
          return (
            <button
              type="button"
              key={key}
              aria-pressed={!!form.equipment[key]}
              onClick={() => change('equipment', { ...form.equipment, [key]: !form.equipment[key] })}
            >
              <Icon size={16} />
              {label}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
async function upcoming() {
  const lists = await Promise.all([getAllBookings('approved'), getAllBookings('pending')])
  return lists.flat().filter((b) => bookingState(b) !== 'Completed')
}
export default function ManageClassroomsPage() {
  const [params, replace] = useSearchParams()
  const [f, filter] = useState({ status: params.get('status') }),
    [view, toggle] = useState('grid')
  const [editing, edit] = useState(null),
    [choice, ask] = useState(null)
  const id = editing || params.get('edit') || (params.has('new') ? 'new' : null)
  function close() {
    edit(null)
    ask(null)
    if (params.has('edit') || params.has('new')) replace({}, { replace: true })
  }
  const changing = choice?.room,
    remove = choice?.action === 'Delete',
    maintenance = changing?.status === 'active'
  function actions(r) {
    return (
      <div className="ad-room-actions">
        <button onClick={() => edit(r._id)}>Edit</button>
        <Link to={'/admin/classrooms/' + r._id + '/qr'}>QR code</Link>
        <button
          onClick={() => ask({ room: r, action: r.status === 'active' ? 'Set maintenance' : 'Restore room' })}
        >
          {r.status === 'active' ? 'Maintenance' : 'Restore'}
        </button>
        <button className="btn-danger" onClick={() => ask({ room: r, action: 'Delete' })}>
          Delete
        </button>
      </div>
    )
  }
  return (
    <main className="ad">
      <PageHeader title="Manage Classrooms" description="Update campus spaces, equipment and room access.">
        <button className="btn-primary" onClick={() => edit('new')}>
          <Plus size={18} />
          Add classroom
        </button>
      </PageHeader>
      <Records load={getClassrooms}>
        {(rooms, set) => {
          const visible = rooms.filter(
            (r) =>
              matches(f.q, r.name, equipment(r), r.building) &&
              (!f.status || r.status === f.status) &&
              (!f.building || r.building === f.building),
          )
          const room = id === 'new' ? {} : rooms.find((r) => r._id === id)
          function update(saved) {
            set(
              rooms.some((r) => r._id === saved._id)
                ? rooms.map((r) => (r._id === saved._id ? saved : r))
                : [saved, ...rooms],
            )
          }
          const active = rooms.filter((r) => r.status === 'active').length
          return (
            <>
              <div className="ad-line">
                <strong>
                  {rooms.length} rooms · {active} active · {rooms.length - active} under maintenance
                </strong>
                <Segments
                  label="Classroom view"
                  options={[
                    ['grid', 'Grid'],
                    ['table', 'Table'],
                  ]}
                  value={view}
                  onChange={toggle}
                />
              </div>
              <Filters
                value={f}
                onChange={filter}
                placeholder="Name, building or equipment"
                options={[
                  ['building', 'All buildings', distinct(rooms.map((r) => r.building))],
                  ['status', 'All statuses', ['active', 'maintenance']],
                ]}
              />
              <Table
                label="classrooms"
                empty={rooms.length ? 'No matching classrooms' : 'No classrooms yet'}
                hint={
                  rooms.length
                    ? 'Try a different building or room status.'
                    : 'Use Add classroom to register a campus space.'
                }
                rows={visible}
                card={
                  view === 'grid'
                    ? (r) => (
                        <Room key={r._id} room={r}>
                          {actions(r)}
                        </Room>
                      )
                    : null
                }
                columns={[
                  [
                    'Classroom',
                    (r) => (
                      <div className="ad-thumb">
                        <RoomCover room={r} single />
                        {r.name}
                      </div>
                    ),
                    (r) => r.name,
                  ],
                  [
                    'Location',
                    (r) => r.building + (r.floor != null ? ' · ' + r.floor : ''),
                    (r) => r.building,
                  ],
                  ['Seats', (r) => r.capacity, (r) => r.capacity],
                  ['Equipment', equipment],
                  ['Status', (r) => <Status value={r.status} />, (r) => r.status],
                  ['Actions', actions],
                ]}
              />
              {id && !room && <p role="alert">Classroom unavailable.</p>}
              {room && <Editor room={room} close={close} update={update} />}
              {choice && (
                <Sheet
                  confirm
                  danger={remove}
                  title={choice.action + '?'}
                  label={choice.action}
                  close={close}
                  success={remove ? 'Classroom deleted.' : 'Room status updated.'}
                  save={async () => {
                    if (remove) {
                      await deleteClassroom(changing._id)
                      set(rooms.filter((r) => r !== changing))
                    } else
                      update(await setClassroomStatus(changing._id, maintenance ? 'maintenance' : 'active'))
                  }}
                >
                  <strong>
                    {changing.name} · {changing.building}
                  </strong>
                  <p>
                    {remove
                      ? 'Deletion is permanent. Upcoming bookings may prevent deletion.'
                      : maintenance
                        ? 'New bookings and check-ins will be blocked. Existing requests are not cancelled.'
                        : 'This room will reopen for bookings.'}
                  </p>
                  {maintenance && (
                    <Records load={upcoming}>
                      {(list) => (
                        <p>
                          {list.filter((b) => b.classroom?._id === changing._id).length} current or upcoming
                          approved and pending bookings.
                        </p>
                      )}
                    </Records>
                  )}
                </Sheet>
              )}
            </>
          )
        }}
      </Records>
    </main>
  )
}
