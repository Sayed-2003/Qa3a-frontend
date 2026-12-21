export const DURATION = 2440
const glide = 'cubic-bezier(.34,0,.24,1)'
const settle = 'cubic-bezier(.2,.8,.25,1)'
const swing = 'cubic-bezier(.38,.03,.19,1)'
const push = 'cubic-bezier(.47,.04,.34,1)'

export function measureEntrance(aside) {
  if (!aside?.isConnected || !Element.prototype.animate || document.hidden ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    navigator.hardwareConcurrency <= 2 || navigator.deviceMemory <= 2 ||
    navigator.connection?.saveData || !CSS.supports('transform-style', 'preserve-3d') ||
    !CSS.supports('translate', '0 1px')) return null

  const logo = aside.querySelector('.brand-mark')?.getBoundingClientRect()
  const panel = aside.getBoundingClientRect()
  const width = window.innerWidth
  const height = window.innerHeight
  if (!logo?.width || !panel.width || !panel.height || !height || !width) return null

  // One em in the scene is one unit in the 44 × 44 favicon viewBox.
  const unit = Math.min(height, width * 1.13) / 44
  return { logo, panel, unit, width, height, shell: aside.closest('.app-shell') }
}

// Sample the projected free corner of the leaf once, before playback. The
// floor shadow follows that corner and the beam fills the uncovered width.
// All three tracks run on the compositor with the same timing curve.
function swingFrames() {
  const door = [], light = [], shadow = [], sheen = []
  const distance = 72
  const span = 18
  for (let i = 0; i <= 30; i++) {
    const degrees = 112 * i / 30
    const a = degrees * Math.PI / 180
    const perspective = distance / (distance - span * Math.sin(a))
    const x = .5 + (Math.cos(a) - .5) * perspective
    const y = 12 * (perspective - 1) / span
    const gap = Math.min(1, Math.max(0, 1 - x))
    door.push({ transform: `rotateY(${-degrees}deg)` })
    shadow.push({ transform: `matrix(${x},${y},0,1,0,0)`, opacity: .38 + .42 * gap })
    light.push({ transform: `scaleX(${gap})`, opacity: Math.min(1, gap * 6) })
    sheen.push({ transform: `translateX(${-110 + 235 * Math.sin(a)}%)` })
  }
  return { door, light, shadow, sheen }
}

const frames = swingFrames()

export function createEntranceMotion(scene, { logo, panel, unit, width, height, shell }) {
  let speed = 1
  try {
    if (sessionStorage.getItem('qa-entered')) speed = 2.6
  } catch { /* The full entrance works without storage. */ }
  const tracks = []
  let clock
  const offset = 2.25 * unit
  const depth = Math.max(width, height) / (15 * unit)
  const camera = (x, zoom) =>
    `perspective(72em) translateZ(${72 * (1 - 1 / zoom)}em) translateX(${x}px)`
  const frame = (x, y, scale) => `translate3d(${x}px,${y}px,0) scale(${scale})`

  function animate(target, keyframes, start, end, easing = glide, fill = 'both') {
    const element = typeof target === 'string' ? scene.querySelector(target) : target
    const track = element.animate(keyframes, {
      delay: start / speed, duration: (end - start) / speed, easing, fill,
    })
    // Elements mounted by React Router join the running document timeline.
    if (clock?.startTime != null) track.startTime = clock.startTime
    tracks.push(track)
    return track
  }

  function start() {
    const dx = logo.left + logo.width / 2 - width / 2
    // A short landscape viewport can scroll the mark completely off screen.
    const dy = Math.max(logo.top, -logo.height) + logo.height / 2 - height / 2
    const panelTop = Math.max(panel.top, -panel.height)
    const mark = (logo.width - 6) / logo.width
    const direction = panel.left + panel.width / 2 > width / 2 ? -1 : 1
    const pane = shell.querySelector('.auth-pane')
    animate(pane, {
      opacity: [1, 0], transform: ['none', frame(24 * direction, 10, .96)],
    }, 0, 250)
    animate(shell.querySelector('.auth-scene'), {
      opacity: [1, 0], transform: ['none', 'scale(1.08)'],
    }, 0, 240)
    const radius = parseFloat(getComputedStyle(shell.querySelector('.auth-aside')).borderRadius)
    const cover = animate('.signin-cover', [
      {
        transform: `translate(${panel.left}px,${panelTop}px) scale(${2 * panel.width / width},${2 * panel.height / height})`,
        clipPath: `inset(0 round ${radius * width / panel.width / 2}px / ${radius * height / panel.height / 2}px)`,
      },
      { transform: 'translate(0px,0px) scale(2,2)', clipPath: 'inset(0 round 0px)' },
    ], 80, 405, 'cubic-bezier(.47,0,.22,1)')
    animate('.signin-cover', [
      { opacity: 0, easing: glide }, { opacity: 1, offset: .26 },
      { opacity: 1, offset: .95 }, { opacity: 0 },
    ], 0, 750, 'linear')
    animate('.signin-hall', { opacity: [0, 1] }, 310, 665)
    animate('.signin-seal', { opacity: [1, 0] }, 850, 895)

    // Let the mark lift off at its original size before opening the outline.
    animate('.signin-lift', {
      transform: [frame(dx, dy, 1), frame(0, 0, 1)],
    }, 0, 945, 'cubic-bezier(.4,0,.32,1)')
    animate('.signin-arrival', { transform: [`scale(${logo.width / (44 * unit)})`, 'scale(1)'] }, 210, 955)
    animate('.signin-tile', { opacity: [1, 0] }, 355, 570)
    animate('.signin-portal', { transform: [`scale(${mark})`, 'scale(1)'] }, 420, 845)
    animate('.signin-arch', { opacity: [1, 0] }, 490, 800)
    animate('.signin-casing', { opacity: [0, 1] }, 480, 680)
    animate('.signin-glint', { strokeDashoffset: [.2, -1.02], opacity: [0, 1, 0] }, 535, 1080)
    // Release the clip before the door leaves the plane of the arch.
    animate('.signin-hinge', [
      { transform: 'scaleY(1.125)', clipPath: 'polygon(33.33% 37%,72.22% 25.93%,72.22% 100%,33.33% 88.89%)' },
      { transform: 'scaleY(1.03)', clipPath: 'polygon(9% 0%,92% 0%,92% 100%,9% 97%)', offset: .65 },
      { transform: 'scaleY(1)', clipPath: 'polygon(0% 0%,100% 0%,100% 100%,0% 100%)' },
    ], 430, 790, glide, 'backwards')
    for (const surface of scene.querySelectorAll('.signin-panel, .signin-edge')) {
      animate(surface, { opacity: [0, 1] }, 570, 850)
    }
    animate('.signin-footing', { opacity: [0, 1, .4] }, 710, 1280)

    animate('.signin-handle', { transform: ['rotate(0)', 'rotate(-16deg)', 'rotate(0)'] }, 825, 1095)
    animate('.signin-door', { transform: ['rotateY(0)', 'rotateY(1.4deg)', 'rotateY(0)'] },
      860, 945, glide, 'backwards')
    animate('.signin-door', frames.door, 945, 1580, swing, 'forwards')
    animate('.signin-shadow', frames.shadow, 945, 1580, swing)
    animate('.signin-beam', frames.light, 945, 1580, swing)
    animate('.signin-sheen', frames.sheen, 945, 1580, swing)
    animate('.signin-glass', { opacity: [0, 1, .12, 0] }, 895, 1540)
    animate('.signin-name', { opacity: [0, 1], translate: ['0 .22em', '0 0'] }, 1040, 1260)
    animate('.signin-name', { opacity: [1, 0], translate: ['0 0', '0 -.32em'] }, 1470, 1740, glide, 'forwards')
    animate('.signin-dust', { opacity: [0, .8, 0], transform: ['none', 'translate(1em,-3em)'] }, 1060, 1650)
    animate('.signin-skip', [
      { opacity: 0 }, { opacity: 1, offset: .18 }, { opacity: 1, offset: .83 }, { opacity: 0 },
    ], 360, 1850, 'linear')

    // A small lateral dolly clears the leaf, then a perspective push carries
    // the near frame past the viewer while the distant classroom catches up.
    animate('.signin-camera', [
      { transform: camera(0, 1), easing: glide },
      { transform: camera(offset, 1.045), offset: .35, easing: push },
      { transform: camera(0, depth) },
    ], 1030, 2040, 'linear')
    clock = animate(scene, [
      { opacity: 1 }, { opacity: 1, offset: 1750 / DURATION, easing: glide },
      { opacity: 0, offset: 2010 / DURATION }, { opacity: 0 },
    ], 0, DURATION, 'linear')
    return { covered: cover.finished, complete: clock.finished }
  }

  function reveal() {
    const room = shell.querySelector('.campus-scene')
    const rect = room?.getBoundingClientRect()
    const x = rect ? width / 2 - rect.left - rect.width / 2 : 0
    // For deep links the destination can be many screens tall. Anchor the
    // preview to its top so the real heading stays in the opening.
    const y = rect ? height / 2 - rect.top - rect.height / 2 - window.scrollY : height / 2 - 7 * unit
    const preview = rect ? 18.5 * unit / rect.width : 16.5 * unit / width
    animate(room || shell, [
      { transform: frame(x, y + 2 * unit, preview), easing: glide },
      { transform: frame(x + offset, y + 2 * unit, preview * 1.04), offset: .29, easing: push },
      { transform: frame(0, 0, 1) },
    ], 1030, 2240, 'linear')

    const nav = shell.querySelector('nav')
    if (nav && room) {
      const sign = getComputedStyle(shell).direction === 'rtl' ? 1 : -1
      animate(nav, { opacity: [0, 1], translate: [`${sign * 18}px 0`, '0 0'] }, 1810, 2220, settle)
    }
    const items = room
      ? '.welcome > div:first-child > *, .campus-scene span, #how-it-works'
      : '.dashboard-hero, .dashboard-card, .quick-links'
    shell.querySelectorAll(items).forEach((item, i) => {
      const start = 1840 + Math.min(i, 5) * 52
      animate(item, { opacity: [room ? 0 : .85, 1], translate: ['0 14px', '0 0'] }, start, start + 340, settle)
    })
  }

  return {
    start, reveal,
    cancel() { tracks.forEach(track => track.cancel()) },
  }
}
