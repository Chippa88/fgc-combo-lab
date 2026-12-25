import { expandButtons } from './buttons'
import { chargeAvailable, emptyCharge, liveChargeFrames, tickCharge } from './charge'
import { trialClear } from './coach'
import {
  emptyGradeTelemetry,
  gradeExecution,
  isLooseTiming,
  type GradeResult,
  type GradeTelemetry,
} from './grading'
import { physicalDirection } from './sides'
import { pushHistory } from './history'
import { emptyIntegrity, measureIntegrity, type IntegrityTelemetry } from './integrity'
import { LENIENCY } from './leniency'
import { gameTimingWindows } from './gameTiming'
import { evaluateHitConfirm, rollHitConfirm, type HitConfirmFlash } from './hitConfirm'
import {
  applyPracticeGrade,
  scaleWindow,
  type PracticeSpeed,
} from './practiceSpeed'
import { evaluateHold, evaluateStep, windowFor } from './recognizer'
import { createFixedTimestepClock, FIXED_DT_MS } from './fixedTimestep'
import { cleanSocd, dirsToNumpad, type SocdMemory } from './socd'
import type { PlayerSide } from './sides'
import { formatTimingDelta, timingDelta, type TimingDelta } from './timingDelta'
import type {
  ChargeState,
  CoachEvent,
  FrameSnap,
  GameDef,
  HistoryEntry,
  Leniency,
  SocdMode,
  TrialDef,
  TrialRuntime,
  TrialStep,
} from './types'

export const FRAME_MS = FIXED_DT_MS

export interface RawInput {
  left: boolean
  right: boolean
  up: boolean
  down: boolean
  buttons: string[]
}

export interface TrainerSnapshot {
  frame: number
  fps: number
  dir: FrameSnap['dir']
  held: string[]
  raw: RawInput
  socdX: boolean
  socdY: boolean
  history: HistoryEntry[]
  charge: ChargeState
  trial: TrialRuntime
  holdCount: number
  cancelElapsed: number | null
  cancelMax: number
  lastSnap: FrameSnap | null
  airborne: boolean
  airTimer: number
  lastGrade: GradeResult | null
  lastIntegrity: IntegrityTelemetry
  timingDelta: TimingDelta | null
  timingDeltaLabel: string | null
  hitFlash: HitConfirmFlash | null
  practiceSpeed: PracticeSpeed
  side: PlayerSide
}

export class TrainerEngine {
  frame = 0
  fps = 60
  snaps: FrameSnap[] = []
  history: HistoryEntry[] = []
  historyId = 1
  charge: ChargeState = emptyCharge()
  trial: TrialRuntime = {
    status: 'idle',
    stepIndex: 0,
    lastSuccessFrame: null,
    startedAt: null,
    coach: null,
    lastDrop: null,
  }
  holdCount = 0
  airborne = false
  airTimer = 0
  launchReady = false
  socdMemory: SocdMemory = { lastX: null, lastY: null }
  prevButtons = new Set<string>()
  lastSnap: FrameSnap | null = null
  raw: RawInput = {
    left: false,
    right: false,
    up: false,
    down: false,
    buttons: [],
  }
  game: GameDef
  activeTrial: TrialDef | null = null
  socdMode: SocdMode = 'neutral'
  leniency: Leniency = 'standard'
  onCoach: ((event: CoachEvent) => void) | null = null
  onTrialEnd: ((ok: boolean, justFrame: boolean) => void) | null = null
  lastJustFrame = false
  lastGrade: GradeResult | null = null
  lastIntegrity: IntegrityTelemetry = emptyIntegrity('neutral')
  gradeTelemetry: GradeTelemetry = emptyGradeTelemetry()
  runSnaps: FrameSnap[] = []
  practiceSpeed: PracticeSpeed = 100
  side: PlayerSide = 'p1'
  hitConfirmEnabled = false
  hitFlash: HitConfirmFlash | null = null
  lastTimingDelta: TimingDelta | null = null
  blockWaitFrom: number | null = null
  fpsFrames = 0
  fpsStamp = 0

  constructor(game: GameDef) {
    this.game = game
  }

  setGame(game: GameDef) {
    this.game = game
    this.resetTrial(true)
  }

  armTrial(trial: TrialDef | null) {
    this.activeTrial = trial
    this.resetTrial(false)
    if (trial) {
      this.trial.status = 'running'
      this.trial.startedAt = this.frame
      this.hitFlash = this.hitConfirmEnabled ? rollHitConfirm() : null
    }
  }

  forceClear(options?: { extraInputs?: number; loose?: boolean }) {
    const trial = this.activeTrial
    if (!trial || this.trial.status !== 'running') return
    this.trial.stepIndex = trial.steps.length
    this.trial.status = 'success'
    if (options?.extraInputs) this.gradeTelemetry.extraInputs += options.extraInputs
    if (options?.loose) this.gradeTelemetry.looseSteps += 1
    this.finishGrade(true)
    this.emit({ kind: 'success', text: trialClear(trial.name), frame: this.frame })
    this.onTrialEnd?.(true, this.lastJustFrame)
  }

  forceFail(message = 'Dropped the sequence') {
    if (!this.activeTrial || this.trial.status !== 'running') return
    this.failTrial(message, this.frame)
  }

  resetTrial(idle: boolean) {
    this.trial = {
      status: idle || !this.activeTrial ? 'idle' : 'running',
      stepIndex: 0,
      lastSuccessFrame: null,
      startedAt: idle ? null : this.frame,
      coach: null,
      lastDrop: null,
    }
    this.holdCount = 0
    this.lastJustFrame = false
    this.lastGrade = null
    this.gradeTelemetry = emptyGradeTelemetry()
    this.runSnaps = []
    this.airborne = false
    this.airTimer = 0
    this.launchReady = false
    this.blockWaitFrom = null
    this.hitFlash = null
  }

  tick(input: RawInput, nowMs: number): TrainerSnapshot {
    this.frame += 1
    const sided =
      this.side === 'p2'
        ? { ...input, left: input.right, right: input.left }
        : input
    this.raw = sided
    this.updateFps(nowMs)

    if (sided.left && !this.rawWas('left')) this.socdMemory.lastX = 'left'
    if (sided.right && !this.rawWas('right')) this.socdMemory.lastX = 'right'
    if (sided.up && !this.rawWas('up')) this.socdMemory.lastY = 'up'
    if (sided.down && !this.rawWas('down')) this.socdMemory.lastY = 'down'

    const cleaned = cleanSocd(sided, this.socdMode, this.socdMemory)
    const dir = dirsToNumpad(cleaned)
    const held = this.sortedHeld(sided.buttons)
    const pressed = held.filter((b) => !this.prevButtons.has(b))
    const released = [...this.prevButtons].filter((b) => !held.includes(b))
    this.prevButtons = new Set(held)

    const snap: FrameSnap = {
      frame: this.frame,
      dir,
      left: cleaned.left,
      right: cleaned.right,
      up: cleaned.up,
      down: cleaned.down,
      rawLeft: sided.left,
      rawRight: sided.right,
      rawUp: sided.up,
      rawDown: sided.down,
      socdX: cleaned.socdX,
      socdY: cleaned.socdY,
      held,
      pressed,
      released,
    }
    this.lastSnap = snap
    this.snaps.push(snap)
    if (this.snaps.length > 120) this.snaps.shift()
    if (this.trial.status === 'running') {
      this.runSnaps.push(snap)
      this.collectLiveTelemetry(snap)
    }

    this.charge = tickCharge(
      this.charge,
      dir,
      LENIENCY[this.leniency].chargeBuffer,
    )
    this.tickAir(dir)

    // Store the actual input so switching sides never rewrites previous entries.
    const recorded = this.side === 'p2' ? { ...snap, dir: physicalDirection(snap.dir, this.side) } : snap
    const hist = pushHistory(this.history, recorded, this.historyId)
    this.history = hist.entries
    this.historyId = hist.nextId

    this.advanceTrial(snap)
    this.copyRaw(sided)

    return this.snapshot()
  }

  private heldScratch: string[] = []

  private sortedHeld(buttons: string[]): string[] {
    this.heldScratch.length = 0
    for (const btn of buttons) this.heldScratch.push(btn)
    this.heldScratch.sort()
    return this.heldScratch
  }

  private copyRaw(input: RawInput) {
    this.prevRaw.left = input.left
    this.prevRaw.right = input.right
    this.prevRaw.up = input.up
    this.prevRaw.down = input.down
    this.prevRaw.buttons.length = 0
    for (const btn of input.buttons) this.prevRaw.buttons.push(btn)
  }

  private prevRaw: RawInput = {
    left: false,
    right: false,
    up: false,
    down: false,
    buttons: [],
  }

  private rawWas(dir: 'left' | 'right' | 'up' | 'down'): boolean {
    return this.prevRaw[dir]
  }

  private tickAir(dir: FrameSnap['dir']) {
    const up = dir === 7 || dir === 8 || dir === 9
    if (up && (!this.airborne || this.launchReady)) {
      this.airborne = true
      this.airTimer = 72
      this.launchReady = false
      return
    }
    if (!this.airborne) return
    this.airTimer -= 1
    if (this.airTimer <= 0) {
      this.airborne = false
      this.airTimer = 0
    }
  }

  private updateFps(nowMs: number) {
    if (this.fpsStamp === 0) this.fpsStamp = nowMs
    this.fpsFrames += 1
    const dt = nowMs - this.fpsStamp
    if (dt >= 500) {
      this.fps = Math.round((this.fpsFrames * 1000) / dt)
      this.fpsFrames = 0
      this.fpsStamp = nowMs
    }
  }

  private emit(event: CoachEvent) {
    this.trial.coach = event
    this.onCoach?.(event)
  }

  private advanceTrial(snap: FrameSnap) {
    const trial = this.activeTrial
    if (!trial || this.trial.status !== 'running') return
    const step = trial.steps[this.trial.stepIndex]
    if (!step) return

    if (
      this.hitConfirmEnabled &&
      this.hitFlash === 'block' &&
      this.trial.stepIndex >= 1 &&
      this.blockWaitFrom !== null
    ) {
      const win = windowFor(step, trial.steps[this.trial.stepIndex - 1], this.leniency, this.practiceSpeed, this.game.id)
      const elapsed = snap.frame - this.blockWaitFrom
      const attempted = snap.pressed.length > 0
      const verdict = evaluateHitConfirm({
        flash: 'block',
        starterDone: true,
        followUpAttempted: attempted,
        comboComplete: false,
        blockWindowExpired: elapsed > win.max,
      })
      if (verdict.status === 'fail') {
        this.failTrial(verdict.message ?? 'Punished on Block!', snap.frame)
        return
      }
      if (verdict.status === 'success') {
        this.trial.status = 'success'
        this.finishGrade(true)
        this.emit({ kind: 'success', text: 'Safe stop on block', frame: snap.frame })
        this.onTrialEnd?.(true, false)
        return
      }
      return
    }

    if (step.air === 'ground' && this.airborne && snap.pressed.length > 0) {
      this.airborne = false
      this.airTimer = 0
    }

    if (step.air === 'air' && !this.airborne && this.trial.lastSuccessFrame !== null) {
      const elapsed = snap.frame - this.trial.lastSuccessFrame
      if (elapsed > (step.windowMax ?? gameTimingWindows(this.game.id, this.leniency).cancelMax) + 8) {
        this.failTrial('Landed — jump-cancel and finish the air string before landing', snap.frame)
        return
      }
    }

    if (step.kind === 'hold' || step.kind === 'holdButton') {
      if (step.kind === 'holdButton') {
        const btn = step.holdButton ?? step.buttons[0]
        if (btn && snap.held.includes(btn)) this.holdCount += 1
        else this.holdCount = 0
        if (this.holdCount >= (step.holdFrames ?? 16)) {
          this.succeedStep(step.name, snap.frame, false)
        } else if (
          this.trial.lastSuccessFrame !== null &&
          snap.frame - this.trial.lastSuccessFrame >
            (step.windowMax ?? gameTimingWindows(this.game.id, this.leniency).cancelMax) + (step.holdFrames ?? 16)
        ) {
          this.failTrial(`Hold ${btn ?? 'the button'} for ${step.name}`, snap.frame)
        }
        return
      }
      const hold = evaluateHold(step, snap, this.holdCount)
      this.holdCount = hold.nextHold
      if (hold.done) {
        this.succeedStep(step.name, snap.frame, false)
      } else if (
        this.trial.lastSuccessFrame !== null &&
        snap.frame - this.trial.lastSuccessFrame >
          (step.windowMax ?? gameTimingWindows(this.game.id, this.leniency).cancelMax)
      ) {
        this.failTrial(
          `Too late — hold ${step.holdDir ?? 'forward'} for the follow-up`,
          snap.frame,
        )
      }
      return
    }

    const result = evaluateStep({
      step,
      prev: trial.steps[this.trial.stepIndex - 1],
      game: this.game,
      snaps: this.snaps,
      charge: this.charge,
      lastSuccessFrame: this.trial.lastSuccessFrame,
      leniency: this.leniency,
      airborne: this.airborne,
      practiceSpeed: this.practiceSpeed,
    })

    if (result.type === 'pending') return
    if (result.type === 'fail') {
      const prev = trial.steps[this.trial.stepIndex - 1]
      if (this.trial.lastSuccessFrame !== null) {
        const win = windowFor(step, prev, this.leniency, this.practiceSpeed, this.game.id)
        this.lastTimingDelta = timingDelta(snap.frame - this.trial.lastSuccessFrame, win.min, win.max)
      }
      this.failTrial(result.message, snap.frame)
      return
    }
    this.noteStepQuality(step, trial.steps[this.trial.stepIndex - 1], result.frames)
    this.succeedStep(result.message, snap.frame, Boolean(result.justFrame))
    if (this.hitConfirmEnabled && this.hitFlash === 'block' && this.trial.stepIndex === 1) {
      this.blockWaitFrom = snap.frame
    }
    if (step.kind === 'jump' || step.launch) {
      this.launchReady = Boolean(step.launch)
      if (step.kind === 'jump') {
        this.airborne = true
        this.airTimer = 72
        this.launchReady = false
      }
    }
    if ((step.motion === 'ff' || step.dash) && this.airborne) {
      this.airTimer = Math.max(this.airTimer, 48)
    }
  }

  private succeedStep(message: string, frame: number, justFrame: boolean) {
    const trial = this.activeTrial
    if (!trial) return
    this.lastJustFrame = this.lastJustFrame || justFrame
    this.trial.lastSuccessFrame = frame
    this.trial.stepIndex += 1
    this.holdCount = 0
    this.emit({
      kind: justFrame ? 'electric' : 'success',
      text: message,
      frame,
    })
    if (this.trial.stepIndex >= trial.steps.length) {
      this.trial.status = 'success'
      this.lastTimingDelta = null
      this.finishGrade(true)
      this.emit({ kind: 'success', text: trialClear(trial.name), frame })
      this.onTrialEnd?.(true, this.lastJustFrame)
    }
  }

  private failTrial(message: string, frame: number) {
    this.trial.status = 'fail'
    this.trial.lastDrop = message
    this.lastGrade = null
    this.lastIntegrity = measureIntegrity(this.runSnaps, this.socdMode)
    this.emit({ kind: 'fail', text: message, frame })
    this.onTrialEnd?.(false, false)
  }

  private collectLiveTelemetry(snap: FrameSnap) {
    const trial = this.activeTrial
    const step = trial?.steps[this.trial.stepIndex]
    if (!trial || !step) return
    if ((snap.left && snap.right) || (snap.up && snap.down)) {
      this.gradeTelemetry.dirtySocd += 1
    }
    if (snap.pressed.length === 0) return
    const allowed = new Set([
      ...step.buttons,
      ...(step.anyButtons ?? []),
      ...expandButtons(this.game, [...step.buttons, ...(step.anyButtons ?? [])]),
    ])
    for (const btn of snap.pressed) {
      if (step.buttons.length === 0) {
        this.gradeTelemetry.extraInputs += 1
        continue
      }
      if (!allowed.has(btn)) this.gradeTelemetry.extraInputs += 1
    }
  }

  private noteStepQuality(step: TrialStep, prev: TrialStep | undefined, frames: number) {
    const timed = this.trial.lastSuccessFrame !== null
    if (timed) {
      this.gradeTelemetry.timedSteps += 1
      if (isLooseTiming(frames, step, prev, true)) this.gradeTelemetry.looseSteps += 1
      else this.gradeTelemetry.tightCancels += 1
    }
    if (step.chargeDir && step.chargeFrames) {
      const live = liveChargeFrames(this.charge, step.chargeDir)
      const available = chargeAvailable(this.charge, step.chargeDir)
      if (live < step.chargeFrames && available >= step.chargeFrames) {
        this.gradeTelemetry.dirtyCharge += 1
      }
    }
  }

  private finishGrade(ok: boolean) {
    this.lastIntegrity = measureIntegrity(this.runSnaps, this.socdMode)
    this.lastGrade = applyPracticeGrade(gradeExecution(ok, this.gradeTelemetry), this.practiceSpeed)
  }

  private cachedSnap: TrainerSnapshot | null = null

  snapshot(): TrainerSnapshot {
    const step = this.activeTrial?.steps[this.trial.stepIndex]
    const prev = this.activeTrial?.steps[this.trial.stepIndex - 1]
    const w = gameTimingWindows(this.game.id, this.leniency)
    const cancelMax = scaleWindow(
      step?.windowMax ??
        (prev && step && step.motion !== 'none' ? w.cancelMax : w.linkMax),
      this.practiceSpeed,
    )
    const cancelElapsed =
      this.trial.lastSuccessFrame !== null && this.trial.status === 'running'
        ? this.frame - this.trial.lastSuccessFrame
        : null
    const held = this.lastSnap?.held ?? this.emptyHeld
    if (!this.cachedSnap) {
      this.cachedSnap = {
        frame: this.frame,
        fps: this.fps,
        dir: this.lastSnap?.dir ?? 5,
        held,
        raw: this.raw,
        socdX: this.lastSnap?.socdX ?? false,
        socdY: this.lastSnap?.socdY ?? false,
        history: this.history,
        charge: this.charge,
        trial: this.trial,
        holdCount: this.holdCount,
        cancelElapsed,
        cancelMax,
        lastSnap: this.lastSnap,
        airborne: this.airborne,
        airTimer: this.airTimer,
        lastGrade: this.lastGrade,
        lastIntegrity: this.lastIntegrity,
        timingDelta: this.lastTimingDelta,
        timingDeltaLabel: this.lastTimingDelta ? formatTimingDelta(this.lastTimingDelta) : null,
        hitFlash: this.hitFlash,
        practiceSpeed: this.practiceSpeed,
        side: this.side,
      }
      return this.cachedSnap
    }
    const snap = this.cachedSnap
    snap.frame = this.frame
    snap.fps = this.fps
    snap.dir = this.lastSnap?.dir ?? 5
    snap.held = held
    snap.raw = this.raw
    snap.socdX = this.lastSnap?.socdX ?? false
    snap.socdY = this.lastSnap?.socdY ?? false
    snap.history = this.history
    snap.charge = this.charge
    snap.trial = this.trial
    snap.holdCount = this.holdCount
    snap.cancelElapsed = cancelElapsed
    snap.cancelMax = cancelMax
    snap.lastSnap = this.lastSnap
    snap.airborne = this.airborne
    snap.airTimer = this.airTimer
    snap.lastGrade = this.lastGrade
    snap.lastIntegrity = this.lastIntegrity
    snap.timingDelta = this.lastTimingDelta
    snap.timingDeltaLabel = this.lastTimingDelta ? formatTimingDelta(this.lastTimingDelta) : null
    snap.hitFlash = this.hitFlash
    snap.practiceSpeed = this.practiceSpeed
    snap.side = this.side
    return snap
  }

  private emptyHeld: string[] = []
}

export function startFixedLoop(
  onFrame: (now: number) => void,
): () => void {
  let raf = 0
  let last = performance.now()
  const clock = createFixedTimestepClock()
  const loop = (now: number) => {
    const steps = clock.advance(now - last)
    last = now
    for (let i = 0; i < steps; i += 1) onFrame(now)
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
  return () => cancelAnimationFrame(raf)
}
