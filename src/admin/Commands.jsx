import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router'
import { Search, CornerDownLeft } from 'lucide-react'
import { Dialog } from '../components/Workspace'
import { getClassrooms } from '../services/classroomService'
import { matches } from './data'

function Results({ groups, close }) {
  const [q, set] = useState(''),
    [index, select] = useState(0),
    [rooms, setRooms] = useState([])
  const navigate = useNavigate(),
    input = useRef(null)
  useEffect(() => {
    input.current.focus()
    let live = true
    getClassrooms()
      .then((data) => {
        if (live) setRooms(data)
      })
      .catch(() => {
        if (live) setRooms(null)
      })
    return () => {
      live = false
    }
  }, [])
  const items = [
    ...groups.flatMap(([group, links]) => links.map(([path, , label]) => ({ group, label, path }))),
    { group: 'Actions', label: 'Add classroom', path: '/admin/classrooms?new=1' },
    { group: 'Actions', label: 'Create class', path: '/admin/classes?new=1' },
    ...(rooms || []).map((r) => ({
      group: 'Classrooms',
      label: r.name + ' · ' + r.building,
      path: '/classrooms/' + r._id,
    })),
  ]
    .filter((x) => matches(q, x.label))
    .slice(0, 40)
  function choose(item) {
    if (item) {
      close()
      navigate(item.path)
    }
  }
  function move(e) {
    if (e.key === 'Enter') choose(items[index])
    if (['ArrowUp', 'ArrowDown'].includes(e.key) && items.length) {
      e.preventDefault()
      const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
      select(next)
      document.getElementById('cmd-' + next)?.scrollIntoView({ block: 'nearest' })
    }
  }
  return (
    <>
      <input
        ref={input}
        role="combobox"
        aria-label="Find a page or classroom"
        aria-expanded="true"
        aria-controls="commands"
        aria-activedescendant={items[index] ? 'cmd-' + index : undefined}
        placeholder="Search pages, actions and classrooms"
        value={q}
        onChange={(e) => {
          set(e.target.value)
          select(0)
        }}
        onKeyDown={move}
      />
      <div role="listbox" id="commands" aria-label="Commands">
        {items.map((item, i) => {
          const start = item.label.toLowerCase().indexOf(q.trim().toLowerCase()),
            end = start + q.trim().length
          return (
            <div
              key={item.path}
              role="option"
              id={'cmd-' + i}
              aria-selected={i === index}
              onClick={() => choose(item)}
            >
              <span>
                {item.label.slice(0, start)}
                <mark>{item.label.slice(start, end)}</mark>
                {item.label.slice(end)}
              </span>
              <small>{item.group}</small>
            </div>
          )
        })}
      </div>
      {!items.length && <p role="status">No matches. Try a page name or building.</p>}
      {!rooms && <p>Classroom search unavailable.</p>}
      <small>
        ↑ ↓ Navigate · <CornerDownLeft size={13} /> Open · Esc Close
      </small>
    </>
  )
}
export default function Commands({ groups }) {
  const [open, set] = useState(false)
  useEffect(() => {
    function key(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) set(true)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <>
      <button
        className="ad-trigger"
        title="Search pages and classrooms"
        aria-label="Search pages and classrooms"
        onClick={() => set(true)}
      >
        <Search size={18} />
        <span>Search</span>
        <kbd>Ctrl K</kbd>
      </button>
      {open && (
        <Dialog className="ad-command" title="Quick search" onClose={() => set(false)}>
          <Results groups={groups} close={() => set(false)} />
        </Dialog>
      )}
    </>
  )
}
