import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isStatus, type ControlMessage, type SceneBranding, type SceneId, type Speed } from '@/scene/bridge'
import { INITIAL_TRANSPORT, reduceTransport, type Transport } from './transport'

export type ExportState =
  | { kind: 'idle' }
  | { kind: 'shot' }
  | { kind: 'record'; phase: 'capture' | 'encode'; progress: number }
  | { kind: 'error'; message: string }

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export function useScene(scene: SceneId, branding: SceneBranding, speed: Speed) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [transport, setTransport] = useState<Transport>({ ...INITIAL_TRANSPORT, speed })
  const [exportState, setExportState] = useState<ExportState>({ kind: 'idle' })
  const brandingRef = useRef(branding)
  const speedRef = useRef(speed)
  brandingRef.current = branding
  speedRef.current = speed

  const post = useCallback((message: ControlMessage) => {
    frame.current?.contentWindow?.postMessage(message, location.origin)
  }, [])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return
      if (!isStatus(event.data)) return
      const data = event.data
      switch (data.type) {
        case 'ss:status':
          setTransport((prev) =>
            reduceTransport(prev, {
              kind: 'status',
              ready: data.ready,
              playing: data.playing,
              speed: data.speed,
              elapsed: data.elapsed,
              duration: data.duration,
              busy: data.busy,
              error: data.error,
            }),
          )
          break
        case 'ss:shot:done':
          download(data.blob, `stageshow-${scene}.png`)
          setExportState({ kind: 'idle' })
          break
        case 'ss:shot:error':
          setExportState({ kind: 'error', message: data.message })
          break
        case 'ss:record:progress':
          setExportState({ kind: 'record', phase: data.phase, progress: data.progress })
          break
        case 'ss:record:done':
          download(data.blob, `stageshow-${scene}.webm`)
          setExportState({ kind: 'idle' })
          break
        case 'ss:record:error':
          setExportState({ kind: 'error', message: data.message })
          break
        default: {
          const never: never = data
          void never
        }
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [scene])

  const onLoad = useCallback(() => {
    setTransport((prev) => reduceTransport(prev, { kind: 'reset' }))
    post({ type: 'ss:props', props: brandingRef.current })
    post({ type: 'ss:ctrl', playing: true, speed: speedRef.current })
  }, [post])

  useEffect(() => {
    post({ type: 'ss:props', props: branding })
  }, [branding, post])

  const play = useCallback(() => post({ type: 'ss:ctrl', playing: true }), [post])
  const pause = useCallback(() => post({ type: 'ss:ctrl', playing: false }), [post])
  const replay = useCallback(() => post({ type: 'ss:replay' }), [post])
  const setSpeed = useCallback((next: Speed) => post({ type: 'ss:ctrl', speed: next }), [post])
  const seek = useCallback(
    (ms: number) => {
      setTransport((prev) => reduceTransport(prev, { kind: 'scrub-end' }))
      post({ type: 'ss:seek', ms })
    },
    [post],
  )
  const scrub = useCallback((ms: number) => {
    setTransport((prev) => reduceTransport(prev, { kind: 'scrub', at: ms }))
  }, [])

  const shoot = useCallback(() => {
    setExportState({ kind: 'shot' })
    post({ type: 'ss:shot', pixelRatio: 2 })
  }, [post])

  const record = useCallback(() => {
    setExportState({ kind: 'record', phase: 'capture', progress: 0 })
    post({ type: 'ss:record', fps: 30, pixelRatio: 1 })
  }, [post])

  // Branding is applied live over postMessage. The query string is only the
  // first paint, so editing a field does not reload the iframe.
  const src = useMemo(
    () => `/scene.html?scene=${scene}&branding=${encodeURIComponent(JSON.stringify(brandingRef.current))}`,
    [scene],
  )

  return { frame, src, onLoad, transport, exportState, play, pause, replay, setSpeed, seek, scrub, shoot, record }
}
