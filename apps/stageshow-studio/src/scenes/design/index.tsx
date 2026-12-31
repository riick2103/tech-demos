import { Eye, Frame, Image as ImageIcon, MessageCircle, Minus, MousePointer2, PenTool, Pipette, Plus, Square, Type, X } from 'lucide-react'
import { useMemo } from 'react'
import { Bar, Facepile, Follow, Popover, Stage, Text, Window, box, type Act, type Point } from '@/stageshow/kit'
import { trace } from '@/scene/trace'
import type { SceneProps } from '../types'
import './design.css'

// Editing a design on desktop, in the brief's own design tool. Adapted from
// the Stageshow `figma` gold example (the interaction, not Figma's identity):
// select the landing page's button, open its fill, drag the hue and watch the
// button change live, while a teammate's cursor drifts nearby. Loops by
// undoing the change (cmd+z) and deselecting.
//
// The fill starts on the studio's own accent color, so the brand edits in
// the sidebar show up on the canvas too.

type S = {
  hover: boolean
  selected: boolean
  picker: boolean
  hue: number
  dragging: boolean
  /** Jon's cursor; null is his resting spot */
  jon: Point | null
}

// The fill keeps its saturation and brightness; only the hue is dragged
const SAT = 0.66
const VAL = 0.97

function hex(h: number) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return VAL - VAL * SAT * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return [f(5), f(3), f(1)].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('').toUpperCase()
}

/** The accent's hue, so the scene starts on the brand color. */
function hueOf(color: string): number {
  const m = /^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.exec(color)
  if (!m) return 252
  let hexStr = m[1]!
  if (hexStr.length === 3) hexStr = hexStr.split('').map((c) => c + c).join('')
  const r = parseInt(hexStr.slice(0, 2), 16) / 255
  const g = parseInt(hexStr.slice(2, 4), 16) / 255
  const b = parseInt(hexStr.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  if (d === 0) return 252
  let h: number
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return Math.round(((h * 60) % 360 + 360) % 360)
}

// Jon's cursor waypoints, in canvas fractions resolved against the canvas rect
const JON = {
  rest: { x: 0.8, y: 0.3 },
  a: { x: 0.86, y: 0.46 },
  b: { x: 0.74, y: 0.36 },
  c: { x: 0.6, y: 0.1 },
  d: { x: 0.47, y: 0.13 },
  e: { x: 0.62, y: 0.27 },
}

function jonAt(c: { x: number; y: number; width: number; height: number }, p: Point): Point {
  return { x: c.x + c.width * p.x, y: c.y + c.height * p.y }
}

function makeScript(hueFrom: number, hueTo: number) {
  return trace(async (a: Act<S>) => {
    const jon = (p: Point) => a.set({ jon: jonAt(a.rect('canvas'), p) })
    await a.wait(500)
    jon(JON.a)

    // 1. Select the button on the canvas
    a.mark('select')
    await a.move({ at: 'button', x: 0.82, y: 0.7 })
    await a.set({ hover: true })
    await a.wait(350)
    await a.click()
    await a.set({ hover: false, selected: true })
    jon(JON.b)
    await a.wait(900)

    // 2. Open its fill
    a.mark('fill')
    await a.move('fill-swatch')
    await a.wait(150)
    await a.click()
    await a.set({ picker: true })
    jon(JON.c)
    await a.wait(700)

    // 3. Drag the hue; the button follows live
    a.mark('drag')
    await a.move('hue-thumb')
    await a.wait(200)
    const track = a.rect('hue-track')
    const span = track.width - 12
    const end = { x: track.x + 6 + (span * hueTo) / 360, y: track.y + track.height / 2 }
    const forward = hueTo >= hueFrom
    await a.drag(end, (at) => {
      const t = Math.max(0, Math.min(1, (at.x - track.x - 6) / span))
      const hue = t * 360
      a.put({ dragging: true, hue: forward ? Math.max(hueFrom, hue) : Math.min(hueFrom, hue) })
    })
    await a.set({ dragging: false, hue: hueTo })
    jon(JON.d)
    await a.wait(900)

    // 4. Click away: the picker closes, the change holds
    a.mark('done')
    await a.click('blank')
    await a.set({ picker: false, selected: false })
    jon(JON.e)
    await a.wait(2200)

    // 5. Undo, so the loop starts where it began
    a.mark('undo')
    await a.key('cmd+z')
    await a.set({ hue: hueFrom })
    a.set({ jon: null })
    await a.wait(1600)
  })
}

const LAYERS: { depth: number; icon: 'frame' | 'type' | 'image' | 'rect'; w: number; name?: string }[] = [
  { depth: 0, icon: 'frame', w: 46 },
  { depth: 1, icon: 'rect', w: 28 },
  { depth: 1, icon: 'frame', w: 36 },
  { depth: 2, icon: 'type', w: 52 },
  { depth: 2, icon: 'type', w: 40 },
  { depth: 2, icon: 'frame', w: 0, name: 'Button' },
  { depth: 2, icon: 'image', w: 34 },
  { depth: 0, icon: 'frame', w: 40 },
  { depth: 0, icon: 'frame', w: 50 },
  { depth: 0, icon: 'frame', w: 38 },
]

function LayerIcon({ kind }: { kind: (typeof LAYERS)[number]['icon'] }) {
  const p = { size: 13, strokeWidth: 1.6, className: 'dg-icon' }
  if (kind === 'type') return <Type {...p} />
  if (kind === 'image') return <ImageIcon {...p} />
  if (kind === 'rect') return <Square {...p} />
  return <Frame {...p} />
}

export default function DesignScene({ branding }: SceneProps) {
  const hueFrom = hueOf(branding.accent)
  const hueTo = (hueFrom + 84) % 360
  // The Stage restarts its loop when the script's identity changes, so the
  // script is stable for a given accent.
  const script = useMemo(() => makeScript(hueFrom, hueTo), [hueFrom, hueTo])
  return (
    <Stage
      width={860}
      height={480}
      initial={{ hover: false, selected: false, picker: false, hue: hueFrom, dragging: false, jon: null }}
      script={script}
      cursor={{ at: 'blank' }}
      compact={{ below: 600, width: 358, height: 440 }}
      accent={branding.accent}
      theme={branding.theme}
      className="dg"
    >
      {(s, rect, layout) => {
        const color = `#${hex(s.hue)}`
        const fill = rect('fill-row')
        const props = rect('props')
        const picker =
          layout === 'compact'
            ? { left: props.x + 8, top: fill.y + fill.height + 6, width: props.width - 16 }
            : { left: props.x - 8 - 220, top: Math.min(fill.y - 10, 480 - 24 - 244), width: 220 }
        const btn = rect('button')
        return (
          <>
            <Window
              className="dg-window"
              data-layout={layout}
              lead={
                <span className="dg-tools">
                  <span className="dg-mark">{(branding.product[0] ?? 'R').toUpperCase()}</span>
                  <span className="dg-tool" data-active>
                    <MousePointer2 size={14} strokeWidth={1.6} />
                  </span>
                  <span className="dg-tool">
                    <Frame size={14} strokeWidth={1.6} />
                  </span>
                  <span className="dg-tool">
                    <Square size={14} strokeWidth={1.6} />
                  </span>
                  <span className="dg-tool">
                    <PenTool size={14} strokeWidth={1.6} />
                  </span>
                  <span className="dg-tool">
                    <Type size={14} strokeWidth={1.6} />
                  </span>
                  {layout === 'wide' && (
                    <span className="dg-tool">
                      <MessageCircle size={14} strokeWidth={1.6} />
                    </span>
                  )}
                </span>
              }
              toolbar={
                <span className="dg-share-row">
                  <Facepile names={['Jon', 'Maya']} size={22} tones={['success', 'accent']} />
                  <span className="dg-share">Share</span>
                </span>
              }
            >
              <div className="dg-body">
                {layout === 'wide' && (
                  <aside className="dg-layers" data-crop>
                    <div className="dg-file">
                      <Text className="dg-file-name">{`${branding.product} — Landing page`}</Text>
                      <Bar w={44} h={5} tone={3} />
                    </div>
                    <div className="dg-tabs">
                      <Bar w={34} h={6} tone={5} />
                      <Bar w={30} h={6} tone={3} />
                    </div>
                    <div className="dg-tree">
                      {LAYERS.map((l, i) => (
                        <div
                          key={i}
                          className="dg-layer"
                          data-depth={l.depth}
                          data-selected={(l.name && s.selected) || undefined}
                          data-parent={(i === 0 || i === 2) && s.selected ? true : undefined}
                          style={{ paddingLeft: 10 + l.depth * 14 }}
                        >
                          <LayerIcon kind={l.icon} />
                          {l.name ? <Text className="dg-layer-name">{l.name}</Text> : <Bar w={l.w} h={5} tone={l.depth === 0 ? 4 : 3} />}
                        </div>
                      ))}
                    </div>
                  </aside>
                )}

                <div className="dg-canvas" data-target="canvas" data-crop>
                  <div className="dg-frames">
                    <div className="dg-frame-wrap dg-desktop">
                      <Text className="dg-frame-label">Desktop</Text>
                      <div className="dg-frame">
                        <div className="dg-nav">
                          <Bar w={12} h={12} r={4} tone={5} />
                          <span className="dg-nav-links">
                            <Bar w={22} h={4} tone={3} />
                            <Bar w={18} h={4} tone={3} />
                            <Bar w={24} h={4} tone={3} />
                          </span>
                          <Bar w={30} h={12} r={6} tone={2} />
                        </div>
                        <div className="dg-hero">
                          <div className="dg-hero-copy">
                            <span className="dg-headline">{branding.headline}</span>
                            <div className="dg-sub">
                              <Bar w={112} h={4} tone={3} />
                              <Bar w={90} h={4} tone={3} />
                            </div>
                            <div className="dg-buttons">
                              <span
                                className="dg-cta"
                                data-target="button"
                                data-dragging={s.dragging || undefined}
                                style={{ background: color }}
                              >
                                <span className="dg-cta-label" />
                              </span>
                              <Bar w={46} h={22} r={6} tone={2} />
                            </div>
                          </div>
                          <div className="dg-hero-art" data-crop>
                            <span className="dg-art-sun" />
                            <span className="dg-art-hill" />
                          </div>
                        </div>
                        <div className="dg-logos">
                          {[30, 24, 34, 26].map((w, i) => (
                            <Bar key={i} w={w} h={5} tone={2} />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="dg-frame-wrap dg-mobile">
                      <Bar className="dg-frame-label-bar" w={30} h={5} tone={3} />
                      <div className="dg-frame">
                        <div className="dg-nav">
                          <Bar w={10} h={10} r={3} tone={5} />
                          <Bar w={12} h={4} tone={3} />
                        </div>
                        <Bar w={64} h={7} r={3} tone={5} />
                        <Bar w={48} h={7} r={3} tone={5} style={{ marginTop: 7 }} />
                        <div className="dg-sub">
                          <Bar w={70} h={4} tone={3} />
                          <Bar w={56} h={4} tone={3} />
                        </div>
                        <Bar w={52} h={18} r={5} tone={4} style={{ marginTop: 10 }} />
                        <div className="dg-mobile-art" />
                      </div>
                    </div>

                    <div className="dg-frame-wrap dg-row2">
                      <Bar className="dg-frame-label-bar" w={36} h={5} tone={3} />
                      <div className="dg-frame">
                        <Bar w={90} h={8} r={3} tone={5} />
                        <div className="dg-cards">
                          {[0, 1, 2].map((i) => (
                            <span key={i} className="dg-card" />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="dg-blank" data-target="blank" />
                </div>

                <aside className="dg-props" data-target="props" data-crop>
                  <div className="dg-props-tabs">
                    <Bar w={34} h={6} tone={5} />
                    <Bar w={44} h={6} tone={3} />
                    <span className="dg-zoom">
                      <Bar w={22} h={5} tone={3} />
                    </span>
                  </div>
                  <div className="dg-props-body">
                    {/* Nothing selected: the page */}
                    <div className="dg-props-layer" data-show={!s.selected || undefined}>
                      <section className="dg-section">
                        <div className="dg-section-head">
                          <Bar w={28} h={6} tone={5} />
                        </div>
                        <div className="dg-row">
                          <span className="dg-field dg-field-wide">
                            <span className="dg-swatch dg-swatch--page" />
                            <Bar w={44} h={5} tone={4} />
                            <Bar w={20} h={5} tone={3} style={{ marginLeft: 'auto' }} />
                          </span>
                        </div>
                      </section>
                      {[44, 36, 40].map((w, i) => (
                        <section key={i} className="dg-section">
                          <div className="dg-section-head">
                            <Bar w={w} h={6} tone={5} />
                            <Plus size={13} strokeWidth={1.6} className="dg-icon" />
                          </div>
                        </section>
                      ))}
                    </div>

                    {/* The button */}
                    <div className="dg-props-layer" data-show={s.selected || undefined}>
                      {layout === 'wide' && (
                        <section className="dg-section">
                          <div className="dg-section-head">
                            <Bar w={40} h={6} tone={5} />
                          </div>
                          <div className="dg-row dg-pair">
                            <span className="dg-field">
                              <Bar w={7} h={5} tone={3} />
                              <Bar w={26} h={5} tone={4} />
                            </span>
                            <span className="dg-field">
                              <Bar w={7} h={5} tone={3} />
                              <Bar w={20} h={5} tone={4} />
                            </span>
                          </div>
                          <div className="dg-row dg-pair">
                            <span className="dg-field">
                              <Bar w={7} h={5} tone={3} />
                              <Bar w={22} h={5} tone={4} />
                            </span>
                            <span className="dg-field">
                              <Bar w={7} h={5} tone={3} />
                              <Bar w={18} h={5} tone={4} />
                            </span>
                          </div>
                        </section>
                      )}
                      <section className="dg-section">
                        <div className="dg-section-head">
                          <Text className="dg-section-title">Fill</Text>
                          <Plus size={13} strokeWidth={1.6} className="dg-icon" />
                        </div>
                        <div className="dg-row" data-target="fill-row">
                          <span className="dg-field dg-field-wide" data-open={s.picker || undefined}>
                            <span className="dg-swatch" data-target="fill-swatch" style={{ background: color }} data-dragging={s.dragging || undefined} />
                            <span className="dg-hex">{hex(s.hue)}</span>
                            <Bar w={20} h={5} tone={3} style={{ marginLeft: 'auto' }} />
                          </span>
                          <Eye size={13} strokeWidth={1.6} className="dg-icon" />
                          <Minus size={13} strokeWidth={1.6} className="dg-icon" />
                        </div>
                      </section>
                      {[38, 42, 36].map((w, i) => (
                        <section key={i} className="dg-section">
                          <div className="dg-section-head">
                            <Bar w={w} h={6} tone={5} />
                            <Plus size={13} strokeWidth={1.6} className="dg-icon" />
                          </div>
                        </section>
                      ))}
                    </div>
                  </div>
                </aside>
              </div>
            </Window>

            {/* Hover and selection on the canvas, from the measured button */}
            <div className="dg-hover" data-show={(s.hover && !s.selected) || undefined} style={box(btn)} />
            <div className="dg-select" data-show={s.selected || undefined} style={box(btn)}>
              <i data-c="tl" />
              <i data-c="tr" />
              <i data-c="bl" />
              <i data-c="br" />
            </div>

            {/* Jon, on the canvas with us */}
            <Follow className="dg-jon" to={{ ...(s.jon ?? jonAt(rect('canvas'), JON.rest)), width: 0, height: 0 }} stiffness={0.012}>
              <svg width="16" height="17" viewBox="0 0 16 17" className="dg-jon-arrow" aria-hidden>
                <path d="M1.5 1.5 14 7.2l-5.6 1.6-2.3 5.6Z" />
              </svg>
              <span className="dg-jon-name">Jon</span>
            </Follow>

            {/* The color picker, beside the properties panel */}
            <Popover show={s.picker} origin="top right" className="dg-picker" data-layout={layout} style={picker}>
              <div className="dg-picker-head">
                <Bar w={40} h={6} tone={5} />
                <Bar w={42} h={6} tone={3} />
                <X size={13} strokeWidth={1.6} className="dg-icon dg-picker-x" />
              </div>
              <div className="dg-picker-body">
                <div className="dg-sv" data-crop style={{ ['--hue' as string]: `hsl(${s.hue} 100% 50%)` }}>
                  <span className="dg-sv-knob" style={{ left: `${SAT * 100}%`, top: `${(1 - VAL) * 100}%`, background: color }} />
                </div>
                <div className="dg-sliders">
                  <Pipette size={14} strokeWidth={1.6} className="dg-icon" />
                  <div className="dg-tracks">
                    <div className="dg-hue" data-target="hue-track">
                      <span className="dg-hue-thumb" data-target="hue-thumb" style={{ left: `calc(6px + (100% - 12px) * ${s.hue / 360})` }} />
                    </div>
                    <div className="dg-alpha" style={{ ['--c' as string]: color }}>
                      <span className="dg-hue-thumb" style={{ left: 'calc(100% - 6px)' }} />
                    </div>
                  </div>
                </div>
                <div className="dg-picker-hex">
                  <span className="dg-field dg-field-sm">
                    <Bar w={20} h={5} tone={4} />
                  </span>
                  <span className="dg-field dg-field-grow">
                    <span className="dg-hex">{hex(s.hue)}</span>
                    <Bar w={20} h={5} tone={3} style={{ marginLeft: 'auto' }} />
                  </span>
                </div>
              </div>
            </Popover>
          </>
        )
      }}
    </Stage>
  )
}
