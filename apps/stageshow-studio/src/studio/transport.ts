// The timeline's model of the scene, reduced from the iframe's status
// messages and the user's gestures. Pure, so the scrub math is testable.

import type { Speed } from '@/scene/bridge'

export interface Transport {
  ready: boolean
  playing: boolean
  speed: Speed
  /** ms into the loop, scene time. */
  elapsed: number
  /** Loop length, known after the first full loop. */
  duration: number | null
  /** Seeking or exporting; controls should hold. */
  busy: boolean
  /** While the user drags the scrubber we show their position, not the scene's. */
  scrubbing: number | null
  error: string | null
}

export const INITIAL_TRANSPORT: Transport = {
  ready: false,
  playing: true,
  speed: 1,
  elapsed: 0,
  duration: null,
  busy: false,
  scrubbing: null,
  error: null,
}

export type TransportEvent =
  | { kind: 'status'; ready: boolean; playing: boolean; speed: Speed; elapsed: number; duration: number | null; busy: boolean; error?: string }
  | { kind: 'scrub'; at: number }
  | { kind: 'scrub-end' }
  | { kind: 'reset' }

export function reduceTransport(transport: Transport, event: TransportEvent): Transport {
  switch (event.kind) {
    case 'status': {
      const duration = event.duration ?? transport.duration
      return {
        ...transport,
        ready: event.ready,
        playing: event.playing,
        speed: event.speed,
        // While scrubbing, the user's thumb wins over the scene's reports.
        elapsed: transport.scrubbing !== null ? transport.elapsed : clampElapsed(event.elapsed, duration),
        duration,
        busy: event.busy,
        error: event.error ?? null,
      }
    }
    case 'scrub':
      return { ...transport, scrubbing: clampElapsed(event.at, transport.duration), elapsed: clampElapsed(event.at, transport.duration) }
    case 'scrub-end':
      return { ...transport, scrubbing: null }
    case 'reset':
      return { ...INITIAL_TRANSPORT, speed: transport.speed, playing: transport.playing }
    default: {
      const never: never = event
      return never
    }
  }
}

export function clampElapsed(ms: number, duration: number | null): number {
  const low = Math.max(0, ms)
  return duration === null ? low : Math.min(low, duration)
}

/** mm:ss.t for the timeline readout. */
export function formatTime(ms: number): string {
  const total = Math.max(0, ms) / 1000
  const minutes = Math.floor(total / 60)
  const seconds = total - minutes * 60
  const whole = Math.floor(seconds)
  const tenths = Math.floor((seconds - whole) * 10)
  return `${minutes}:${String(whole).padStart(2, '0')}.${tenths}`
}
