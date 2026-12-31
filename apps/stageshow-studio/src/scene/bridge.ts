// The postMessage protocol between the studio shell and the scene iframe.
// The iframe owns virtual time (the kit's installVirtualClock), so the studio
// UI stays on native clocks while the scene can be paused, scrubbed and
// stepped deterministically.

import type { Theme } from '@/stageshow/kit/looks'

export type LookName = Theme // 'light' | 'dark' | 'blueprint' | 'glass'

/** Branding and look, editable from the studio and applied live. */
export interface SceneBranding {
  product: string
  headline: string
  accent: string
  theme: LookName
}

export type SceneId = 'assign' | 'design' | 'swipe' | 'bento'

export const SPEEDS = [0.5, 1, 1.5, 2] as const
export type Speed = (typeof SPEEDS)[number]

/** Studio -> scene. */
export type ControlMessage =
  | { type: 'ss:ctrl'; playing?: boolean; speed?: Speed }
  | { type: 'ss:replay' }
  | { type: 'ss:seek'; ms: number }
  | { type: 'ss:props'; props: SceneBranding }
  | { type: 'ss:shot'; pixelRatio: number }
  | { type: 'ss:record'; fps: number; pixelRatio: number }

/** Scene -> studio. */
export type StatusMessage =
  | {
      type: 'ss:status'
      ready: boolean
      playing: boolean
      speed: Speed
      /** ms into the current loop, in scene time. */
      elapsed: number
      /** One loop's length in ms, known after the first loop completes. */
      duration: number | null
      /** The scene is busy seeking or recording; transport is ignored. */
      busy: boolean
      error?: string
    }
  | { type: 'ss:shot:done'; blob: Blob }
  | { type: 'ss:shot:error'; message: string }
  | { type: 'ss:record:progress'; phase: 'capture' | 'encode'; progress: number }
  | { type: 'ss:record:done'; blob: Blob; mimeType: string }
  | { type: 'ss:record:error'; message: string }

export function isControl(data: unknown): data is ControlMessage {
  return typeof data === 'object' && data !== null && typeof (data as { type?: unknown }).type === 'string' && (data as { type: string }).type.startsWith('ss:')
}

export function isStatus(data: unknown): data is StatusMessage {
  return isControl(data)
}
