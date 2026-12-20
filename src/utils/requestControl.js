export const CALL_REFRESH_MS = 30_000
export const NOTIFICATION_REFRESH_MS = 120_000

// Share simultaneous reads only. A later visit must get fresh booking data.
export function createReadPool(client, getSession) {
  const pending = new Map()

  function get(url, config) {
    const key = JSON.stringify([getSession(), client.getUri({ ...config, url })])
    if (!pending.has(key)) {
      const request = client.get(url, config).finally(() => {
        if (pending.get(key) === request) pending.delete(key)
      })
      pending.set(key, request)
    }
    return pending.get(key)
  }

  return { get, clear: () => pending.clear() }
}

// The cross-origin API may not expose Retry-After to JavaScript.
export function retryTime(headers, now = Date.now()) {
  const value = headers?.['retry-after'] ?? headers?.['ratelimit-reset']
  if (Number(value) > 0) return now + Math.ceil(Number(value) * 1000)
  const date = Date.parse(value)
  return date > now ? date : now + 60_000
}

// Schedule from completion, not start, so a slow request never overlaps the next.
// With no interval this is a one-time read that recovers from a 429.
export function refreshWhenVisible(load, { interval, onData, onError }) {
  let timer
  let stopped = false
  let running = false
  let due = 0
  let refreshPending = false

  function schedule() {
    clearTimeout(timer)
    if (stopped || running || document.hidden || due === null) return
    timer = setTimeout(run, Math.max(0, due - Date.now()))
  }

  async function run() {
    if (stopped || document.hidden || running) return
    running = true
    let delay = interval
    try {
      const data = await load()
      if (!stopped) onData(data)
    } catch (error) {
      if (error.retryAt) delay = Math.max(1000, error.retryAt - Date.now())
      if (!stopped) onError?.(error)
    } finally {
      running = false
      due = refreshPending ? 0 : (delay ? Date.now() + delay : null)
      refreshPending = false
      schedule()
    }
  }

  function refresh() {
    if (running) {
      refreshPending = true
      return
    }
    due = 0
    schedule()
  }

  document.addEventListener('visibilitychange', schedule)
  schedule()

  return {
    refresh,
    stop() {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    },
  }
}

// Return the cleanup function directly for React effects. Only use this for reads.
export function loadPageData(load, { onData, setError, setLoading, fallback }) {
  return refreshWhenVisible(load, {
    onData(data) {
      onData(data)
      setError('')
      setLoading?.(false)
    },
    onError(error) {
      const message = error.retryAt
        ? 'Request limit reached. Automatic retry at ' + new Date(error.retryAt).toLocaleTimeString() + '.'
        : error.response?.data?.message || fallback
      setError(message)
      setLoading?.(false)
    },
  }).stop
}
