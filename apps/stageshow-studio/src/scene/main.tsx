// The scene iframe. It owns virtual time: the kit's installVirtualClock()
// replaces the page's clocks, and a native-RAF driver advances them while
// playing — the playground's own pattern. The studio shell (parent window)
// stays on native clocks and drives this page over postMessage: transport,
// branding, stills and recordings.

import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { installVirtualClock } from '@/stageshow/kit'
import { isControl, SPEEDS, type ControlMessage, type SceneBranding, type Speed, type StatusMessage } from './bridge'
import { createFrameDriver, createPlayback } from './playback'
import { watchLoops } from './trace'
import { DEFAULT_BRANDING } from '@/studio/prefs'
import '@fontsource-variable/inter'
import './scene.css'

// Native clocks, captured before the virtual clock replaces them, so the
// driver, status reports and the video encoder keep real time.
const native = {
  raf: window.requestAnimationFrame.bind(window),
  cancelRaf: window.cancelAnimationFrame.bind(window),
  now: performance.now.bind(performance),
  setTimeout: window.setTimeout.bind(window),
}

let wakeLayout = () => {}
const clock = installVirtualClock({ onLayout: () => wakeLayout() })

const params = new URLSearchParams(location.search)
const sceneId = params.get('scene') ?? 'assign'

type Loop = { startAt: number | null; duration: number | null; ended: boolean }
const loop: Loop = { startAt: null, duration: null, ended: false }
let loopWaiters: (() => void)[] = []
watchLoops({
  onLoopStart(at) {
    loop.startAt = at
    loop.ended = false
    loopWaiters.forEach((w) => w())
    loopWaiters = []
  },
  onLoopEnd(_at, duration) {
    loop.duration = duration
    loop.ended = true
  },
})
const nextLoopStart = () =>
  new Promise<void>((resolve) => {
    loopWaiters.push(resolve)
  })

const post = (message: StatusMessage, transfer?: Transferable[]) => parent.postMessage(message, location.origin, transfer)

let failed: string | null = null
let busy = false
let reported = 0

const elapsed = () => {
  if (loop.startAt === null) return 0
  const raw = clock.now() - loop.startAt
  return loop.ended && loop.duration !== null ? Math.min(raw, loop.duration) : raw
}

const send = (force = false) => {
  const now = native.now()
  if (!force && now - reported < 100) return
  reported = now
  post({
    type: 'ss:status',
    ready: failed === null,
    playing: playback.isPlaying(),
    speed: playback.speed() as Speed,
    elapsed: elapsed(),
    duration: loop.duration,
    busy,
    ...(failed ? { error: failed } : {}),
  })
}

const fail = (error: unknown) => {
  failed = error instanceof Error ? error.message : String(error)
  playback.set({ playing: false })
  driver.sync()
  send(true)
}

const playback = createPlayback(clock, {
  now: native.now,
  hidden: () => document.hidden,
  onFrame: () => send(),
  onError: fail,
  speeds: SPEEDS,
})
playback.set({ visible: true })

const driver = createFrameDriver({
  running: () => failed === null && !busy && (playback.isPlaying() || clock.layoutPending),
  request: native.raf,
  cancel: native.cancelRaf,
  tick: async (timestamp) => {
    if (!playback.isPlaying() && clock.layoutPending) await playback.place()
    else await playback.tick(timestamp)
  },
})
wakeLayout = driver.sync
document.addEventListener('visibilitychange', () => {
  playback.set({})
  driver.sync()
})
window.addEventListener('error', (event) => fail(event.error ?? event.message))
window.addEventListener('unhandledrejection', (event) => fail(event.reason))

// ---------------------------------------------------------------------------

let setBranding: (b: SceneBranding) => void = () => {}
let remount: () => void = () => {}

function Host({ Scene }: { Scene: React.ComponentType<{ branding: SceneBranding }> }) {
  const [branding, setB] = useState<SceneBranding>(() => {
    const raw = params.get('branding')
    if (raw) {
      try {
        return { ...DEFAULT_BRANDING, ...(JSON.parse(raw) as Partial<SceneBranding>) }
      } catch {
        return DEFAULT_BRANDING
      }
    }
    return DEFAULT_BRANDING
  })
  const [key, setKey] = useState(0)
  useEffect(() => {
    setBranding = (next) => {
      setB((prev) => {
        if (prev.accent !== next.accent || prev.theme !== next.theme) {
          loop.startAt = null
          loop.ended = false
          setKey((k) => k + 1)
        }
        return next
      })
    }
    remount = () => {
      loop.startAt = null
      loop.ended = false
      setKey((k) => k + 1)
    }
  }, [])
  const content = useMemo(() => <Scene key={key} branding={branding} />, [Scene, key, branding])
  return (
    <div id="shot-root" data-theme={branding.theme} data-ss-fill="">
      {content}
    </div>
  )
}

/** Restart the scene and advance to `ms` into the loop. */
async function seek(ms: number) {
  busy = true
  driver.sync()
  try {
    const from = loop.startAt === null ? null : elapsed()
    let target = Math.max(0, ms)
    if (loop.duration !== null) target = Math.min(target, loop.duration)
    let delta: number
    if (from !== null && target >= from && !loop.ended) {
      delta = target - from
    } else {
      const started = nextLoopStart()
      remount()
      await playback.settle()
      await waitFor(started, 4000)
      await clock.settle()
      delta = target
    }
    const frame = 1000 / clock.fps
    while (delta > 0.5) {
      const step = Math.min(frame, delta)
      await clock.advance(step)
      delta -= step
    }
    await clock.flushLayout()
  } finally {
    busy = false
    playback.set({}) // reset the driver's wall-clock anchor
    driver.sync()
    send(true)
  }
}

function waitFor(promise: Promise<void>, timeout: number) {
  return Promise.race([promise, new Promise<void>((resolve) => native.setTimeout(resolve, timeout))])
}

let queue = Promise.resolve()
const enqueue = (task: () => Promise<void>) => {
  queue = queue.then(task).catch((error) => fail(error))
}

window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== parent) return
  const data: unknown = event.data
  if (!isControl(data)) return
  const message = data as ControlMessage
  switch (message.type) {
    case 'ss:ctrl':
      playback.set({ playing: message.playing, speed: message.speed })
      driver.sync()
      send(true)
      break
    case 'ss:replay':
      enqueue(async () => {
        const started = nextLoopStart()
        remount()
        await playback.settle()
        await waitFor(started, 4000)
        playback.set({ playing: true })
        driver.sync()
        send(true)
      })
      break
    case 'ss:seek':
      enqueue(async () => {
        playback.set({ playing: false })
        driver.sync()
        await playback.settle()
        await seek(message.ms)
      })
      break
    case 'ss:props':
      setBranding(message.props)
      driver.sync()
      break
    case 'ss:shot':
      enqueue(async () => {
        const { shoot } = await import('./recorder')
        try {
          const blob = await shoot(message.pixelRatio)
          post({ type: 'ss:shot:done', blob })
        } catch (error) {
          post({ type: 'ss:shot:error', message: error instanceof Error ? error.message : String(error) })
        }
      })
      break
    case 'ss:record':
      enqueue(async () => {
        const { record } = await import('./recorder')
        busy = true
        driver.sync()
        try {
          const wasPlaying = playback.isPlaying()
          playback.set({ playing: false })
          await playback.settle()
          const result = await record({
            clock,
            native,
            fps: message.fps,
            pixelRatio: message.pixelRatio,
            loop,
            remount,
            nextLoopStart,
            settle: () => playback.settle(),
            onProgress: (phase, progress) => post({ type: 'ss:record:progress', phase, progress }),
          })
          post({ type: 'ss:record:done', blob: result.blob, mimeType: result.mimeType })
          playback.set({ playing: wasPlaying })
        } catch (error) {
          post({ type: 'ss:record:error', message: error instanceof Error ? error.message : String(error) })
        } finally {
          busy = false
          playback.set({})
          driver.sync()
          send(true)
        }
      })
      break
    default: {
      const never: never = message
      void never
    }
  }
})

// Status heartbeat on the native clock, so a paused scene still reports.
setIntervalNative(() => send(), 250)
function setIntervalNative(fn: () => void, ms: number) {
  const tick = () => {
    fn()
    native.setTimeout(tick, ms)
  }
  native.setTimeout(tick, ms)
}

const rootEl = document.getElementById('root')!
const reactRoot = createRoot(rootEl)

async function boot() {
  const { SCENES } = await import('@/scenes/registry')
  const scene = SCENES.find((s) => s.id === sceneId)
  if (!scene) throw new Error(`Unknown scene: ${sceneId}`)
  document.title = `Stageshow Studio · ${scene.label}`
  reactRoot.render(
    <StrictMode>
      <Host Scene={scene.Component} />
    </StrictMode>,
  )
  send(true)
}

void boot().catch(fail)
