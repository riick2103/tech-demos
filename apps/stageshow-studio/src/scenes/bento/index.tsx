import { Avatar, Badge, Bar, Connector, Count, Icon, Phone, Stage, States, Text, Window, type Act, type Rect } from '@/stageshow/kit'
import { trace } from '@/scene/trace'
import type { SceneProps } from '../types'
import './bento.css'

// A features grid for the editable product. Adapted from the Stageshow
// `bento` gold example: one hero, mixed tile kinds, one window in the whole
// grid. The three studio stories appear once each — assign on the hero,
// design as a fill control, swipe as a phone — plus a stat and a diagram.
//
// The studio timeline needs one loop, so the grid is one Stage at a fixed
// design size (a captured composition, not a reflowing docs page). Beats
// stagger in reading order, the payoff holds, then the loop resets.

type S = {
  assigned: boolean
  filled: boolean
  swiped: boolean
  linked: boolean
  counted: boolean
}

const initial: S = { assigned: false, filled: false, swiped: false, linked: false, counted: false }

const script = trace(async (a: Act<S>) => {
  await a.wait(700)
  a.mark('assign')
  await a.set({ assigned: true })
  await a.wait(520)
  a.mark('count')
  await a.set({ counted: true })
  await a.wait(480)
  a.mark('fill')
  await a.set({ filled: true })
  await a.wait(480)
  a.mark('swipe')
  await a.set({ swiped: true })
  await a.wait(480)
  a.mark('link')
  await a.set({ linked: true })
  await a.wait(2400)
  a.mark('reset')
  await a.set(initial)
  await a.wait(900)
})

const HERO_ROWS = [
  { title: 168, who: 'Ana' },
  { real: true },
  { title: 142, who: 'Theo' },
  { title: 190 },
  { title: 124, who: 'Ines' },
]

function hueShift(color: string): string {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(color)
  if (!m) return '#E07A3D'
  const n = parseInt(m[1]!, 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  const next = ((r * 2 + g) % 200) + 40
  return `#${[next, Math.round((g + 80) % 220), Math.round((b + 40) % 200)].map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

export default function BentoScene({ branding }: SceneProps) {
  const fillTo = hueShift(branding.accent)
  return (
    <Stage<S>
      width={1040}
      height={680}
      initial={initial}
      poster={{ assigned: true, filled: true, swiped: true, linked: true, counted: true }}
      script={script}
      accent={branding.accent}
      theme={branding.theme}
      className="bn"
    >
      {(s, rect) => {
        const fill = s.filled ? fillTo : branding.accent
        return (
          <div className="bn-page">
            <header className="bn-head">
              <span className="bn-kicker">{branding.product}</span>
              <h1 className="bn-headline">{branding.headline}</h1>
            </header>
            <div className="bn-grid">
              <section className="bn-tile bn-tile--hero" data-crop>
                <p className="bn-copy">
                  <b>Assign in one command.</b> Open the menu, pick a teammate, and the row updates.
                </p>
                <Window className="bn-window" title="Tasks" body={{ 'data-crop': '' }}>
                  <div className="bn-ledger">
                    {HERO_ROWS.map((row, i) =>
                      'real' in row ? (
                        <div key={i} className="bn-row" data-real data-on={s.assigned || undefined}>
                          <span className="bn-status" data-on={s.assigned || undefined} />
                          <Text className="bn-row-title">Polish onboarding empty state</Text>
                          <span className="bn-who">
                            <States
                              value={s.assigned ? 'maya' : 'none'}
                              states={{
                                none: <span className="bn-unassigned" />,
                                maya: <Avatar name="Maya" size={20} tone="accent" />,
                              }}
                            />
                          </span>
                          <Badge tone={s.assigned ? 'warning' : 'neutral'} className="bn-pill">
                            {s.assigned ? 'In progress' : 'Todo'}
                          </Badge>
                        </div>
                      ) : (
                        <div key={i} className="bn-row">
                          <span className="bn-status" />
                          <Bar w={row.title} h={6} tone={3} />
                          {row.who ? <Avatar name={row.who} size={20} /> : <span className="bn-unassigned" />}
                          <Bar w={52} h={18} r={9} tone={1} />
                        </div>
                      ),
                    )}
                  </div>
                </Window>
              </section>

              <section className="bn-tile bn-tile--stat" data-dark>
                <div className="bn-stat">
                  <span className="bn-stat-lead">Looks in the studio</span>
                  <span className="bn-stat-number">
                    <Count value={s.counted ? 4 : 1} duration={900} />
                  </span>
                  <span className="bn-stat-label">Light, dark, blueprint and glass, each a full token set.</span>
                </div>
              </section>

              <section className="bn-tile bn-tile--design" data-crop>
                <p className="bn-copy">
                  <b>Edit the fill live.</b> Drag the hue and the button follows.
                </p>
                <div className="bn-fill">
                  <span className="bn-cta" style={{ background: fill }}>
                    Get started
                  </span>
                  <div className="bn-fill-row">
                    <span className="bn-swatch" style={{ background: fill }} />
                    <Text className="bn-hex">{fill.replace('#', '').toUpperCase()}</Text>
                  </div>
                  <div className="bn-hue" aria-hidden>
                    <span className="bn-hue-thumb" data-on={s.filled || undefined} />
                  </div>
                </div>
              </section>

              <section className="bn-tile bn-tile--phone" data-crop>
                <p className="bn-copy">
                  <b>Archive with a swipe.</b>
                </p>
                <div className="bn-phone-wrap">
                  <Phone width={214} className="bn-phone" wallpaper="var(--ss-surface)">
                    <div className="bn-inbox">
                      <div className="bn-inbox-title">Inbox</div>
                      <div className="bn-mail" data-gone={s.swiped || undefined}>
                        <Avatar name={branding.product} size={44} tone="ios" />
                        <span>
                          <Text className="bn-mail-from">{branding.product}</Text>
                          <Text className="bn-mail-sub">Your weekly digest</Text>
                        </span>
                      </div>
                      <div className="bn-mail">
                        <Avatar name="Jon Park" size={44} tone="ios" />
                        <span>
                          <Text className="bn-mail-from">Jon Park</Text>
                          <Bar w={148} h={8} tone={3} />
                        </span>
                      </div>
                      <div className="bn-mail">
                        <Avatar size={44} />
                        <span>
                          <Bar w={120} h={9} tone={4} />
                          <Bar w={168} h={8} tone={2} />
                        </span>
                      </div>
                    </div>
                  </Phone>
                </div>
              </section>

              <section className="bn-tile bn-tile--link" data-crop>
                <p className="bn-copy">
                  <b>The team stays in view.</b>
                </p>
                <div className="bn-graph">
                  {['Maya', 'Jon', 'Ana'].map((name) => (
                    <span key={name} className="bn-person" data-target={`p-${name}`}>
                      <Avatar name={name} size={28} />
                      <Text>{name}</Text>
                    </span>
                  ))}
                  <span className="bn-task" data-target="task" data-on={s.linked || undefined}>
                    <Icon name="check" size={14} />
                    <Text>{`${branding.product.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'APP'}-142`}</Text>
                  </span>
                </div>
              </section>
            </div>
            {(['Maya', 'Jon', 'Ana'] as const).map((name, i) => {
              const from = rect(`p-${name}`)
              const to = rect('task')
              return from.width && to.width ? (
                <Connector
                  key={name}
                  from={right(from)}
                  to={left(to)}
                  route="step"
                  show={s.linked}
                  className={`bn-line bn-line--${i}`}
                />
              ) : null
            })}
          </div>
        )
      }}
    </Stage>
  )
}

function right(r: Rect) {
  return { x: r.x + r.width, y: r.y + r.height / 2 }
}

function left(r: Rect) {
  return { x: r.x, y: r.y + r.height / 2 }
}
