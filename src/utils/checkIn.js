export function canScan() {
  return !!(window.BarcodeDetector && navigator.mediaDevices?.getUserMedia)
}

// Accept the two fields in a campus check-in link only. The server still
// verifies the code, booking, eligibility and time when the user confirms.
export function readLink(raw, origin = location.origin) {
  try {
    const url = new URL(raw)
    if (url.origin !== origin || url.pathname !== '/check-in') return
    const classroom = url.searchParams.get('classroom')
    const code = url.searchParams.get('code')
    if (classroom && code) return '/check-in?' + new URLSearchParams({ classroom, code })
  } catch {
    /* Not a classroom link. */
  }
}
