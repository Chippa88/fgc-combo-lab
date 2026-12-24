export interface StageRafLoop {
  start: () => void
  stop: () => void
  setHidden: (hidden: boolean) => void
  isRunning: () => boolean
}

export function createStageRafLoop(opts: {
  requestFrame?: (cb: (now: number) => void) => number
  cancelFrame?: (id: number) => void
  draw: () => void
  isIdle: () => boolean
}): StageRafLoop {
  const requestFrame = opts.requestFrame ?? ((cb) => requestAnimationFrame(cb))
  const cancelFrame = opts.cancelFrame ?? ((id) => cancelAnimationFrame(id))
  let raf = 0
  let running = false
  let hidden = false

  const loop = (now: number) => {
    if (!running || hidden) return
    if (!opts.isIdle()) opts.draw()
    raf = requestFrame(loop)
    void now
  }

  return {
    start() {
      if (running || hidden) return
      running = true
      raf = requestFrame(loop)
    },
    stop() {
      running = false
      if (raf) cancelFrame(raf)
      raf = 0
    },
    setHidden(next) {
      hidden = next
      if (hidden) {
        running = false
        if (raf) cancelFrame(raf)
        raf = 0
        return
      }
      if (!running) {
        running = true
        raf = requestFrame(loop)
      }
    },
    isRunning() {
      return running && !hidden
    },
  }
}
