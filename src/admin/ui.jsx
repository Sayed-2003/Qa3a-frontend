import { createPortal } from 'react-dom'
import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Search,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Dialog, Empty, Failure, Skeleton } from '../components/Workspace'
import { loadPageData } from '../utils/requestControl'

export function Records({ load, children, pending }) {
  const [data, set] = useState(null),
    [error, fail] = useState(''),
    [retry, refresh] = useState(0)
  useEffect(
    () =>
      loadPageData(load, {
        onData: set,
        setError: fail,
        fallback: 'Could not load records. Check your connection and try again.',
      }),
    [load, retry],
  )
  if (error || data === null) {
    const notice = error ? (
      <Failure
        message={error}
        retry={() => {
          fail('')
          refresh((x) => x + 1)
        }}
      />
    ) : (
      <Skeleton count={6} />
    )
    return pending ? pending(notice) : notice
  }
  return children(data, set)
}

export function Person({ user, detail }) {
  return (
    <div className="ad-person">
      <span aria-hidden>{user?.username?.slice(0, 1).toUpperCase() || '?'}</span>
      <div>
        <strong dir="auto">{user?.username || 'Unavailable'}</strong>
        {detail && <small dir="auto">{detail}</small>}
      </div>
    </div>
  )
}
export function Metrics({ items }) {
  return (
    <div className="ad-metrics">
      {items.map(([label, value, hint, Icon, action, selected]) => {
        const Tag = typeof action === 'string' ? Link : action ? 'button' : 'div'
        return (
          <Tag
            key={label}
            className="ad-metric"
            {...(Tag === Link
              ? { to: action }
              : action
                ? { type: 'button', onClick: action, 'aria-pressed': selected }
                : {})}
          >
            <span>
              {Icon && <Icon size={18} />}
              {label}
            </span>
            <strong key={value}>{value}</strong>
            {hint && <small>{hint}</small>}
            {action && <ArrowUpRight size={16} />}
          </Tag>
        )
      })}
    </div>
  )
}

export function Filters({ value, onChange, placeholder, options = [], dates = false, reset }) {
  const [expanded, expand] = useState(false)
  const active = Object.entries(value).filter(([k, v]) => k !== 'q' && v).length
  const field = (key) => ({
    value: value[key] || '',
    onChange: (e) => onChange({ ...value, [key]: e.target.value }),
  })
  return (
    <div className={expanded ? 'ad-tools ad-filters expanded' : 'ad-tools ad-filters'}>
      <label className="ad-query">
        <Search size={18} />
        <input type="search" aria-label={placeholder} placeholder={placeholder} {...field('q')} />
      </label>
      <button className="ad-filter-toggle" aria-expanded={expanded} onClick={() => expand(!expanded)}>
        {expanded ? 'Hide filters' : 'Filters'}
        {active > 0 ? ' · ' + active : ''}
      </button>
      {options.map(([key, title, choices]) => (
        <select key={key} aria-label={title} {...field(key)}>
          <option value="">{title}</option>
          {choices.map((x) =>
            Array.isArray(x) ? (
              <option key={x[0]} value={x[0]}>
                {x[1]}
              </option>
            ) : (
              <option key={x} value={x}>
                {x}
              </option>
            ),
          )}
        </select>
      ))}
      {dates && (
        <>
          <label>
            From
            <input type="date" max={value.to} {...field('from')} />
          </label>
          <label>
            To
            <input type="date" min={value.from} {...field('to')} />
          </label>
        </>
      )}
      <button type="button" onClick={() => (reset ? reset() : onChange({}))}>
        Reset
      </button>
    </div>
  )
}

export function Table({
  rows,
  columns,
  label,
  card,
  empty = 'No matching records',
  hint = 'Try changing your search or filters.',
  size = 12,
}) {
  const [sort, order] = useState({}),
    [page, go] = useState(0)
  const pages = Math.ceil(rows.length / size),
    current = Math.min(page, Math.max(0, pages - 1))
  const by = columns.find((c) => c[0] === sort.key)?.[2]
  const sorted = by
    ? [...rows].sort(
        (a, b) =>
          sort.dir * String(by(a) ?? '').localeCompare(String(by(b) ?? ''), undefined, { numeric: true }),
      )
    : rows
  const visible = sorted.slice(current * size, (current + 1) * size)
  if (!rows.length)
    return (
      <Empty icon="search" title={empty}>
        {hint}
      </Empty>
    )
  return (
    <div className="ad-results">
      <div className="ad-pagination">
        <span role="status">
          {rows.length}{' '}
          {rows.length === 1 ? (label === 'classes' ? 'class' : label.replace(/s$/, '')) : label}
        </span>
        {!card && (
          <select
            className="ad-sort"
            aria-label="Sort results"
            value={sort.key ? sort.key + ':' + sort.dir : ''}
            onChange={(e) => {
              const x = e.target.value
              order(x ? { key: x.slice(0, x.indexOf(':')), dir: Number(x.split(':')[1]) } : {})
              go(0)
            }}
          >
            <option value="">Sort by</option>
            {columns
              .filter((c) => c[2])
              .flatMap(([k]) =>
                [1, -1].map((d) => (
                  <option key={k + d} value={k + ':' + d}>
                    {k} {d === 1 ? '↑' : '↓'}
                  </option>
                )),
              )}
          </select>
        )}
        {pages > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous page"
              disabled={!current}
              onClick={() => go(current - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            {current + 1} / {pages}
            <button
              type="button"
              aria-label="Next page"
              disabled={current === pages - 1}
              onClick={() => go(current + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>
      {card ? (
        <div className="ad-cards">{visible.map(card)}</div>
      ) : (
        <div className="ad-table">
          <table aria-label={label}>
            <thead>
              <tr>
                {columns.map(([key, , getter]) => {
                  const active = sort.key === key,
                    Icon = !active ? ArrowUpDown : sort.dir === 1 ? ArrowUp : ArrowDown
                  return (
                    <th
                      scope="col"
                      key={key}
                      aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}
                    >
                      {getter ? (
                        <button
                          type="button"
                          onClick={() => {
                            order({ key, dir: active ? -sort.dir : 1 })
                            go(0)
                          }}
                        >
                          {key}
                          <Icon size={14} />
                        </button>
                      ) : (
                        key
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row._id}>
                  {columns.map(([key, render]) => (
                    <td key={key} data-label={key}>
                      <div>{render(row)}</div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function Sheet({
  title,
  close,
  children,
  save,
  label = 'Save changes',
  success,
  dirty = false,
  wide = false,
  actions,
  disabled = false,
  confirm = false,
  danger = false,
  failed,
}) {
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [discard, ask] = useState(false)
  const alert = useRef(null)
  useEffect(() => {
    if (error) alert.current?.focus()
  }, [error])
  useEffect(() => {
    if (!dirty) return
    function warn(e) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function cancel(e) {
    e?.preventDefault()
    e?.stopPropagation()
    if (!busy) {
      if (dirty) ask(true)
      else close()
    }
  }
  async function submit(e) {
    e.preventDefault()
    e.stopPropagation()
    if (!save || busy || disabled) return
    setBusy(true)
    fail('')
    try {
      await save()
      if (success) toast.success(success)
      close()
    } catch (err) {
      fail(err.response?.data?.message || err.message || 'Could not save changes.')
      failed?.(err)
      setBusy(false)
    }
  }
  return createPortal(
    <Dialog
      className={'ad-sheet ' + (confirm ? 'ad-confirm' : wide ? 'ad-wide' : '')}
      title={title}
      onClose={cancel}
    >
      <form
        onSubmit={submit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target.type === 'search') e.preventDefault()
        }}
      >
        <div className="ad-body">
          <fieldset disabled={busy}>{children}</fieldset>
          {error && (
            <p tabIndex={-1} ref={alert} role="alert" className="error">
              {error}
            </p>
          )}
        </div>
        <footer>
          <button type="button" disabled={busy} onClick={cancel}>
            {save ? 'Cancel' : 'Close'}
          </button>
          {actions}
          {save && (
            <button className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy || disabled}>
              {busy ? 'Saving…' : label}
            </button>
          )}
        </footer>
      </form>
      {discard && (
        <Dialog
          className="ad-confirm"
          title="Discard unsaved changes?"
          onClose={(e) => {
            e?.stopPropagation()
            ask(false)
          }}
        >
          <footer>
            <button onClick={() => ask(false)}>Keep editing</button>
            <button className="btn-danger" onClick={close}>
              Discard changes
            </button>
          </footer>
        </Dialog>
      )}
    </Dialog>,
    document.querySelector('.app-shell'),
  )
}
