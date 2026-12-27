import test from 'node:test'
import assert from 'node:assert/strict'
import { compareAlertSequences, getAlertSequence, getNewAlerts } from '../alertUtils.js'

test('getAlertSequence parses AESAN alert identifiers', () => {
  assert.deepEqual(getAlertSequence('/alertas/2026_81'), { year: 2026, number: 81 })
  assert.deepEqual(getAlertSequence('https://www.aesan.gob.es/alertas/2025_120'), { year: 2025, number: 120 })
  assert.deepEqual(getAlertSequence('/alertas/2026_94_amp2'), { year: 2026, number: 94 })
})

test('getAlertSequence rejects URLs without a valid alert identifier', () => {
  assert.throws(() => getAlertSequence('/alertas/not-an-id'), /No se pudo determinar/)
})

test('compareAlertSequences compares year and then sequence number', () => {
  assert.equal(compareAlertSequences({ year: 2026, number: 79 }, { year: 2026, number: 80 }), -1)
  assert.equal(compareAlertSequences({ year: 2026, number: 80 }, { year: 2026, number: 80 }), 0)
  assert.equal(compareAlertSequences({ year: 2027, number: 1 }, { year: 2026, number: 999 }), 1)
})

test('getNewAlerts returns alerts newer than the exact last URL, oldest first', () => {
  const alerts = [
    { title: 'New 82', url: '/alertas/2026_82' },
    { title: 'New 81', url: '/alertas/2026_81' },
    { title: 'Current 80', url: '/alertas/2026_80' },
    { title: 'Old 79', url: '/alertas/2026_79' }
  ]

  assert.deepEqual(
    getNewAlerts(alerts, '/alertas/2026_80').map(({ url }) => url),
    ['/alertas/2026_81', '/alertas/2026_82']
  )
})

test('getNewAlerts detects an amendment to the last published alert', () => {
  const alerts = [
    { title: 'Alert 97 amendment', url: '/alertas/2026_97_amp' },
    { title: 'Alert 97 original', url: '/alertas/2026_97' },
    { title: 'Alert 96', url: '/alertas/2026_96' }
  ]

  assert.deepEqual(
    getNewAlerts(alerts, '/alertas/2026_97').map(({ url }) => url),
    ['/alertas/2026_97_amp']
  )
})

test('getNewAlerts keeps multiple amendments and new alerts in publication order', () => {
  const alerts = [
    { title: 'Alert 98', url: '/alertas/2026_98' },
    { title: 'Alert 97 second amendment', url: '/alertas/2026_97_amp2' },
    { title: 'Alert 97 first amendment', url: '/alertas/2026_97_amp' },
    { title: 'Alert 97 original', url: '/alertas/2026_97' }
  ]

  assert.deepEqual(
    getNewAlerts(alerts, '/alertas/2026_97').map(({ url }) => url),
    ['/alertas/2026_97_amp', '/alertas/2026_97_amp2', '/alertas/2026_98']
  )
})

test('getNewAlerts deduplicates exact duplicate URLs only', () => {
  const alerts = [
    { title: 'Alert 94 AMP', url: '/alertas/2026_94_amp2' },
    { title: 'Alert 94 AMP duplicate', url: 'https://www.aesan.gob.es/alertas/2026_94_amp2' },
    { title: 'Alert 94', url: '/alertas/2026_94' }
  ]

  assert.deepEqual(
    getNewAlerts(alerts, '/alertas/2026_80').map(({ url }) => url),
    ['/alertas/2026_94', '/alertas/2026_94_amp2']
  )
})

test('getNewAlerts returns an empty list when AESAN only shows older alerts', () => {
  const alerts = [
    { title: 'Old 79', url: '/alertas/2026_79' },
    { title: 'Current 80', url: '/alertas/2026_80' }
  ]

  assert.deepEqual(getNewAlerts(alerts, '/alertas/2026_80'), [])
})
