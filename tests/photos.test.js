import test from 'node:test'
import assert from 'node:assert/strict'
import { photoUrls } from '../src/utils/photoUrls.js'

test('legacy rooms keep the cover when there is no gallery', () => {
  assert.deepEqual(photoUrls({ image: ' /room.jpg ', images: [] }), ['/room.jpg'])
  assert.deepEqual(photoUrls({ image: '/room.jpg' }), ['/room.jpg'])
  assert.deepEqual(photoUrls({}), [])
})

test('gallery order determines the cover without repeating the legacy image', () => {
  assert.deepEqual(photoUrls({ image: '/a.jpg', images: ['/b.jpg', '/a.jpg'] }), ['/b.jpg', '/a.jpg'])
})
