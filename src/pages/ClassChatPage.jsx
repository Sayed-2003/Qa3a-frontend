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
  const socketRef = useRef(null)

  useEffect(() => {
    let mounted = true
    const socket = createClassChatSocket()
    socketRef.current = socket

    function addMessage(message) {
      setMessages((current) => (
        current.some((item) => item.id === message.id) ? current : [...current, message]
      ))
    }

    function joinChat() {
      setConnectionStatus("Joining class chat...")
      socket.timeout(5000).emit("chat:join", { bookingId }, (timeoutError, response) => {
        if (!mounted) return
        if (timeoutError || !response?.ok) {
          const message = response?.message || "Unable to join the class chat"
          setError(message)
          setConnectionStatus("Unavailable")
          setJoined(false)
          toast.error(message)
          return
        }
        setConnectionStatus("Live")
        setJoined(true)
      })
    }

    function handleConnectError() {
      if (!mounted) return
      setConnectionStatus("Unavailable")
      setJoined(false)
    }

    function handleDisconnect() {
      if (!mounted) return
      setConnectionStatus("Reconnecting...")
      setJoined(false)
    }

    socket.on("connect", joinChat)
    socket.on("connect_error", handleConnectError)
    socket.on("disconnect", handleDisconnect)
    socket.on("chat:message", addMessage)

    async function startChat() {
      try {
        const response = await fetchClassChatHistory(bookingId)
        if (!mounted) return
        setBooking(response.booking)
        setMessages(response.messages)
        setLoading(false)
        socket.connect()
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
      socket.disconnect()
      if (socketRef.current === socket) socketRef.current = null
    }
  }, [bookingId])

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

      {!loading && !error && (
        <section className="class-chat" aria-label="Class messages">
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
