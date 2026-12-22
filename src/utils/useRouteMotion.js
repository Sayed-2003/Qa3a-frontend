import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router'

export function useRouteMotion() {
  const { pathname, hash, state } = useLocation()
  const navigationType = useNavigationType()
  const navigate = useNavigate()
  const pending = useRef(null)
  const previous = useRef(pathname)
  useLayoutEffect(() => {
    if (previous.current !== pathname && navigationType !== 'POP' && !hash && !state?.directory) {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    previous.current = pathname
  }, [pathname, navigationType, hash, state])

  useLayoutEffect(() => {
    const current = pending.current
    if (current && current.destination !== pathname) current.transition.skipTransition()
    current?.ready?.()
    if (!document.startViewTransition) return
    function follow(event) {
      // Only the shared classroom photo needs a snapshot. Keep the navbar live.
      const link = event.target.closest('.classroom-card a, .room-back, .cx-card a, .cx-back')
      if (
        !link ||
        link.closest('dialog') ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        link.pathname === pathname ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return
      event.preventDefault()
      pending.current?.transition.skipTransition()
      pending.current?.ready?.()
      const id =
        link.closest('.classroom-card, .cx-card')?.dataset.id ||
        link.dataset.classId ||
        (link.matches('.room-back') && document.querySelector('.room-banner')?.dataset.roomPhoto)
      const request = { destination: link.pathname }
      function markPhoto() {
        if (!id) return
        const photo = document.querySelector('[data-room-photo="' + CSS.escape(id) + '"]')
        if (photo) photo.style.viewTransitionName = 'selected-room'
      }
      function clearPhoto() {
        document
          .querySelectorAll('[data-room-photo]')
          .forEach((el) => el.style.removeProperty('view-transition-name'))
      }
      clearPhoto()
      markPhoto()
      pending.current = request
      request.transition = document.startViewTransition(
        () =>
          new Promise((resolve) => {
            if (pending.current !== request) return resolve()
            const timer = setTimeout(resolve, 350)
            request.ready = () => {
              clearTimeout(timer)
              markPhoto()
              resolve()
            }
            navigate(link.pathname + link.search, {
              state: { directory: !link.closest('.cx-card'), roomTransition: true },
            })
          }),
      )
      request.transition.finished.finally(() => {
        if (pending.current === request) {
          clearPhoto()
          pending.current = null
        }
      })
    }
    document.addEventListener('click', follow, true)
    return () => document.removeEventListener('click', follow, true)
  }, [pathname, navigate])
}
