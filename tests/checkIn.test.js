import test from 'node:test'
import assert from 'node:assert/strict'
import { readLink } from '../src/utils/checkIn.js'

test('only complete same-origin check-in links can start confirmation', () => {
  const site = 'https://campus.example'
  const path = '/check-in?classroom=123&code=456'
  assert.equal(readLink(site + path + '&extra=ignored', site), path)
  for (const invalid of [
    'text',
    'https://elsewhere.example' + path,
    site + '/other' + path,
    site + '/check-in?code=456',
    site + '/check-in?classroom=1',
  ]) {
    assert.equal(readLink(invalid, site), undefined)
  }
})
