// Loop instrumentation. Scenes wrap their Stage script in trace(), which
// reports each loop's start and end on the virtual clock, so the studio's
// timeline knows the loop length and where the playhead is. The kit's Act
// scripts are deterministic under the virtual clock, so one measured loop
// holds for every loop after it.

import type { Act, Script } from '@/stageshow/kit'

export type LoopListener = {
  onLoopStart?: (at: number) => void
  onLoopEnd?: (at: number, duration: number) => void
}

let listener: LoopListener = {}

export function watchLoops(next: LoopListener) {
  listener = next
}

export function trace<S>(script: Script<S>): Script<S> {
  return async (a: Act<S>) => {
    const start = performance.now()
    listener.onLoopStart?.(start)
    await script(a)
    const end = performance.now()
    listener.onLoopEnd?.(end, end - start)
  }
}
