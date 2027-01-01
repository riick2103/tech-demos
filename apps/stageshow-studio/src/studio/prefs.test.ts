import { describe, expect, test } from 'bun:test'
import { DEFAULT_PREFS, parsePrefs, serializePrefs } from './prefs'

describe('parsePrefs', () => {
  test('returns defaults for missing or invalid JSON', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS)
    expect(parsePrefs('not-json')).toEqual(DEFAULT_PREFS)
    expect(parsePrefs('[]')).toEqual(DEFAULT_PREFS)
  })

  test('keeps valid fields and drops malformed ones', () => {
    const parsed = parsePrefs(
      JSON.stringify({
        branding: { product: 'North', headline: 'Ship together.', accent: '#112233', theme: 'glass' },
        scene: 'bento',
        speed: 1.5,
      }),
    )
    expect(parsed).toEqual({
      branding: { product: 'North', headline: 'Ship together.', accent: '#112233', theme: 'glass' },
      scene: 'bento',
      speed: 1.5,
    })
  })

  test('falls back field by field', () => {
    const parsed = parsePrefs(
      JSON.stringify({
        branding: { product: '   ', headline: '', accent: 'blue', theme: 'neon' },
        scene: 'other',
        speed: 3,
      }),
    )
    expect(parsed).toEqual(DEFAULT_PREFS)
  })

  test('round-trips through serializePrefs', () => {
    const prefs = parsePrefs(
      serializePrefs({
        branding: { product: 'Relay', headline: 'Work that moves together.', accent: '#5B67F1', theme: 'dark' },
        scene: 'swipe',
        speed: 2,
      }),
    )
    expect(prefs.scene).toBe('swipe')
    expect(prefs.speed).toBe(2)
    expect(prefs.branding.theme).toBe('dark')
  })
})
