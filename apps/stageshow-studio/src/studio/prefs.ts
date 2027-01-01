// Studio preferences: branding, look, scene and transport choices, persisted
// to localStorage. Pure parsing/serialization so it can be tested with bun
// without a DOM.

import { SPEEDS, type SceneBranding, type SceneId, type Speed } from '@/scene/bridge'

export const DEFAULT_BRANDING: SceneBranding = {
  product: 'Relay',
  headline: 'Work that moves together.',
  accent: '#5B67F1',
  theme: 'light',
}

export interface Prefs {
  branding: SceneBranding
  scene: SceneId
  speed: Speed
}

export const DEFAULT_PREFS: Prefs = {
  branding: DEFAULT_BRANDING,
  scene: 'assign',
  speed: 1,
}

export const PREFS_KEY = 'stageshow-studio:prefs:v1'

const THEMES = ['light', 'dark', 'blueprint', 'glass'] as const
const SCENES = ['assign', 'design', 'swipe', 'bento'] as const

const isHexColor = (value: unknown): value is string => typeof value === 'string' && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)

/** Parse stored prefs, dropping anything malformed field by field, so a bad
 * or stale value never takes the rest of the settings down with it. */
export function parsePrefs(raw: string | null): Prefs {
  if (!raw) return DEFAULT_PREFS
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return DEFAULT_PREFS
  }
  if (typeof data !== 'object' || data === null) return DEFAULT_PREFS
  const record = data as Record<string, unknown>
  const branding = (typeof record.branding === 'object' && record.branding !== null ? record.branding : {}) as Record<string, unknown>
  const product = typeof branding.product === 'string' && branding.product.trim() ? branding.product.slice(0, 24) : DEFAULT_BRANDING.product
  const headline = typeof branding.headline === 'string' && branding.headline.trim() ? branding.headline.slice(0, 80) : DEFAULT_BRANDING.headline
  const accent = isHexColor(branding.accent) ? branding.accent : DEFAULT_BRANDING.accent
  const theme = THEMES.includes(branding.theme as (typeof THEMES)[number]) ? (branding.theme as Prefs['branding']['theme']) : DEFAULT_BRANDING.theme
  const scene = SCENES.includes(record.scene as SceneId) ? (record.scene as SceneId) : DEFAULT_PREFS.scene
  const speed = SPEEDS.includes(record.speed as Speed) ? (record.speed as Speed) : DEFAULT_PREFS.speed
  return { branding: { product, headline, accent, theme }, scene, speed }
}

export function serializePrefs(prefs: Prefs): string {
  return JSON.stringify(prefs)
}
