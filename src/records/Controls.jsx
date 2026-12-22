import { useState, useRef, useEffect } from 'react'
import {
  Search,
  Check,
  ChevronsUpDown,
  GraduationCap,
  Users,
  CheckCircle2,
  Clock3,
  XCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Avatar } from '../components/ClassCover'
import { photoUrls } from '../utils/photoUrls'
import { statuses, totals } from './report'

const icons = { all: Users, present: CheckCircle2, late: Clock3, absent: XCircle }
export function Badge({ value, small = false }) {
  const Icon = icons[value]
  return (
    <span key={value} className={'ar-badge ' + value}>
      <Icon size={16} />
      {!small && value}
    </span>
  )
}
export function Person({ name }) {
  return (
    <span className="ar-person">
      <Avatar name={name} />
      <bdi>{name}</bdi>
    </span>
  )
}
function Choice({ item }) {
  const [bad, setBad] = useState(false)
  if (!item.code) return <Person name={item.name} />
  const photo = photoUrls(item)[0]
  return (
    <span className="ar-choice">
      {photo && !bad ? <img src={photo} alt="" onError={() => setBad(true)} /> : <GraduationCap size={27} />}
      <span>
        <bdi>{item.name}</bdi>
        <small>
          {item.code} · {item.count} enrolled
        </small>
      </span>
    </span>
  )
}
export function Picker({ label, items, current, choose }) {
  const [open, toggle] = useState(false),
    [q, search] = useState('')
  const root = useRef(null),
    trigger = useRef(null)
  useEffect(() => {
    if (!open) return
    function outside(e) {
      if (!root.current.contains(e.target)) toggle(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  const options = items.filter((i) =>
    (i.name + ' ' + (i.code || '')).toLowerCase().includes(q.trim().toLowerCase()),
  )
  function close() {
    toggle(false)
    trigger.current.focus()
  }
  return (
    <div
      className="ar-picker"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
        if (open && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault()
          const list = [...root.current.querySelectorAll('.ar-options input,.ar-options button')]
          list[
            (list.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length
          ]?.focus()
        }
      }}
    >
      <span className="ar-label">{label}</span>
      <button
        ref={trigger}
        aria-label={label + ' · ' + (current?.name || 'Select')}
        aria-expanded={open}
        onClick={() => {
          search('')
          toggle(!open)
        }}
      >
        {current ? <Choice key={current.id} item={current} /> : 'Select ' + label.toLowerCase()}
        <ChevronsUpDown size={17} />
      </button>
      {open && (
        <div className="ar-options">
          <input
            autoFocus
            type="search"
            aria-label={'Search ' + label}
            value={q}
            placeholder={'Search ' + label.toLowerCase()}
            onChange={(e) => search(e.target.value)}
          />
          {options.map((item) => (
            <button
              key={item.id}
              aria-pressed={current?.id === item.id}
              onClick={() => {
                close()
                choose(item.id)
              }}
            >
              <Choice item={item} />
              {current?.id === item.id && <Check size={17} />}
            </button>
          ))}
          {!options.length && <p>No matches found.</p>}
        </div>
      )}
    </div>
  )
}
export function Summary({ rows, label, status, select }) {
  const values = totals(rows)
  const pct = (n) =>
    rows.length
      ? ((n * 100) / rows.length).toLocaleString(undefined, { maximumFractionDigits: 1 }) + '%'
      : '—'
  return (
    <section className="ar-summary" aria-label="Recorded attendance distribution">
      <div className="ar-metrics">
        {['all', ...statuses].map((key) => {
          const Icon = icons[key]
          return (
            <button key={key} className={key} aria-pressed={status === key} onClick={() => select(key)}>
              <Icon size={21} />
              <span>
                {key === 'all' ? label : key}
                <strong key={values[key]}>{values[key]}</strong>
              </span>
            </button>
          )
        })}
      </div>
      <div className="ar-strip">
        {statuses.map((key) => {
          const hint = key + ' · ' + values[key] + ' · ' + pct(values[key])
          return (
            <button
              key={key}
              className={key}
              style={{ width: (rows.length ? (100 * values[key]) / rows.length : 0) + '%' }}
              disabled={!values[key]}
              onClick={() => select(key)}
              title={hint}
              aria-label={hint}
            >
              <span>{hint}</span>
            </button>
          )
        })}
      </div>
      <div className="ar-legend">
        {statuses.map((key) => (
          <button key={key} className={key} onClick={() => select(key)}>
            <i />
            {key} · {values[key]} ({pct(values[key])})
          </button>
        ))}
      </div>
    </section>
  )
}
export function SearchBox({ value, onChange }) {
  return (
    <div className="ar-search">
      <Search size={17} />
      <input
        aria-label="Search students"
        placeholder="Search students"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
export function Pager({ page, size, count, change }) {
  return (
    <div className="ar-pager">
      <span>
        {page * size + 1}–{Math.min(count, (page + 1) * size)} of {count}
      </span>
      <select
        aria-label="Rows per page"
        value={size}
        onChange={(e) => change({ size: e.target.value, page: 0 })}
      >
        {[10, 25, 50].map((n) => (
          <option key={n} value={n}>
            {n} rows
          </option>
        ))}
      </select>
      <button aria-label="Previous page" disabled={!page} onClick={() => change({ page: page - 1 })}>
        <ChevronLeft size={18} />
      </button>
      <button
        aria-label="Next page"
        disabled={(page + 1) * size >= count}
        onClick={() => change({ page: page + 1 })}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  )
}
