import { useState, useRef, useEffect } from 'react'
import { Pencil, NotebookPen, ChevronLeft, ChevronRight } from 'lucide-react'
import { Dialog } from '../components/Workspace'
import { formatDay } from '../utils/bookingTime'
import { localTime, dayKey } from '../utils/campusTime'
import { Badge, Person } from './Controls'
import { context, detail, statuses, totals } from './report'

export function RecordsTable({ entries, history, edit, selectStudent }) {
  return (
    <div className="ar-scroll">
      <table className="ar-table">
        <thead>
          <tr>
            <th>{history ? 'Session' : 'Student'}</th>
            <th>Status</th>
            <th>Notes</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(({ session: s, row: r }) => (
            <tr key={s.id + r.student}>
              <th scope="row">
                {history ? (
                  <>
                    {formatDay(s.date)}
                    <small>{context(s)}</small>
                  </>
                ) : (
                  <button
                    className="ar-name"
                    onClick={() => selectStudent(r.student)}
                    title="View student history"
                  >
                    <Person name={r.name} />
                  </button>
                )}
              </th>
              <td>
                <Badge value={r.status} />
              </td>
              <td>
                {r.notes ? (
                  history ? (
                    r.notes
                  ) : (
                    <button
                      className="ar-icon"
                      aria-label="Read notes"
                      title={r.notes}
                      onClick={() => edit({ session: s, row: r })}
                    >
                      <NotebookPen size={17} />
                    </button>
                  )
                ) : (
                  '—'
                )}
              </td>
              <td>
                <button
                  aria-label={'Edit ' + r.name + ' ' + s.date}
                  className="ar-icon"
                  onClick={() => edit({ session: s, row: r })}
                >
                  <Pencil size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export function Matrix({ sessions, people, edit, selectStudent, match, course }) {
  const [offset, setOffset] = useState(0),
    [tip, show] = useState(null)
  const start = Math.min(offset, Math.floor((sessions.length - 1) / 20) * 20)
  const visible = sessions.slice(start, start + 20)
  const scroller = useRef(null)
  function move(by) {
    setOffset(start + by)
    scroller.current.scrollLeft = 0
  }
  function keys(e) {
    const delta = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]
    if (!delta || !e.target.matches('.ar-cell')) return
    e.preventDefault()
    let cell = e.target.closest('td'),
      tr = cell.parentElement
    while (cell) {
      tr = delta[0] ? tr.parentElement.rows[tr.sectionRowIndex + delta[0]] : tr
      cell = tr?.cells[cell.cellIndex + delta[1]]
      if (!cell || !cell.cellIndex) break
      const next = cell.querySelector('.ar-cell')
      if (next) {
        next.focus()
        break
      }
    }
  }
  function hint(e, text) {
    const rect = e.currentTarget.getBoundingClientRect()
    show({
      text,
      left: Math.max(8, Math.min(innerWidth - 288, rect.left - 110)),
      ...(rect.top > 220 ? { bottom: innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
    })
  }
  return (
    <>
      <div className="ar-line">
        <small>— No recorded mark · Filtered marks are hidden. Totals cover the full period.</small>
        {sessions.length > 20 && (
          <div className="ar-actions">
            <button disabled={!start} aria-label="Newer sessions" onClick={() => move(-20)}>
              <ChevronLeft />
            </button>
            {start + 1}–{start + visible.length} of {sessions.length}
            <button
              aria-label="Older sessions"
              disabled={start + 20 >= sessions.length}
              onClick={() => move(20)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="ar-scroll" ref={scroller} onScroll={() => show(null)} onKeyDown={keys}>
        <table className="ar-matrix">
          <thead>
            <tr>
              <th>Student</th>
              {visible.map((s) => (
                <th key={s.id} title={context(s)}>
                  {formatDay(s.date).slice(5, -5)}
                  <small>{s.start || 'Roll'}</small>
                </th>
              ))}
              <th>Present</th>
              <th>Late</th>
              <th>Absent</th>
            </tr>
          </thead>
          <tbody>
            {people.map((p) => {
              const count = totals(sessions.map((s) => s.lookup.get(p.id)).filter(Boolean))
              return (
                <tr key={p.id}>
                  <th scope="row">
                    <button className="ar-name" onClick={() => selectStudent(p.id)}>
                      <Person name={p.name} />
                    </button>
                  </th>
                  {visible.map((s) => {
                    const r = s.lookup.get(p.id)
                    if (!r || !match(r))
                      return (
                        <td key={s.id} aria-label={r ? 'Filtered' : 'No record'}>
                          {r ? '' : '—'}
                        </td>
                      )
                    const text = [p.name, course?.code, detail(s, r)].filter(Boolean).join(' · ')
                    return (
                      <td key={s.id}>
                        <button
                          className="ar-cell"
                          aria-label={text}
                          onFocus={(e) => hint(e, text)}
                          onMouseEnter={(e) => hint(e, text)}
                          onMouseLeave={() => show(null)}
                          onBlur={() => show(null)}
                          onClick={() => {
                            show(null)
                            edit({ session: s, row: r })
                          }}
                        >
                          <Badge value={r.status} small />
                        </button>
                      </td>
                    )
                  })}
                  {statuses.map((k) => (
                    <td key={k}>{count[k]}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {tip && (
        <div className="ar-tip" role="tooltip" style={{ top: tip.top, bottom: tip.bottom, left: tip.left }}>
          {tip.text}
        </div>
      )}
    </>
  )
}
export function Editor({ record, course, save, close }) {
  const { session: s, row: r } = record
  const [status, mark] = useState(r.status),
    [notes, write] = useState(r.notes || ''),
    [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  const changed = status !== r.status || notes !== (r.notes || '')
  useEffect(() => {
    if (!changed) return
    function warn(e) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed])
  function cancel(e) {
    e?.preventDefault()
    if (!busy && (!changed || confirm('Discard unsaved attendance changes?'))) close()
  }
  async function submit(e) {
    e.preventDefault()
    if (!changed || busy) return
    setBusy(true)
    fail('')
    try {
      await save({ status, notes })
    } catch (err) {
      fail(err.response?.data?.message || 'Could not save. Check your connection and try again.')
      setBusy(false)
    }
  }
  return (
    <Dialog className="ar-drawer" title="Attendance details" onClose={cancel}>
      <form onSubmit={submit}>
        <Person name={r.name} />
        <div className="ar-context">
          {course && (
            <strong>
              {course.code} · {course.name}
            </strong>
          )}
          <div>{formatDay(s.date)}</div>
          {context(s)}
        </div>
        <fieldset disabled={busy}>
          <legend>Attendance status</legend>
          <div className="ar-radios">
            {statuses.map((k) => (
              <label key={k}>
                <input type="radio" name="status" value={k} checked={status === k} onChange={() => mark(k)} />
                <Badge value={k} />
              </label>
            ))}
          </div>
        </fieldset>
        <dl>
          <dt>Saved status</dt>
          <dd>{r.status}</dd>
          <dt>Recorded by</dt>
          <dd>{r.markedBy || '—'}</dd>
          {r.correctedAt && (
            <>
              <dt>Last correction</dt>
              <dd>
                {r.correctedBy || '—'} · {formatDay(dayKey(r.correctedAt))} {localTime(r.correctedAt)}
              </dd>
            </>
          )}
        </dl>
        <label>
          Notes
          <textarea
            rows={4}
            value={notes}
            disabled={busy}
            onChange={(e) => write(e.target.value)}
            maxLength={200}
          />
        </label>
        <small>{notes.length} / 200</small>
        <footer>
          {error && <p role="alert">{error}</p>}
          {changed && <small role="status">Unsaved changes</small>}
          <div className="ar-actions">
            <button type="button" disabled={busy} onClick={cancel}>
              Cancel
            </button>
            <button type="submit" disabled={busy || !changed}>
              {busy ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </footer>
      </form>
    </Dialog>
  )
}
