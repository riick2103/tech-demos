import { describe, expect, test } from 'bun:test'
import { INITIAL_TRANSPORT, clampElapsed, formatTime, reduceTransport } from './transport'

describe('reduceTransport', () => {
  test('applies a status report', () => {
    const next = reduceTransport(INITIAL_TRANSPORT, {
      kind: 'status',
      ready: true,
      playing: true,
      speed: 1,
      elapsed: 1200,
      duration: 8000,
      busy: false,
    })
    expect(next.ready).toBe(true)
    expect(next.elapsed).toBe(1200)
    expect(next.duration).toBe(8000)
  })

  test('lets the scrubber win while dragging', () => {
    const scrubbing = reduceTransport(INITIAL_TRANSPORT, { kind: 'scrub', at: 2400 })
    const reported = reduceTransport(scrubbing, {
      kind: 'status',
      ready: true,
      playing: false,
      speed: 1,
      elapsed: 100,
      duration: 8000,
      busy: false,
    })
    expect(reported.elapsed).toBe(2400)
    expect(reported.scrubbing).toBe(2400)
    expect(reduceTransport(reported, { kind: 'scrub-end' }).scrubbing).toBeNull()
  })

  test('clamps elapsed to the loop', () => {
    expect(clampElapsed(-20, 1000)).toBe(0)
    expect(clampElapsed(1400, 1000)).toBe(1000)
    expect(clampElapsed(400, null)).toBe(400)
  })

  test('formats the timeline readout', () => {
    expect(formatTime(0)).toBe('0:00.0')
    expect(formatTime(12500)).toBe('0:12.5')
    expect(formatTime(61000)).toBe('1:01.0')
  })
})
