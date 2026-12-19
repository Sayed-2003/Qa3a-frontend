import { useEffect, useRef, useState } from "react"
import toast from "react-hot-toast"
import { Link, useParams } from "react-router"
import { createClassChatSocket, fetchClassChatHistory } from "../services/classChatService"

const MAX_MESSAGE_LENGTH = 500

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback
}

function formatMessageTime(value) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

function ClassChatPage({ user }) {
  const { bookingId } = useParams()
  const [booking, setBooking] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [connectionStatus, setConnectionStatus] = useState("Connecting...")
  const [joined, setJoined] = useState(false)
  const [sending, setSending] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const socketRef = useRef(null)
  const messagesRef = useRef([])

  function mergeMessages(incoming) {
    const byId = new Map([...messagesRef.current, ...incoming].map((message) => [message.id, message]))
    const merged = [...byId.values()].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    )
    messagesRef.current = merged
    setMessages(merged)
  }

  useEffect(() => {
    let mounted = true
    let connectionAttempt = 0
    let closeTimer
    const socket = createClassChatSocket()
    socketRef.current = socket

    function addMessage(message) {
      if (mounted) mergeMessages([message])
    }

    function joinChat() {
      const attempt = ++connectionAttempt
      setConnectionStatus("Joining class chat...")
      socket.timeout(5000).emit("chat:join", { bookingId }, async (timeoutError, response) => {
        if (!mounted || attempt !== connectionAttempt) return
        if (timeoutError || !response?.ok) {
          const message = response?.message || "Unable to join the class chat"
          setError(message)
          setConnectionStatus("Unavailable")
          setJoined(false)
          toast.error(message)
          return
        }
        try {
          // Join first, then fill the gap since the last message; merge duplicates by ID.
          const anchor = messagesRef.current.at(-1)?.id
          let before
          let page
          do {
            page = await fetchClassChatHistory(bookingId, before)
            if (!mounted || attempt !== connectionAttempt) return
            mergeMessages(page.messages)
            if (anchor && page.messages.some((message) => message.id === anchor)) break
            before = page.messages[0]?.id
          } while (page.hasMore && before)
          setError("")
          setConnectionStatus("Live")
          setJoined(true)
        } catch (err) {
          if (!mounted || attempt !== connectionAttempt) return
          setError(getErrorMessage(err, "Unable to synchronize messages"))
          setConnectionStatus("Unavailable")
          setJoined(false)
        }
      })
    }

    function handleConnectError() {
      if (!mounted) return
      setConnectionStatus("Unavailable")
      setJoined(false)
    }

    function handleDisconnect() {
      if (!mounted) return
      connectionAttempt++
      setConnectionStatus("Reconnecting...")
      setJoined(false)
    }

    function handleAccessRevoked(response) {
      connectionAttempt++
      setJoined(false)
      setConnectionStatus("Unavailable")
      setError(response?.message || "You no longer have access to this class chat")
    }

    function handleReconnectFailed() {
      if (mounted) setConnectionStatus("Unavailable")
    }

    socket.on("connect", joinChat)
    socket.on("connect_error", handleConnectError)
    socket.on("disconnect", handleDisconnect)
    socket.on("chat:message", addMessage)
    socket.on("chat:access-revoked", handleAccessRevoked)
    socket.io.on("reconnect_failed", handleReconnectFailed)

    async function startChat() {
      try {
        const response = await fetchClassChatHistory(bookingId)
        if (!mounted) return
        setBooking(response.booking)
        mergeMessages(response.messages)
        setHasMore(response.hasMore)
        setLoading(false)
        if (response.active) {
          socket.connect()
          closeTimer = setTimeout(() => {
            socket.disconnect()
            setJoined(false)
            setConnectionStatus("Class ended — history is read-only")
          }, Math.max(0, new Date(response.closesAt).getTime() - Date.now() + 1))
        } else setConnectionStatus("Class ended — history is read-only")
      } catch (err) {
        if (!mounted) return
        const message = getErrorMessage(err, "Unable to load the class chat")
        setError(message)
        setLoading(false)
        setConnectionStatus("Unavailable")
      }
    }

    startChat()

    return () => {
      mounted = false
      clearTimeout(closeTimer)
      socket.io.off("reconnect_failed", handleReconnectFailed)
      socket.disconnect()
      if (socketRef.current === socket) socketRef.current = null
    }
  }, [bookingId])

  async function loadOlder() {
    const before = messagesRef.current[0]?.id
    if (!before || loadingOlder) return
    setLoadingOlder(true)
    try {
      const response = await fetchClassChatHistory(bookingId, before)
      mergeMessages(response.messages)
      setHasMore(response.hasMore)
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to load older messages"))
    } finally {
      setLoadingOlder(false)
    }
  }

  function retryConnection() {
    const socket = socketRef.current
    if (!socket) return
    socket.disconnect()
    socket.connect()
  }

  function handleSubmit(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending) return

    const socket = socketRef.current
    if (!socket?.connected || !joined) {
      toast.error("The class chat is not connected yet.")
      return
    }

    setSending(true)
    socket.timeout(5000).emit("chat:send", { bookingId, text }, (timeoutError, response) => {
      setSending(false)
      if (timeoutError || !response?.ok) {
        toast.error(response?.message || "Unable to send your message")
        return
      }
      setDraft("")
    })
  }

  return (
    <main className="class-chat-page">
      <Link to="/attendance/me">Back to My Attendance</Link>
      <h1>Class Chat</h1>

      {booking && (
        <>
          <h2>{booking.purpose}</h2>
          <p>
            {booking.classroom?.name || "Classroom"} · {booking.startTime} - {booking.endTime}
          </p>
        </>
      )}

      <p className={`chat-connection chat-connection--${joined ? "live" : "offline"}`}>
        Status: {connectionStatus}
      </p>

      {loading && <p>Loading class chat...</p>}
      {error && <p className="error">{error}</p>}

      {connectionStatus === "Unavailable" && booking && (
        <button type="button" onClick={retryConnection}>Retry connection</button>
      )}
      {error && !booking && (
        <button type="button" onClick={() => window.location.reload()}>Try again</button>
      )}

      {!loading && !error && (
        <section className="class-chat" aria-label="Class messages">
          {hasMore && (
            <button type="button" onClick={loadOlder} disabled={loadingOlder}>
              {loadingOlder ? "Loading..." : "Load older messages"}
            </button>
          )}
          <div className="class-chat__messages" aria-live="polite">
            {messages.length === 0 ? (
              <p className="class-chat__empty">No messages yet. Start the conversation.</p>
            ) : (
              messages.map((message) => {
                const isOwnMessage = message.sender?.id === user?._id
                return (
                  <article
                    className={`class-chat__message${isOwnMessage ? " class-chat__message--own" : ""}`}
                    key={message.id}
                  >
                    <div className="class-chat__message-meta">
                      <strong>{isOwnMessage ? "You" : message.sender?.username || "Unknown user"}</strong>
                      <time dateTime={message.createdAt}>{formatMessageTime(message.createdAt)}</time>
                    </div>
                    <p>{message.text}</p>
                  </article>
                )
              })
            )}
          </div>

          <form className="class-chat__form" onSubmit={handleSubmit}>
            <label htmlFor="chat-message">Message</label>
            <textarea
              id="chat-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Write a message to the class"
              disabled={!joined || sending}
              required
            />
            <div className="class-chat__form-footer">
              <span>{draft.length}/{MAX_MESSAGE_LENGTH}</span>
              <button type="submit" disabled={!joined || sending || !draft.trim()}>
                {sending ? "Sending..." : "Send"}
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  )
}

export default ClassChatPage
