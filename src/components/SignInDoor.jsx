import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router'
import { BrandName } from './Brand'
import { createEntranceMotion, DURATION } from '../utils/signInMotion'
import '../styles/signInDoor.css'

// The opening is part of the drawing. Its transparent centre looks straight
// onto the routed page, without a screenshot, a second page or a live mask.
function Hall({ width, height, unit }) {
  const x = Math.ceil(width / unit / 2) + 4
  const y = Math.ceil(height / unit / 2) + 1
  const opening = 'M-9 12V-3a9 9 0 0 1 18 0v15Z'
  return (
    <svg className="signin-hall" viewBox={`-${x} -${y} ${2 * x} ${2 * y}`}
      style={{ width: `${x}em`, height: `${y}em` }}>
      <defs>
        <radialGradient id="hall-blue" gradientUnits="userSpaceOnUse" cx="1" cy="10" r="38">
          <stop stopColor="#90e6ff" />
          <stop offset=".35" stopColor="#377cfa" />
          <stop offset=".66" stopColor="#1643c4" />
          <stop offset="1" stopColor="#091e64" />
        </radialGradient>
        <linearGradient id="hall-rim" x2="0" y2="1">
          <stop stopColor="#b0ebff" stopOpacity=".06" />
          <stop offset=".78" stopColor="#8dd6ff" stopOpacity=".34" />
          <stop offset="1" stopColor="#abcfff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hall-ground" gradientUnits="userSpaceOnUse" x2="0" y1="12" y2={y}>
          <stop stopColor="#2963e6" stopOpacity="0" />
          <stop offset=".23" stopColor="#2460dd" stopOpacity=".65" />
          <stop offset="1" stopColor="#081e72" />
        </linearGradient>
        <radialGradient id="hall-pool">
          <stop stopColor="#bef8ff" />
          <stop offset="1" stopColor="#75caff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill="url(#hall-blue)" fillRule="evenodd"
        d={`M-${x} -${y}H${x}V${y}H-${x}Z${opening}`} />
      <path className="signin-seal" d={opening} fill="url(#hall-blue)" stroke="url(#hall-blue)" strokeWidth=".3" />
      {[15, 21, 30].map(r => (
        <path key={r} d={`M-${r} 13V-3a${r} ${r} 0 0 1 ${2 * r} 0v16`}
          fill="none" stroke="url(#hall-rim)" strokeWidth=".07" />
      ))}
      <path d={`M-${x} 12H${x}V${y}H-${x}Z`} fill="url(#hall-ground)" />
      <ellipse cy="12.15" rx="24" ry="1.8" opacity=".56" fill="url(#hall-pool)" />
    </svg>
  )
}

function Doorway() {
  return (
    <div className="signin-arrival">
      <div className="signin-tile" />
      <div className="signin-portal">
        <div className="signin-footing" />
        <div className="signin-beam" />
        <div className="signin-shadow" />
        <div className="signin-glass" />
        <BrandName className="signin-name" />
        <div className="signin-arch" />
        <svg className="signin-casing" viewBox="0 0 24 27" fill="none">
          <defs>
            <linearGradient id="casing" x2="1" y2=".4">
              <stop stopColor="#8fc2ff" />
              <stop offset=".38" stopColor="white" />
              <stop offset=".7" stopColor="#eff7ff" />
              <stop offset="1" stopColor="#a4ccff" />
            </linearGradient>
            <path id="arch" d="M2 27V12a10 10 0 0 1 20 0v15" pathLength="1" />
          </defs>
          <use href="#arch" stroke="#5d95e8" strokeWidth="2.15" />
          <use href="#arch" stroke="url(#casing)" strokeWidth="2" />
          <use href="#arch" stroke="#f7fcff" strokeWidth="1.35" />
          <use href="#arch" stroke="url(#casing)" strokeWidth="1.18" />
          <use href="#arch" className="signin-glint" stroke="white" strokeWidth=".56"
            strokeDasharray=".17 1.2" />
        </svg>
        <div className="signin-hinge">
          <div className="signin-door">
            <div className="signin-panel">
              <div className="signin-sheen" />
              <div className="signin-handle" />
            </div>
            <div className="signin-edge">
              {/* Continue the thickness around the curved latch edge. */}
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} style={{ transform: `rotate(${-5 - 10 * i}deg) translateX(8.966em) rotateY(90deg)` }} />
              ))}
            </div>
            <div className="signin-panel signin-back">
              <div className="signin-handle" />
            </div>
          </div>
        </div>
        <div className="signin-dust"><i /><i /><i /><i /></div>
      </div>
    </div>
  )
}

export default function SignInDoor({ entrance, onEnter, onFinish }) {
  const scene = useRef(null)
  const motion = useRef(null)
  const { pathname } = useLocation()
  const enter = useEffectEvent(onEnter)
  const finish = useEffectEvent(onFinish)

  useLayoutEffect(() => {
    const timeline = createEntranceMotion(scene.current, entrance)
    motion.current = timeline
    let active = true
    function end() {
      if (!active) return
      active = false
      finish()
    }
    function skip(event) {
      if (event.key === 'Escape') end()
    }

    // The authenticated route mounts as soon as the panel covers the form.
    // A cancelled animation, a background tab or a stalled timeline must
    // never leave the page inert.
    // Sample only the opening beats. Drop secondary detail before the
    // hinge moves if the compositor is already missing frames.
    const stage=scene.current
    let request, previous, slow=0, samples=0
    function sample(time) {
      if (!active) return
      if (time-previous>32) slow++
      previous=time
      if (slow>=4) stage.classList.add('signin-lite')
      else if (++samples<10) request=requestAnimationFrame(sample)
    }
    if (navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4) stage.classList.add('signin-lite')
    else request=requestAnimationFrame(sample)
    const timeout = window.setTimeout(end, DURATION + 350)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    window.addEventListener('keydown', skip)
    window.addEventListener('resize', end)
    document.addEventListener('visibilitychange', end)
    reduced.addEventListener('change', end)
    try {
      const { covered, complete } = timeline.start()
      covered.then(() => { if (active) enter() }, end)
      complete.then(end, end)
    } catch {
      // As with a rejected animation promise, respect cleanup if React
      // discards this effect before a synchronous failure is handled.
      queueMicrotask(end)
    }
    return () => {
      active = false
      cancelAnimationFrame(request)
      window.clearTimeout(timeout)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('resize', end)
      document.removeEventListener('visibilitychange', end)
      reduced.removeEventListener('change', end)
      timeline.cancel()
    }
  }, [entrance])

  useLayoutEffect(() => {
    if (pathname === '/sign-in') return
    try {
      motion.current.reveal()
    } catch {
      finish()
    }
  }, [pathname])

  return createPortal(
    <div className="signin-scene" style={{ fontSize: `${entrance.unit}px` }} ref={scene}>
      <div className="signin-cover" aria-hidden="true" />
      <div className="signin-camera" aria-hidden="true">
        <Hall {...entrance} />
        <div className="signin-lift"><Doorway /></div>
      </div>
      <button type="button" className="signin-skip" aria-label="Skip animation" onClick={onFinish}>Skip</button>
    </div>,
    document.body,
  )
}
