import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'

export function useRouteMotion() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const pending = useRef(null)
  useLayoutEffect(() => {
    pending.current?.ready?.()
    if (!document.startViewTransition) return
    function follow(event) {
      const link = event.target.closest('.rail-links a, .classroom-card a, .room-back')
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
        link.closest('.classroom-card')?.dataset.id ||
        (link.matches('.room-back') && document.querySelector('.room-banner')?.dataset.roomPhoto)
      const request = {}
      document.documentElement.dataset.pageMotion = ''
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
              state: { directory: link.matches('.room-back, .classroom-card a') },
            })
          }),
      )
      request.transition.finished.finally(() => {
        if (pending.current === request) {
          delete document.documentElement.dataset.pageMotion
          clearPhoto()
          pending.current = null
        }
      })
    }
    document.addEventListener('click', follow, true)
    return () => document.removeEventListener('click', follow, true)
  }, [pathname, navigate])
}
