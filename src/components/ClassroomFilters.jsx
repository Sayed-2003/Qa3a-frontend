import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  ChevronDown,
  CircleDot,
  Monitor,
  Presentation,
  Projector,
  Search,
  SlidersHorizontal,
  Snowflake,
  SquarePen,
  Users,
  X,
} from 'lucide-react'
import { Dialog } from './Workspace'
import { EQUIPMENT } from '../utils/equipment'

const equipmentIcons = {
  projector: Projector,
  computers: Monitor,
  whiteboard: SquarePen,
  ac: Snowflake,
  smartBoard: Presentation,
}

function EquipmentMenu({ equipment, toggle, count }) {
  const [open, setOpen] = useState(false)
  const menu = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return
    function closeOutside(event) {
      if (!menu.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [open])

  function handleKeyDown(event) {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      trigger.current.focus()
    }
  }

  return (
    <div className="equipment-menu" ref={menu} onKeyDown={handleKeyDown}>
      <button
        type="button"
        ref={trigger}
        aria-expanded={open}
        aria-controls="equipment-options"
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Equipment
        {count > 0 && <span>{count}</span>}
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <div id="equipment-options" role="group" aria-label="Required equipment" hidden={!open}>
        {EQUIPMENT.map(({ key, label }) => {
          const Icon = equipmentIcons[key]
          return (
            <label key={key}>
              <Icon size={16} aria-hidden="true" />
              {label}
              <input
                type="checkbox"
                name={key}
                checked={Boolean(equipment[key])}
                onChange={() => toggle(key)}
              />
            </label>
          )
        })}
      </div>
    </div>
  )
}

export default function ClassroomFilters({ filters, setFilters, buildings, onReset, children }) {
  const [sheet, setSheet] = useState(false)
  const selected = EQUIPMENT.filter(({ key }) => filters.equipment[key])
  const active =
    filters.search || filters.building || filters.minCapacity || filters.status || selected.length > 0

  function change(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value })
  }

  function toggle(key) {
    setFilters({ ...filters, equipment: { ...filters.equipment, [key]: !filters.equipment[key] } })
  }

  const controls = (
    <form className="room-filters" role="search" aria-label="Classrooms" onSubmit={(e) => e.preventDefault()}>
      <label className="room-search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          name="search"
          aria-label="Search by classroom or building"
          placeholder="Search rooms or buildings"
          value={filters.search}
          onChange={change}
        />
      </label>
      <label>
        <Building2 size={16} aria-hidden="true" />
        <select name="building" aria-label="Building" value={filters.building} onChange={change}>
          <option value="">All buildings</option>
          {buildings.map((building) => (
            <option key={building}>{building}</option>
          ))}
        </select>
      </label>
      <label>
        <Users size={16} aria-hidden="true" />
        <input
          type="number"
          min="1"
          name="minCapacity"
          aria-label="Minimum seats"
          placeholder="Min seats"
          value={filters.minCapacity}
          onChange={change}
        />
        {filters.minCapacity && <span>seats min.</span>}
      </label>
      <label>
        <CircleDot size={16} aria-hidden="true" />
        <select name="status" aria-label="Status" value={filters.status} onChange={change}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="maintenance">Maintenance</option>
        </select>
      </label>
      <EquipmentMenu equipment={filters.equipment} toggle={toggle} count={selected.length} />
    </form>
  )
  return (
    <>
      <button className="show-filters" type="button" onClick={() => setSheet(true)}>
        <SlidersHorizontal size={18} />
        Search and filter classrooms
      </button>
      {sheet ? (
        <Dialog title="Filter classrooms" className="filter-sheet" onClose={() => setSheet(false)}>
          {controls}
          <div className="actions">
            <button onClick={onReset}>Reset</button>
            <button className="btn-primary" onClick={() => setSheet(false)}>
              Show results
            </button>
            {children}
          </div>
        </Dialog>
      ) : (
        controls
      )}
      <div className="room-filter-summary">
        {['search', 'building', 'minCapacity', 'status']
          .filter((key) => filters[key])
          .map((key) => (
            <button key={key} onClick={() => setFilters({ ...filters, [key]: '' })}>
              {key === 'minCapacity' ? filters[key] + '+ seats' : filters[key]}
              <X size={14} />
            </button>
          ))}
        {children}
        {selected.map(({ key, label }) => (
          <button key={key} type="button" onClick={() => toggle(key)} aria-label={'Remove ' + label}>
            {label} <X size={13} />
          </button>
        ))}
        {active && (
          <button className="clear-filters" type="button" onClick={onReset}>
            Clear filters
          </button>
        )}
      </div>
    </>
  )
}
