import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acquireCallMedia, addCallMedia } from '../src/utils/callMedia.js'

function makeTrack(kind) {
  return { kind, stopped: false, stop() { this.stopped = true } }
}

function makeStream(tracks = []) {
  return { getTracks: () => [...tracks], addTrack: (track) => tracks.push(track) }
}

test('joining without devices never requests permissions', async () => {
  let requested = false
  const result = await acquireCallMedia({
    mode: 'none', createStream: makeStream,
    mediaDevices: { getUserMedia: async () => { requested = true } },
  })
  assert.equal(requested, false)
  assert.deepEqual(result.stream.getTracks(), [])
})

test('a busy camera does not prevent microphone use', async () => {
  const microphone = makeTrack('audio')
  const result = await acquireCallMedia({
    mode: 'available', createStream: makeStream,
    mediaDevices: { getUserMedia: async (constraints) => {
      if (constraints.video) throw new Error('Camera is busy')
      return makeStream([microphone])
    } },
  })
  assert.deepEqual(result.unavailable, ['video'])
  assert.deepEqual(result.stream.getTracks(), [microphone])
})

test('a missing microphone does not prevent camera use', async () => {
  const camera = makeTrack('video')
  const result = await acquireCallMedia({
    mode: 'available', createStream: makeStream,
    mediaDevices: { getUserMedia: async (constraints) => {
      if (constraints.audio) throw new Error('Microphone unavailable')
      return makeStream([camera])
    } },
  })
  assert.deepEqual(result.unavailable, ['audio'])
  assert.deepEqual(result.stream.getTracks(), [camera])
})

test('both unavailable devices still produce an empty stream', async () => {
  const result = await acquireCallMedia({ mode: 'available', createStream: makeStream })
  assert.deepEqual(result.unavailable, ['video', 'audio'])
  assert.deepEqual(result.stream.getTracks(), [])
})

test('stops tracks if acquisition finishes after leaving', async () => {
  let cancelled = false
  let completeRequest
  const pending = new Promise((resolve) => { completeRequest = resolve })
  const camera = makeTrack('video')
  const acquisition = acquireCallMedia({
    mode: 'available', createStream: makeStream,
    isCancelled: () => cancelled,
    mediaDevices: { getUserMedia: () => pending },
  })
  cancelled = true
  completeRequest(makeStream([camera]))
  const result = await acquisition
  assert.equal(camera.stopped, true)
  assert.deepEqual(result.stream.getTracks(), [])
})

test('requests receive-only media for missing tracks', () => {
  const added = []
  const transceivers = []
  const peer = {
    addTrack: (track) => added.push(track.kind),
    addTransceiver: (kind, options) => transceivers.push([kind, options.direction]),
  }
  addCallMedia(peer, makeStream([makeTrack('audio')]))
  assert.deepEqual(added, ['audio'])
  assert.deepEqual(transceivers, [['video', 'recvonly']])

  added.length = 0
  transceivers.length = 0
  addCallMedia(peer, makeStream())
  assert.deepEqual(added, [])
  assert.deepEqual(transceivers, [['audio', 'recvonly'], ['video', 'recvonly']])
})
