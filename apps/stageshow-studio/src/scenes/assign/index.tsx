import { Box, CalendarClock, ChevronDown, CircleDashed, Folder, Inbox, Layers, ListFilter, Search, SlidersHorizontal, SquarePen, Tag, UserRound, UserRoundCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Avatar, Bar, Camera, Collapse, Field, Popover, Stage, Text, Window, type Act, type Layout, type Rect } from '@/stageshow/kit'
import { trace } from '@/scene/trace'
import type { SceneProps } from '../types'
import './assign.css'

// Assigning a task to a teammate, in the brief's own product. Adapted from
// the Stageshow `linear` gold example (the interaction, not the identity):
// the task list is the context, Cmd+K opens the command menu over the focused
// task, "assign" narrows it, Maya is picked, and the row takes her avatar
// while the status ring turns In Progress. Cmd+Z undoes it, so the loop
// closes with a caused reset.
//
// Real strings: the product name (editable in the studio), the team, the one
// task and its id, the command menu rows (the typing filters them, so they
// must be words), and what is typed. Every other row is placeholder bars.

type S = {
  focus: boolean
  open: boolean
  query: string
  hoverMaya: boolean
  assigned: boolean
  zoom: Rect | null
}

const initial: S = { focus: false, open: false, query: '', hoverMaya: false, assigned: false, zoom: null }

type Status = 'backlog' | 'todo' | 'progress' | 'done'
type TaskRow = { status: Status; pri: 0 | 1 | 2 | 3; id: number; title: number; label?: number; who?: string; date: number }

const ROWS: TaskRow[] = [
  { status: 'progress', pri: 3, id: 44, title: 210, label: 34, who: 'Ana', date: 30 },
  { status: 'progress', pri: 2, id: 40, title: 168, who: 'Theo', date: 26 },
  { status: 'todo', pri: 3, id: 0, title: 0, label: 30, date: 30 }, // the task
  { status: 'todo', pri: 2, id: 42, title: 236, who: 'Ines', date: 28 },
  { status: 'todo', pri: 1, id: 38, title: 150, label: 40, date: 30 },
  { status: 'backlog', pri: 0, id: 44, title: 192, who: 'Ana', date: 24 },
  { status: 'backlog', pri: 2, id: 40, title: 128, date: 30 },
  { status: 'backlog', pri: 3, id: 42, title: 178, who: 'Theo', date: 28 },
  { status: 'done', pri: 1, id: 38, title: 204, date: 26 },
  { status: 'done', pri: 2, id: 44, title: 140, who: 'Ines', date: 30 },
  { status: 'done', pri: 0, id: 40, title: 186, who: 'Ana', date: 28 },
  { status: 'done', pri: 3, id: 42, title: 122, date: 24 },
]

const COMMANDS: { label: string; key: string; icon: ReactNode; target?: string }[] = [
  { label: 'Change status…', key: 'S', icon: <CircleDashed size={15} strokeWidth={1.6} /> },
  { label: 'Assign to…', key: 'A', icon: <UserRound size={15} strokeWidth={1.6} /> },
  { label: 'Assign to Maya Chen', key: 'M', icon: <UserRoundCheck size={15} strokeWidth={1.6} />, target: 'maya' },
  { label: 'Set due date…', key: 'D', icon: <CalendarClock size={15} strokeWidth={1.6} /> },
  { label: 'Add labels…', key: 'L', icon: <Tag size={15} strokeWidth={1.6} /> },
]

const REST = { at: 'rest', x: 0.64, y: 0.5 }

const script = trace(async (a: Act<S>) => {
  const compact = a.layout === 'compact'
  await a.wait(900)

  // 1. Context: the pointer comes to rest on the task, which takes focus
  a.mark('focus')
  await a.move({ at: 'row', x: compact ? 0.86 : 0.7, y: 0.6 })
  await a.set({ focus: true })
  await a.wait(700)

  // 2. Cmd+K opens the command menu on that task
  a.mark('open')
  await a.key('cmd+k')
  await a.set({ open: true })
  await a.wait(800)

  // 3. Type "assign": the menu narrows to the two assign commands
  a.mark('type')
  await a.type('query', 'assign', { interval: 95 })
  await a.wait(700)

  // 4. Pick Maya
  a.mark('pick')
  await a.move({ at: 'maya', x: 0.62, y: 0.55 })
  await a.set({ hoverMaya: true })
  await a.wait(350)
  await a.click()
  await a.wait(120)
  await a.set({ open: false })
  await a.move({ at: 'rest', x: compact ? 0.5 : 0.42, y: 0.5 })

  // 5. The camera comes in on the row, then it updates: avatar in,
  // Todo -> In Progress
  a.mark('result')
  if (!compact) {
    const who = a.rect('who-task', { layout: true })
    const row = a.rect('row', { layout: true })
    await a.set({ zoom: { x: row.x, y: row.y, width: who.x + who.width + 12 - row.x, height: row.height } })
    await a.wait(900)
  }
  await a.set({ assigned: true })
  await a.wait(2200)
  if (!compact) {
    await a.set({ zoom: null })
    await a.wait(1100)
  }

  // Undo on screen, so the loop has no invisible seam
  a.mark('undo')
  await a.key('cmd+z')
  await a.set({ assigned: false })
  await a.wait(900)
  await a.snap({ query: '', hoverMaya: false })
  await a.move(REST)
  await a.set({ focus: false })
  await a.wait(900)
})

function Priority({ level }: { level: TaskRow['pri'] }) {
  if (level === 0) {
    return (
      <svg className="as-pri" width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        {[2, 6, 10].map((x) => <rect key={x} x={x - 0.75} y="6.25" width="2.5" height="1.5" rx="0.5" />)}
      </svg>
    )
  }
  return (
    <svg className="as-pri" width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={1.5 + i * 4} y={8 - i * 3} width="3" height={4 + i * 3} rx="1" data-on={i < level || undefined} />
      ))}
    </svg>
  )
}

// Status rings: Todo and In Progress are one object; the ring recolors and
// the pie inside sweeps to half.
function StatusIcon({ status }: { status: Status }) {
  if (status === 'backlog') {
    return (
      <svg className="as-status" data-status="backlog" width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        <circle cx="7" cy="7" r="5.5" fill="none" strokeWidth="1.5" strokeDasharray="2.1 1.5" />
      </svg>
    )
  }
  if (status === 'done') {
    return (
      <svg className="as-status" data-status="done" width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        <circle cx="7" cy="7" r="6.25" />
        <path d="M4.4 7.2 6.2 9l3.4-3.6" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg className="as-status" data-status={status} width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <circle className="as-status__ring" cx="7" cy="7" r="5.5" fill="none" strokeWidth="1.5" />
      <circle className="as-status__pie" cx="7" cy="7" r="1.75" fill="none" strokeWidth="3.5" pathLength={100} transform="rotate(-90 7 7)" />
    </svg>
  )
}

function Unassigned() {
  return (
    <svg className="as-unassigned" width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <circle cx="9" cy="9" r="8" fill="none" strokeWidth="1.2" strokeDasharray="2 1.6" />
      <circle cx="9" cy="7.2" r="2.1" />
      <path d="M5.4 13.1a3.9 3.9 0 0 1 7.2 0z" />
    </svg>
  )
}

function TaskRowView({ r, i, s, compact, taskId }: { r: TaskRow; i: number; s: S; compact: boolean; taskId: string }) {
  const target = i === 2
  const status: Status = target && s.assigned ? 'progress' : r.status
  const icon = <StatusIcon status={status} />
  return (
    <div className="as-row" data-target={target ? 'row' : i === 6 ? 'rest' : undefined} data-focus={(target && s.focus) || undefined}>
      <Priority level={r.pri} />
      <span className="as-id">{target ? <Text tone={2}>{taskId}</Text> : <Bar w={r.id} h={5} tone={2} />}</span>
      {target ? <span className="as-st">{icon}</span> : icon}
      <span className="as-title">{target ? <Text className="as-title__text">Polish onboarding empty state</Text> : <Bar w={compact ? Math.min(r.title, 150) : r.title} h={6} tone={3} />}</span>
      {!compact && (
        <span className="as-labels">
          {r.label && (
            <span className="as-chip">
              <span className="as-chip__dot" data-tone={i % 3} />
              <Bar w={r.label} h={5} tone={3} />
            </span>
          )}
        </span>
      )}
      <span className="as-who">
        {target ? (
          <span className="as-who__swap" data-target="who-task" data-assigned={s.assigned || undefined}>
            <Unassigned />
            <Avatar name="Maya" size={18} tone="accent" className="as-who__maya" style={{ fontSize: 9.5 }} />
          </span>
        ) : r.who ? (
          <Avatar name={r.who} size={18} className="as-avatar" style={{ fontSize: 9.5 }} />
        ) : (
          <Unassigned />
        )}
      </span>
      {!compact && (
        <span className="as-date">
          <Bar w={r.date} h={5} tone={2} />
        </span>
      )}
    </div>
  )
}

function Sidebar({ product }: { product: string }) {
  const nav = (icon: ReactNode, w: number, active?: boolean) => (
    <div className="as-nav" data-active={active || undefined}>
      {icon}
      <Bar w={w} h={5} tone={active ? 4 : 3} />
    </div>
  )
  return (
    <div className="as-side">
      <div className="as-workspace">
        <span className="as-workspace__tile">{(product[0] ?? 'R').toUpperCase()}</span>
        <Text className="as-workspace__name">{product}</Text>
        <ChevronDown size={12} strokeWidth={1.8} className="as-icon" />
        <span className="ss-window__spacer" />
        <Search size={14} strokeWidth={1.7} className="as-icon" />
        <span className="as-compose">
          <SquarePen size={13} strokeWidth={1.7} className="as-icon" />
        </span>
      </div>
      <div className="as-group">
        {nav(<Inbox size={14} strokeWidth={1.7} className="as-icon" />, 34)}
        {nav(<UserRound size={14} strokeWidth={1.7} className="as-icon" />, 52)}
      </div>
      <div className="as-group">
        <div className="as-section"><Bar w={58} h={5} tone={2} /></div>
        <div className="as-nav as-team">
          <span className="as-team__tile">P</span>
          <Text className="as-team__name">Product</Text>
          <ChevronDown size={11} strokeWidth={1.8} className="as-icon" />
        </div>
        <div className="as-sub">
          <div className="as-nav" data-active>
            <Layers size={14} strokeWidth={1.7} className="as-icon as-icon--on" />
            <Text className="as-nav__label">Tasks</Text>
          </div>
          {nav(<Box size={14} strokeWidth={1.7} className="as-icon" />, 38)}
          {nav(<Folder size={14} strokeWidth={1.7} className="as-icon" />, 46)}
        </div>
      </div>
      <div className="as-group">
        <div className="as-section"><Bar w={44} h={5} tone={2} /></div>
        {nav(<Folder size={14} strokeWidth={1.7} className="as-icon" />, 56)}
        {nav(<Folder size={14} strokeWidth={1.7} className="as-icon" />, 42)}
      </div>
    </div>
  )
}

function Scene({ s, layout, product, taskId }: { s: S; layout: Layout; product: string; taskId: string }) {
  const compact = layout === 'compact'
  const q = s.query.toLowerCase()
  const lead = (
    <div className="as-crumbs">
      {compact && <span className="as-team__tile">P</span>}
      <Text className="as-crumbs__team">{compact ? 'Tasks' : 'Product'}</Text>
      {!compact && (
        <div className="as-tabs">
          <span className="as-tab" data-active>
            <Text>All tasks</Text>
          </span>
          <span className="as-tab"><Bar w={34} h={5} tone={3} /></span>
          <span className="as-tab"><Bar w={42} h={5} tone={3} /></span>
        </div>
      )}
    </div>
  )
  const toolbar = (
    <div className="as-tools">
      <span className="as-tool"><ListFilter size={14} strokeWidth={1.7} className="as-icon" /></span>
      <span className="as-tool as-tool--display">
        <SlidersHorizontal size={13} strokeWidth={1.7} className="as-icon" />
        {!compact && <Bar w={36} h={5} tone={3} />}
      </span>
    </div>
  )
  const list = (
    <div className="as-list">
      {ROWS.map((r, i) => (
        <TaskRowView key={i} r={r} i={i} s={s} compact={compact} taskId={taskId} />
      ))}
    </div>
  )
  const props = { lead, toolbar, className: 'as-window', body: { className: 'as-body', 'data-crop': true } }
  return (
    <Camera focus={s.zoom} max={1.6} pad={20} feather={44}>
      {compact ? (
        <Window {...props}>{list}</Window>
      ) : (
        <Window {...props} sidebar={<Sidebar product={product} />} sidebarWidth={212}>
          {list}
        </Window>
      )}

      <div className="as-scrim" data-show={s.open || undefined} />
      <Popover show={s.open} origin="top center" className="as-cmd">
        <div className="as-cmd__context">
          <span className="as-cmd__chip">
            <Text>{taskId}</Text>
            <Text className="as-cmd__chip-title">Polish onboarding empty state</Text>
          </span>
        </div>
        <Field value={s.query} placeholder="Type a command or search…" focused={s.open} className="as-cmd__field" box={{ 'data-cursor': 'pointer' }} />
        <div className="as-cmd__list">
          {(compact ? COMMANDS.slice(0, 3) : COMMANDS).map((c, i) => {
            const match = !q || c.label.toLowerCase().includes(q)
            const firstMatch = COMMANDS.findIndex((x) => !q || x.label.toLowerCase().includes(q))
            const active = s.hoverMaya ? c.target === 'maya' : i === firstMatch
            return (
              <Collapse key={c.label} open={match}>
                <div className="as-cmd__item" data-target={c.target} data-active={active || undefined}>
                  <span className="as-cmd__icon">{c.icon}</span>
                  <Text className="as-cmd__label">{c.label}</Text>
                  <span className="as-cmd__key">{c.key}</span>
                </div>
              </Collapse>
            )
          })}
        </div>
      </Popover>
    </Camera>
  )
}

export default function AssignScene({ branding }: SceneProps) {
  const taskId = `${branding.product.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'REL'}-142`
  return (
    <Stage
      width={920}
      height={470}
      compact={{ below: 600, width: 420, height: 340 }}
      accent={branding.accent}
      theme={branding.theme}
      initial={initial}
      poster={{ ...initial, focus: true, assigned: true }}
      script={script}
      cursor={{ at: REST }}
      className="as-stage"
    >
      {(s, _rect, layout) => <Scene s={s} layout={layout} product={branding.product} taskId={taskId} />}
    </Stage>
  )
}
