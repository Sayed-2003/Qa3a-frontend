// Acquire each device independently so a busy camera does not prevent microphone use.
export async function acquireCallMedia({ mode, mediaDevices, createStream, isCancelled = () => false, onStream = () => {} }) {
  const stream = createStream()
  onStream(stream)
  const unavailable = []

  if (mode !== 'available') return { stream, unavailable }

  for (const kind of ['video', 'audio']) {
    if (isCancelled()) break
    try {
      if (!mediaDevices?.getUserMedia) throw new Error('Media access unavailable')
      const deviceStream = await mediaDevices.getUserMedia({ [kind]: true })
      if (isCancelled()) {
        deviceStream.getTracks().forEach((track) => track.stop())
        break
      }
      deviceStream.getTracks().forEach((track) => stream.addTrack(track))
    } catch {
      if (!isCancelled()) unavailable.push(kind)
    }
  }

  if (isCancelled()) stream.getTracks().forEach((track) => track.stop())
  return { stream, unavailable }
}

// Advertise receive capability even when there is no local track for a media kind.
export function addCallMedia(peer, stream) {
  for (const kind of ['audio', 'video']) {
    const track = stream.getTracks().find((item) => item.kind === kind)
    if (track) peer.addTrack(track, stream)
    else peer.addTransceiver(kind, { direction: 'recvonly' })
  }
}
