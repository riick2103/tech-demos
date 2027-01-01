// Exports. A still is one html-to-image rasterization of the scene. A video
// is two passes: first the loop is replayed deterministically on the virtual
// clock, one frame at a time, each frame rasterized and kept as a compressed
// image; then the frames are played back onto a canvas in real time while
// MediaRecorder records the canvas stream. The capture pass can be slower
// than real time without affecting the recording, and the result is
// frame-exact: the same loop every export.

import { getFontEmbedCSS, toBlob, toCanvas } from 'html-to-image'
import type { ClockControl } from '@/stageshow/kit'

type Native = {
  raf: (cb: FrameRequestCallback) => number
  cancelRaf: (id: number) => void
  now: () => number
  setTimeout: (cb: () => void, ms: number) => number
}

const MAX_SECONDS = 45

function shotRoot(): HTMLElement {
  const root = document.getElementById('shot-root')
  if (!root) throw new Error('Nothing to capture')
  return root
}

export async function shoot(pixelRatio: number): Promise<Blob> {
  const root = shotRoot()
  const blob = await toBlob(root, {
    pixelRatio,
    backgroundColor: 'transparent',
    style: { margin: '0' },
  })
  if (!blob) throw new Error('The still came back empty')
  return blob
}

export async function record({
  clock,
  native,
  fps,
  pixelRatio,
  loop,
  remount,
  nextLoopStart,
  settle,
  onProgress,
}: {
  clock: ClockControl
  native: Native
  fps: number
  pixelRatio: number
  loop: { startAt: number | null; duration: number | null; ended: boolean }
  remount: () => void
  nextLoopStart: () => Promise<void>
  settle: () => Promise<void>
  onProgress: (phase: 'capture' | 'encode', progress: number) => void
}): Promise<{ blob: Blob; mimeType: string }> {
  const root = shotRoot()

  // Restart the loop so the recording begins at its seam.
  const started = nextLoopStart()
  remount()
  await settle()
  await Promise.race([started, new Promise<void>((resolve) => native.setTimeout(resolve, 4000))])
  await clock.settle()
  await clock.flushLayout()

  // Pass 1: step the virtual clock and rasterize each frame.
  const frameMs = 1000 / fps
  const expected = loop.duration !== null ? Math.ceil(loop.duration / frameMs) + 1 : null
  const maxFrames = Math.ceil((MAX_SECONDS * 1000) / frameMs)
  const fontCss = await getFontEmbedCSS(root)
  const frames: Blob[] = []
  let width = 0
  let height = 0
  for (let i = 0; i < maxFrames; i++) {
    const canvas = await toCanvas(root, {
      pixelRatio,
      backgroundColor: getComputedStyle(document.body).backgroundColor === 'rgba(0, 0, 0, 0)' ? '#ffffff' : undefined,
      fontEmbedCSS: fontCss,
      style: { margin: '0' },
    })
    width ||= canvas.width
    height ||= canvas.height
    const frame = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92))
    if (!frame) throw new Error('A frame failed to rasterize')
    frames.push(frame)
    onProgress('capture', expected ? Math.min(0.99, frames.length / expected) : (frames.length % 100) / 100)
    // The stage starts the next loop in the same turn the script ends, so
    // `loop.ended` can flip back to false before this check. Stop once the
    // captured frames cover the measured loop.
    const covered = loop.duration !== null && (frames.length - 1) * frameMs >= loop.duration
    if (loop.ended || covered) break
    await clock.advance(frameMs)
    await clock.flushLayout()
  }
  onProgress('capture', 1)

  // Pass 2: play the frames back in real time onto a recorded canvas.
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No 2d context for encoding')
  const stream = canvas.captureStream(0)
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack
  const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
  const recorder = new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 14_000_000,
  })
  const chunks: BlobPart[] = []
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data)
  }
  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve()
    recorder.onerror = () => reject(new Error('MediaRecorder failed'))
  })

  // Decode ahead of the draw loop so playback never stalls on decode.
  const bitmaps: (ImageBitmap | null)[] = frames.map(() => null)
  let decoded = 0
  const decodeAhead = async (upTo: number) => {
    while (decoded < Math.min(upTo, frames.length)) {
      const i = decoded++
      bitmaps[i] = await createImageBitmap(frames[i]!)
    }
  }
  await decodeAhead(Math.min(24, frames.length))

  recorder.start()
  const t0 = native.now()
  // Lead the recording with the first frame held briefly so players that
  // seek to 0 show a settled image.
  for (let i = 0; i < frames.length; i++) {
    const due = t0 + i * frameMs
    await decodeAhead(i + 16)
    const wait = due - native.now()
    if (wait > 1) await new Promise<void>((resolve) => native.setTimeout(resolve, wait))
    const bitmap = bitmaps[i] ?? (await createImageBitmap(frames[i]!))
    ctx.drawImage(bitmap, 0, 0)
    track.requestFrame()
    bitmap.close()
    bitmaps[i] = null
    onProgress('encode', (i + 1) / frames.length)
  }
  // Hold the last frame a beat so the seam reads, then stop on a real delay.
  await new Promise<void>((resolve) => native.setTimeout(resolve, 120))
  recorder.stop()
  await stopped
  const blob = new Blob(chunks, { type: mimeType || 'video/webm' })
  if (!blob.size) throw new Error('The recording came back empty')
  return { blob, mimeType: mimeType || 'video/webm' }
}
