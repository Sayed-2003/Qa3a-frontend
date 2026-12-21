import { useEffect, useLayoutEffect, useEffectEvent, useRef, useState } from 'react'

function mergeMessages(current, incoming) {
  const byId = new Map([...current, ...incoming].map((message) => [message.id, message]))
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
}

function request(socket, event, payload) {
  return new Promise((resolve, reject) => {
    socket.timeout(5000).emit(event, payload, (err, response) => {
      if (err) return reject(new Error('The chat request timed out. Please try again.'))
      if (!response?.ok) return reject(new Error(response?.message || 'Chat is unavailable.'))
      resolve(response)
    })
  })
}

function VideoCallChat({ socket, joined, user, open, onUnread }) {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [sending, setSending] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const messagesRef = useRef([])
  const initializedRef = useRef(false)

  const log = useRef(null)
  const stick = useRef(true)
  const anchor = useRef(null)
  const incoming = useEffectEvent((message) => {
    if (!open && message.sender?.id !== user._id) onUnread((n) => n + 1)
  })
  useLayoutEffect(() => {
    const list = log.current
    if (!open) return
    if (anchor.current) {
      list.scrollTop = anchor.current.top + list.scrollHeight - anchor.current.height
      anchor.current = null
    } else if (stick.current) list.scrollTop = list.scrollHeight
  }, [messages, open])

  useEffect(() => {
    if (!socket) return
    function receive(message) {
      if (messagesRef.current.some((m) => m.id === message.id)) return
      incoming(message)
      messagesRef.current = mergeMessages(messagesRef.current, [message])
      setMessages(messagesRef.current)
    }
    function revoke(response) {
      setError(response?.message || 'Your chat access is no longer available.')
    }
    socket.on('video-chat:message', receive)
    socket.on('video-chat:access-revoked', revoke)
    return () => {
      socket.off('video-chat:message', receive)
      socket.off('video-chat:access-revoked', revoke)
    }
  }, [socket])

  useEffect(() => {
    if (!socket || !joined) return
    let cancelled = false
    async function sync() {
      setSyncing(true)
      setError('')
      const anchor = messagesRef.current.at(-1)?.id
      let before
      let hasNextPage
      try {
        do {
          const page = await request(socket, 'video-chat:history', before ? { before } : {})
          if (cancelled) return
          messagesRef.current = mergeMessages(messagesRef.current, page.messages)
          setMessages(messagesRef.current)
          if (!initializedRef.current) {
            setHasMore(page.hasMore)
            initializedRef.current = true
            break
          }
          if (anchor && page.messages.some((message) => message.id === anchor)) break
          before = page.messages[0]?.id
          hasNextPage = Boolean(page.hasMore && before)
        } while (hasNextPage)
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setSyncing(false)
      }
    }
    sync()
    return () => {
      cancelled = true
    }
  }, [socket, joined, retryCount])

  async function loadOlder() {
    const before = messagesRef.current[0]?.id
    if (!before || !socket || !joined) return
    setLoadingOlder(true)
    try {
      const response = await request(socket, 'video-chat:history', { before })
      if (log.current?.offsetHeight)
        anchor.current = { top: log.current.scrollTop, height: log.current.scrollHeight }
      messagesRef.current = mergeMessages(messagesRef.current, response.messages)
      setMessages(messagesRef.current)
      setHasMore(response.hasMore)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingOlder(false)
    }
  }

  async function send(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || !joined || sending) return
    setSending(true)
    try {
      const response = await request(socket, 'video-chat:send', { text })
      stick.current = true
      messagesRef.current = mergeMessages(messagesRef.current, [response.message])
      setMessages(messagesRef.current)
      setDraft('')
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div hidden={!open} className="meeting-chat" aria-label="Video call chat">
      <p role="status">{!joined ? 'Join the call to chat.' : syncing ? 'Loading messages...' : ''}</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {error && joined && (
        <button type="button" onClick={() => setRetryCount((value) => value + 1)}>
          Retry chat
        </button>
      )}
      {hasMore && (
        <button type="button" onClick={loadOlder} disabled={!joined || loadingOlder}>
          Load older messages
        </button>
      )}
      <div
        className="meeting-chat__messages"
        ref={log}
        onScroll={({ currentTarget: list }) => {
          stick.current = list.scrollHeight - list.scrollTop - list.clientHeight < 56
        }}
        role="log"
        aria-label="Messages"
        aria-live="polite"
      >
        {messages.length === 0 && <p>No messages yet.</p>}
        {messages.map((message, i) => (
          <article
            data-own={message.sender?.id === user._id}
            className="meeting-chat__message"
            key={message.id}
          >
            {(i === 0 || messages[i - 1].sender?.id !== message.sender?.id) && (
              <strong>
                {message.sender?.id === user?._id ? 'You' : message.sender?.username || 'Unknown user'}
              </strong>
            )}
            <time dateTime={message.createdAt}>
              {new Date(message.createdAt).toLocaleTimeString([], {
                timeZone: 'Asia/Bahrain',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </time>
            <p>{message.text}</p>
          </article>
        ))}
      </div>
      <form className="meeting-chat__form" onSubmit={send}>
        <textarea
          aria-label="Message"
          rows="2"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              event.currentTarget.form.requestSubmit()
            }
          }}
          id="video-chat-message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={500}
          readOnly={sending}
          disabled={!joined}
          placeholder="Message the class"
        />
        <button disabled={!joined || sending || !draft.trim()}>{sending ? 'Sending...' : 'Send'}</button>
      </form>
    </div>
  )
}

export default VideoCallChat
