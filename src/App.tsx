import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { playRhythmTrack, playTone } from './audio/sfx'
import {
  applyStageResult,
  findStageTrial,
  readChallengeFromLocation,
  runConsistency,
  startRun,
  todayStamp,
  type ChallengePayload,
  type RushRunState,
} from './data/bossRush'
import { loadCharacterMoves, loadRoster, type MoveData } from './data/frameData'
import { GAMES, ROSTER, getGame } from './data/games'
import { generateTrials, mergeRoster } from './data/generateTrials'
import { motionLabTrials } from './data/motionLab'
import { parseMoveStep } from './data/notation'
import { readComboFromLocation, trialFromNotation } from './data/comboShare'
import {
  resolveGameBnb,
  resolveGameLegendary,
  trackCharacterIds,
} from './data/resolveTracks'
import { formatMasteryRates, type GradeResult } from './engine/grading'
import { recordHitConfirm, type HitConfirmStats } from './engine/hitConfirm'
import { canSubmitBossRush } from './engine/practiceSpeed'
import { buildRhythmPlan } from './engine/rhythm'
import { mirrorTrial, nextAlternateSide } from './engine/sides'
import { startFixedLoop, TrainerEngine, type TrainerSnapshot } from './engine/trainer'
import { type CharacterDef, type GameId, type LegendaryTier, type TrialDef } from './engine/types'
import type { MoveDexEntry } from './data/movedex'
import { GamepadState, mergeInputs, type PadLive } from './input/gamepad'
import { KeyboardState } from './input/keyboard'
import {
  defaultGamepad,
  defaultKeyboard,
  type DirSlot,
  type PadSource,
  type PresetId,
} from './input/presets'
import {
  loadDisplay,
  saveDisplay,
  type DisplaySettings,
} from './storage/display'
import {
  emptyTrialProgress,
  loadCustom,
  loadGamepad,
  loadKeyboard,
  loadPreset,
  loadProgress,
  loadSettings,
  progressKey,
  saveCustom,
  saveGamepad,
  saveKeyboard,
  savePreset,
  saveProgress,
  saveSettings,
  type ProgressState,
  type Settings,
} from './storage/persist'
import {
  cloudProgressSync,
  getAuthSnapshot,
  getSupabase,
  type AuthSnapshot,
} from './storage/cloud'
import {
  leaderboardAdapter,
  loadProfile,
  saveProfile,
  setLeaderboardAdapter,
  type PlayerProfile,
} from './storage/leaderboard'
import {
  bumpDailyStreak,
  hydrateMastery,
  loadMastery,
  normalizeController,
  recordMastery,
  saveMastery,
  type MasteryEntryType,
  type MasteryState,
} from './storage/mastery'
import { createLeaderboardAdapter } from './storage/supabaseLeaderboard'
import {
  emptyRehearsal,
  loadRehearsal,
  recordRehearsal,
  rehearsalKey,
  saveRehearsal,
  type RehearsalState,
} from './storage/rehearsal'
import {
  DEMO_PEER_HANDLE,
  DEMO_PEER_ID,
  hideKudosNote,
  loadCommunity,
  muteSender,
  readProfileFromLocation,
  saveCommunity,
  sendLocalKudos,
  upsertCombo,
  visibleInbox,
  type CommunityState,
  type CustomComboRecord,
  type KudosBadgeId,
} from './storage/community'
import {
  loadHitConfirmStats,
  loadProLab,
  loadSideStreaks,
  saveHitConfirmStats,
  saveProLab,
  saveSideStreaks,
  type ProLabSettings,
  type SideStreaks,
} from './storage/proLab'
import { AccountModal } from './ui/AccountModal'
import { AttackStrip } from './ui/AttackStrip'
import { CharacterPicker } from './ui/CharacterPicker'
import { ControllerViz } from './ui/ControllerViz'
import { DisplaySettingsPanel } from './ui/DisplaySettings'
import { ProLabBar } from './ui/ProLabBar'
import { FrameMeter } from './ui/FrameMeter'
import { GauntletHud } from './ui/GauntletHud'
import { GradeBadge } from './ui/GradeBadge'
import { InputConfigPanel } from './ui/InputConfigPanel'
import { InputHistory } from './ui/InputHistory'
import { LeaderboardPanel } from './ui/LeaderboardPanel'
import { LegendaryMeta } from './ui/LegendaryMeta'
import { MoveList } from './ui/MoveList'
import { RehearsalTracker } from './ui/RehearsalTracker'

const BossRushPanel = lazy(() => import('./ui/BossRushPanel').then((m) => ({ default: m.BossRushPanel })))
const MoveDexPanel = lazy(() => import('./ui/MoveDexPanel').then((m) => ({ default: m.MoveDexPanel })))
const StatsPanel = lazy(() => import('./ui/StatsPanel').then((m) => ({ default: m.StatsPanel })))
const Step25Guide = lazy(() => import('./ui/Step25Guide').then((m) => ({ default: m.Step25Guide })))
const CustomBuilder = lazy(() => import('./ui/CustomBuilder').then((m) => ({ default: m.CustomBuilder })))
const ProfilePanel = lazy(() => import('./ui/ProfilePanel').then((m) => ({ default: m.ProfilePanel })))
const KudosInbox = lazy(() => import('./ui/KudosInbox').then((m) => ({ default: m.KudosInbox })))

const DAILY_STAMP_KEY = 'combo-lab-daily-stamp'
const E2E =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('e2e') === '1'

const EMPTY_SNAP: TrainerSnapshot | null = null

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => {
    const loaded = loadSettings()
    return { ...loaded, preset: loadPreset(loaded.gameId, loaded.preset) }
  })
  const [display, setDisplay] = useState<DisplaySettings>(() => loadDisplay())
  const [displayOpen, setDisplayOpen] = useState(false)
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())
  const [custom, setCustom] = useState<TrialDef[]>(() => loadCustom())
  const [keyboard, setKeyboard] = useState(() =>
    loadKeyboard(settings.gameId, settings.preset, settings.wasdUp),
  )
  const [gamepad, setGamepad] = useState(() => loadGamepad(settings.gameId))
  const [snap, setSnap] = useState<TrainerSnapshot | null>(EMPTY_SNAP)
  const [configOpen, setConfigOpen] = useState(true)
  const [capturing, setCapturing] = useState<string | null>(null)
  const [padLive, setPadLive] = useState<PadLive>({ name: null, pressed: [] })
  const [remoteRoster, setRemoteRoster] = useState<{ id: string; name: string }[]>([])
  const [movesById, setMovesById] = useState<Record<string, MoveData[]>>({})
  const [moveSource, setMoveSource] = useState<string | null>(null)
  const [movesLoading, setMovesLoading] = useState(false)
  const [activeMove, setActiveMove] = useState<MoveData | null>(null)
  const [meterPlayhead, setMeterPlayhead] = useState<number | null>(null)
  const [trackMoves, setTrackMoves] = useState<Record<string, MoveData[]>>({})
  const [rehearsal, setRehearsal] = useState<RehearsalState>(() => loadRehearsal())
  const [legendaryFilter, setLegendaryFilter] = useState<LegendaryTier | 'all'>('all')
  const [rush, setRush] = useState<RushRunState | null>(null)
  const [rushNow, setRushNow] = useState(() => Date.now())
  const [lbTick, setLbTick] = useState(0)
  const [dailyStamp, setDailyStamp] = useState(() => localStorage.getItem(DAILY_STAMP_KEY) ?? '')
  const [mastery, setMastery] = useState<MasteryState>(() => loadMastery())
  const [lastGrade, setLastGrade] = useState<GradeResult | null>(null)
  const [accountOpen, setAccountOpen] = useState(false)
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile())
  const [auth, setAuth] = useState<AuthSnapshot>({ configured: false, session: null, user: null })
  const [boardRuns, setBoardRuns] = useState<import('./storage/leaderboard').LeaderboardEntry[]>([])
  const [labBasicsOpen, setLabBasicsOpen] = useState(false)
  const [proLab, setProLab] = useState<ProLabSettings>(() => loadProLab())
  const [hitStats, setHitStats] = useState<HitConfirmStats>(() => loadHitConfirmStats())
  const [sideStreaks, setSideStreaks] = useState<SideStreaks>(() => loadSideStreaks())
  const [community, setCommunity] = useState<CommunityState>(() => loadCommunity())
  const [profileHandle, setProfileHandle] = useState(() => readProfileFromLocation() ?? '')
  const [inboxOpen, setInboxOpen] = useState(false)
  const [sharedTrial, setSharedTrial] = useState<import('./engine/types').TrialDef | null>(null)
  const bindsGameRef = useRef(settings.gameId)
  const rushRef = useRef<RushRunState | null>(null)
  const masteryRef = useRef(mastery)
  const profileRef = useRef(profile)
  const proLabRef = useRef(proLab)
  const rhythmStopRef = useRef<(() => void) | null>(null)

  const game = getGame(settings.gameId)
  const tuned = ROSTER[settings.gameId]
  const roster: CharacterDef[] = useMemo(
    () => mergeRoster(game, remoteRoster, tuned, movesById),
    [game, remoteRoster, tuned, movesById],
  )
  const character =
    roster.find((c) => c.id === settings.characterId) ??
    roster[0] ??
    tuned[0] ?? { id: '', name: '', trials: [] }
  const lab = useMemo(() => motionLabTrials(settings.gameId), [settings.gameId])
  const characterMoves = movesById[character?.id ?? ''] ?? []
  const gameTrackMoves = useMemo(() => {
    const out: Record<string, MoveData[]> = {}
    for (const id of trackCharacterIds(settings.gameId)) {
      out[id] = trackMoves[`${settings.gameId}:${id}`] ?? movesById[id] ?? []
    }
    return out
  }, [settings.gameId, trackMoves, movesById])
  const bnbTrials = useMemo(
    () => resolveGameBnb(game, gameTrackMoves),
    [game, gameTrackMoves],
  )
  const legendaryTrials = useMemo(
    () => resolveGameLegendary(game, gameTrackMoves),
    [game, gameTrackMoves],
  )
  const filteredLegendary = legendaryTrials.filter(
    (t) => legendaryFilter === 'all' || t.legendaryTier === legendaryFilter,
  )
  const rushStage = rush && !rush.finished ? rush.stages[rush.stageIndex] : null
  const rushTrial = rushStage
    ? findStageTrial(
        rushStage,
        resolveGameBnb(getGame(rushStage.gameId), {
          [rushStage.characterId]:
            trackMoves[`${rushStage.gameId}:${rushStage.characterId}`] ?? [],
        }),
        resolveGameLegendary(getGame(rushStage.gameId), {
          [rushStage.characterId]:
            trackMoves[`${rushStage.gameId}:${rushStage.characterId}`] ?? [],
        }),
      )
    : null

  const moveTrial: TrialDef | null = useMemo(() => {
    if (!activeMove) return null
    return {
      id: `move-${activeMove.id}`,
      name: activeMove.name,
      difficulty: 'Easy',
      summary: `Drill ${activeMove.notation} and read the listed frame data.`,
      steps: [parseMoveStep(game, activeMove.notation, activeMove.name)],
    }
  }, [activeMove, game])

  const trials: TrialDef[] =
    settings.mode === 'lab'
      ? lab
      : settings.mode === 'custom'
        ? sharedTrial
          ? [sharedTrial, ...custom.filter((t) => t.id !== sharedTrial.id)]
          : custom
        : settings.mode === 'moves'
          ? moveTrial
            ? [moveTrial]
            : character?.trials ?? []
          : settings.mode === 'rehearsal'
            ? bnbTrials
            : settings.mode === 'legendary'
              ? filteredLegendary
              : settings.mode === 'boss'
                ? rushTrial
                  ? [rushTrial]
                  : []
                : character?.trials ?? []
  const rawTrial =
    settings.mode === 'boss'
      ? rushTrial
      : trials.find((t) => t.id === settings.trialId) ?? trials[0] ?? null
  const activeTrial = rawTrial ? mirrorTrial(rawTrial, proLab.side) : null

  const engineRef = useRef(new TrainerEngine(game))
  const keyRef = useRef(new KeyboardState(keyboard))
  const padRef = useRef(new GamepadState(gamepad))
  const settingsRef = useRef(settings)
  const displayRef = useRef(display)

  useEffect(() => {
    settingsRef.current = settings
    saveSettings(settings)
    document.body.classList.toggle('stealth', settings.stealth)
    document.title = settings.stealth
      ? 'Keystroke Latency & Input Diagnostics'
      : 'FGC Combo Lab'
  }, [settings])

  useEffect(() => {
    displayRef.current = display
    saveDisplay(display)
  }, [display])

  useEffect(() => {
    saveProgress(progress)
  }, [progress])

  useEffect(() => {
    saveRehearsal(rehearsal)
  }, [rehearsal])

  useEffect(() => {
    masteryRef.current = mastery
    saveMastery(mastery)
  }, [mastery])

  useEffect(() => {
    profileRef.current = profile
    saveProfile(profile)
  }, [profile])

  useEffect(() => {
    proLabRef.current = proLab
    saveProLab(proLab)
    const engine = engineRef.current
    engine.side = proLab.side
    engine.practiceSpeed = proLab.practiceSpeed
    engine.hitConfirmEnabled = proLab.hitConfirm
  }, [proLab])

  useEffect(() => {
    saveHitConfirmStats(hitStats)
  }, [hitStats])

  useEffect(() => {
    saveSideStreaks(sideStreaks)
  }, [sideStreaks])

  useEffect(() => {
    saveCommunity(community)
  }, [community])

  useEffect(() => {
    setLeaderboardAdapter(createLeaderboardAdapter())
    void getAuthSnapshot().then(setAuth)
    let unsubscribe: (() => void) | undefined
    void getSupabase().then((supabase) => {
      if (!supabase) return
      const { data } = supabase.auth.onAuthStateChange(() => {
        void getAuthSnapshot().then(async (snap) => {
          setAuth(snap)
          if (snap.user) {
            const merged = await cloudProgressSync.mergeAndSync()
            setMastery(merged)
            setProfile(loadProfile())
          }
        })
      })
      unsubscribe = () => data.subscription.unsubscribe()
    })
    return () => unsubscribe?.()
  }, [])

  useEffect(() => {
    rushRef.current = rush
  }, [rush])

  useEffect(() => {
    if (!rush || rush.finished) return
    const id = window.setInterval(() => setRushNow(Date.now()), 50)
    return () => window.clearInterval(id)
  }, [rush])

  useEffect(() => {
    void hydrateMastery().then(setMastery)
  }, [])

  useEffect(() => {
    let cancelled = false
    const needed = new Set<string>()
    if (settings.mode === 'rehearsal' || settings.mode === 'legendary') {
      for (const id of trackCharacterIds(settings.gameId)) needed.add(`${settings.gameId}:${id}`)
    }
    if (rush) {
      for (const stage of rush.stages) needed.add(`${stage.gameId}:${stage.characterId}`)
    }
    if (needed.size === 0) return
    Promise.all(
      [...needed].map(async (key) => {
        const [gameId, characterId] = key.split(':') as [GameId, string]
        const file = await loadCharacterMoves(gameId, characterId)
        return { key, moves: file?.moves ?? [] }
      }),
    ).then((rows) => {
      if (cancelled) return
      setTrackMoves((prev) => {
        const next = { ...prev }
        for (const row of rows) next[row.key] = row.moves
        return next
      })
    })
    return () => {
      cancelled = true
    }
  }, [settings.mode, settings.gameId, rush])

  useEffect(() => {
    saveCustom(custom)
  }, [custom])

  useEffect(() => {
    let cancelled = false
    setRemoteRoster([])
    setMovesById({})
    setActiveMove(null)
    loadRoster(settings.gameId).then((file) => {
      if (cancelled || !file) return
      setRemoteRoster(file.characters.map((c) => ({ id: c.id, name: c.name })))
      setMoveSource(file.source)
      setSettings((s) => {
        if (file.characters.some((c) => c.id === s.characterId)) return s
        const first = file.characters[0]
        if (!first) return s
        return { ...s, characterId: first.id, trialId: '' }
      })
    })
    return () => {
      cancelled = true
    }
  }, [settings.gameId])

  useEffect(() => {
    if (!character?.id) return
    let cancelled = false
    setMovesLoading(true)
    loadCharacterMoves(settings.gameId, character.id).then((file) => {
      if (cancelled) return
      setMovesLoading(false)
      if (!file) return
      setMovesById((prev) => ({ ...prev, [character.id]: file.moves }))
      setMoveSource(file.source)
    })
    return () => {
      cancelled = true
    }
  }, [settings.gameId, character?.id])

  useEffect(() => {
    const engine = engineRef.current
    engine.setGame(game)
    engine.socdMode = settings.socd
    engine.leniency = settings.leniency
  }, [game, settings.socd, settings.leniency])

  useEffect(() => {
    if (bindsGameRef.current !== settings.gameId) {
      saveKeyboard(bindsGameRef.current, keyboard)
      saveGamepad(bindsGameRef.current, gamepad)
      bindsGameRef.current = settings.gameId
      const preset = loadPreset(settings.gameId, 'hitbox-numpad')
      const nextKeys = loadKeyboard(settings.gameId, preset, settings.wasdUp)
      const nextPad = loadGamepad(settings.gameId)
      setKeyboard(nextKeys)
      setGamepad(nextPad)
      keyRef.current.binds = nextKeys
      padRef.current.binds = nextPad
      setSettings((s) => (s.preset === preset ? s : { ...s, preset }))
      setCapturing(null)
      keyRef.current.capture = null
      keyRef.current.cancelCapture = null
      padRef.current.capture = null
      return
    }
    keyRef.current.binds = keyboard
    padRef.current.binds = gamepad
    saveKeyboard(settings.gameId, keyboard)
    saveGamepad(settings.gameId, gamepad)
  }, [keyboard, gamepad, settings.gameId, settings.wasdUp])

  useEffect(() => {
    const engine = engineRef.current
    engine.side = proLab.side
    engine.practiceSpeed = proLab.practiceSpeed
    engine.hitConfirmEnabled = proLab.hitConfirm
    engine.armTrial(activeTrial)
    setMeterPlayhead(null)
  }, [activeTrial?.id, rush?.stageIndex, rush?.finished, proLab.side, proLab.practiceSpeed, proLab.hitConfirm])

  useEffect(() => {
    const engine = engineRef.current
    engine.onCoach = (event) => {
      const audioOn = settingsRef.current.audio && displayRef.current.audio
      playTone(event.kind === 'fail' ? 'fail' : 'ok', audioOn)
    }
    engine.onTrialEnd = (ok, justFrame) => {
      const s = settingsRef.current
      const trial = engine.activeTrial
      if (!trial) return
      const key = progressKey(
        s.gameId,
        s.mode === 'trials' || s.mode === 'moves' ? s.characterId : s.mode,
        trial.id,
      )
      const grade = engine.lastGrade
      const perfect = Boolean(ok && grade?.grade === 'perfect')
      setLastGrade(ok ? grade : null)
      if (proLabRef.current.hitConfirm) {
        setHitStats((prev) => recordHitConfirm(prev, ok))
      }
      if (s.mode === 'rehearsal' && proLabRef.current.alternateSides) {
        const side = proLabRef.current.side
        setSideStreaks((prev) => ({
          ...prev,
          [side]: ok ? prev[side] + 1 : 0,
        }))
        if (ok) {
          setProLab((prev) => ({ ...prev, side: nextAlternateSide(prev.side) }))
        }
      }
      const characterId =
        s.mode === 'trials' || s.mode === 'moves' ? s.characterId : trial.characterId ?? s.characterId
      const entryType: MasteryEntryType =
        s.mode === 'moves'
          ? 'move'
          : s.mode === 'rehearsal' || trial.trackKind === 'bnb'
            ? 'bnb'
            : s.mode === 'legendary' || trial.trackKind === 'legendary'
              ? 'legendary'
              : 'trial'
      const entryId =
        s.mode === 'moves' && trial.id.startsWith('move-') ? trial.id.slice(5) : trial.id
      setMastery((prev) =>
        recordMastery(prev, {
          gameId: s.gameId,
          characterId,
          entryId,
          entryType,
          ok,
          perfect,
          controllerType: normalizeController(profileRef.current.controller),
        }),
      )
      setProgress((prev) => {
        const cur = prev.trials[key] ?? emptyTrialProgress()
        const streak = ok ? cur.streak + 1 : 0
        const next: ProgressState = {
          trials: {
            ...prev.trials,
            [key]: {
              cleared: cur.cleared || ok,
              attempts: cur.attempts + 1,
              successes: cur.successes + (ok ? 1 : 0),
              perfectClears: (cur.perfectClears ?? 0) + (perfect ? 1 : 0),
              streak,
              bestStreak: Math.max(cur.bestStreak, streak),
              lastClearedAt: ok ? new Date().toISOString() : cur.lastClearedAt ?? null,
            },
          },
          ewgf: { ...prev.ewgf },
        }
        if (trial.steps.some((st) => st.justFrame || st.motion === 'ewgf')) {
          const ek = `${s.gameId}:${s.characterId}`
          const e = next.ewgf[ek] ?? { attempts: 0, electrics: 0 }
          next.ewgf[ek] = {
            attempts: e.attempts + 1,
            electrics: e.electrics + (ok && justFrame ? 1 : 0),
          }
        }
        return next
      })
      if (s.mode === 'rehearsal' && trial.characterId) {
        const rk = rehearsalKey(s.gameId, trial.characterId, trial.id)
        setRehearsal((prev) => recordRehearsal(prev, rk, ok))
      }
      const activeRush = rushRef.current
      if (s.mode === 'boss' && activeRush && !activeRush.finished) {
        const nextRush = applyStageResult(activeRush, ok)
        rushRef.current = nextRush
        setRush(nextRush)
        if (nextRush.finished && !nextRush.failed) {
          const profile = profileRef.current
          const timeMs = Date.now() - nextRush.startedAt
          const consistency = runConsistency(nextRush)
          const integrity = engine.lastIntegrity
          const perfectPct =
            nextRush.cleanClears > 0
              ? Math.round(
                  (Object.values(masteryRef.current).filter((r) => r.perfectClears > 0).length /
                    Math.max(1, nextRush.cleanClears)) *
                    100,
                )
              : 0
          const base = {
            boardId: nextRush.boardId,
            tag: profile.tag,
            controller: profile.controller,
            date: todayStamp(),
            timeMs,
            attempts: nextRush.attempts,
            cleanClears: nextRush.cleanClears,
            stages: nextRush.stages.length,
            consistency,
            rules: nextRush.rules,
            perfectPct: Math.min(100, perfectPct),
            socdMode: integrity.socdMode,
            integrityVerified: integrity.integrityVerified,
            integritySummary: integrity.integritySummary,
            minHoldFrames: integrity.minHoldFrames,
            impossibleSimultaneousOpposites: integrity.impossibleSimultaneousOpposites,
            humanTimingVarianceMs: integrity.humanTimingVarianceMs,
          }
          if (nextRush.kind === 'daily') bumpDailyStreak(todayStamp())
          if (!canSubmitBossRush(proLabRef.current.practiceSpeed)) {
            playTone(ok ? 'clear' : 'fail', s.audio && displayRef.current.audio)
            if (ok) setMeterPlayhead(0)
            window.setTimeout(() => {
              if (!nextRush.finished) engineRef.current.armTrial(engineRef.current.activeTrial)
            }, ok ? 700 : 1100)
            return
          }
          void leaderboardAdapter
            .submit({
              ...base,
              id: `${Date.now()}-time`,
              metric: 'time',
            })
            .then(() => leaderboardAdapter.list({ boardId: nextRush.boardId, metric: 'time' }))
            .then(setBoardRuns)
          void leaderboardAdapter.submit({
            ...base,
            id: `${Date.now()}-con`,
            metric: 'consistency',
          })
          setLbTick((n) => n + 1)
          if (nextRush.kind === 'daily' && nextRush.date) {
            localStorage.setItem(DAILY_STAMP_KEY, nextRush.date)
            setDailyStamp(nextRush.date)
          }
        }
        playTone(ok ? 'clear' : 'fail', s.audio && displayRef.current.audio)
        if (ok) setMeterPlayhead(0)
        window.setTimeout(() => {
          if (!nextRush.finished) engineRef.current.armTrial(engineRef.current.activeTrial)
        }, ok ? 700 : 1100)
        return
      }
      playTone(ok ? 'clear' : 'fail', s.audio && displayRef.current.audio)
      if (ok) setMeterPlayhead(0)
      window.setTimeout(() => {
        if (engineRef.current.activeTrial?.id === trial.id) {
          engineRef.current.armTrial(trial)
        }
      }, ok ? 900 : 1500)
    }
  }, [])

  useEffect(() => {
    const keys = keyRef.current
    keys.attach()
    const onHotkey = (e: KeyboardEvent) => {
      if (capturing) return
      if (e.code === 'F2' || e.code === 'Backslash') {
        e.preventDefault()
        setSettings((s) => ({ ...s, stealth: !s.stealth }))
      }
    }
    window.addEventListener('keydown', onHotkey)
    const stop = startFixedLoop((now) => {
      const pad = padRef.current.poll()
      setPadLive(padRef.current.live)
      const listening = Boolean(keys.capture || padRef.current.capture || capturing)
      const input = listening
        ? { left: false, right: false, up: false, down: false, buttons: [] }
        : mergeInputs(keys.sample(), pad)
      const next = engineRef.current.tick(input, now)
      setSnap({ ...next, history: [...next.history], held: [...next.held] })
      setMeterPlayhead((prev) => (prev === null ? prev : prev + 1))
      if (
        displayRef.current.audio &&
        settingsRef.current.audio &&
        next.frame % 60 === 0
      ) {
        playTone('ok', true)
      }
    })
    return () => {
      keys.detach()
      window.removeEventListener('keydown', onHotkey)
      stop()
    }
  }, [capturing])

  const stealth = settings.stealth
  const pKey = activeTrial
    ? progressKey(
        settings.gameId,
        settings.mode === 'trials' || settings.mode === 'moves'
          ? settings.characterId
          : activeTrial.characterId ?? settings.mode,
        activeTrial.id,
      )
    : ''
  const rehearsalStats =
    activeTrial?.characterId
      ? rehearsal[rehearsalKey(settings.gameId, activeTrial.characterId, activeTrial.id)] ??
        emptyRehearsal()
      : emptyRehearsal()
  const stats = progress.trials[pKey] ?? emptyTrialProgress()
  const ewgf = progress.ewgf[`${settings.gameId}:${settings.characterId}`]
  const ewgfPct =
    ewgf && ewgf.attempts > 0 ? Math.round((ewgf.electrics / ewgf.attempts) * 100) : null
  const rate =
    stats.attempts > 0 ? Math.round((stats.successes / stats.attempts) * 100) : 0
  const masteryRateLabel = formatMasteryRates(
    stats.successes,
    stats.attempts,
    stats.perfectClears ?? 0,
  )
  const step = activeTrial?.steps[snap?.trial.stepIndex ?? 0]
  const chargeNeed = activeTrial?.steps.find((s) => s.chargeFrames)
    ? {
        dir: (step?.chargeDir ??
          activeTrial.steps.find((s) => s.chargeDir)?.chargeDir ??
          'back') as 'back' | 'down',
        frames: step?.chargeFrames ?? activeTrial.steps.find((s) => s.chargeFrames)?.chargeFrames ?? 50,
      }
    : undefined

  const pickGame = (id: GameId) => {
    const first = ROSTER[id][0]
    setRush(null)
    setSettings((s) => ({
      ...s,
      gameId: id,
      characterId: first?.id ?? '',
      trialId: first?.trials[0]?.id ?? '',
      mode: s.mode === 'boss' || s.mode === 'rehearsal' || s.mode === 'legendary' ? s.mode : 'trials',
    }))
  }

  const beginRush = (payload: ChallengePayload) => {
    const run = startRun(
      payload.kind,
      payload.stages,
      payload.rules,
      payload.maxAttempts,
      payload.gameId,
      payload.date,
    )
    const first = payload.stages[0]
    setRush(run)
    setRushNow(Date.now())
    setSettings((s) => ({
      ...s,
      mode: 'boss',
      gameId: first.gameId,
      characterId: first.characterId,
      trialId: first.trialId,
    }))
  }

  useEffect(() => {
    const payload = readChallengeFromLocation()
    if (payload) beginRush(payload)
    const shared = readComboFromLocation()
    if (shared) {
      const trial = trialFromNotation(getGame(shared.gameId), shared.name, shared.notation, {
        id: `shared-${Date.now()}`,
        gameId: shared.gameId,
        characterId: shared.characterId,
      })
      setSharedTrial(trial)
      setSettings((s) => ({
        ...s,
        gameId: shared.gameId,
        characterId: shared.characterId,
        mode: 'custom',
        trialId: trial.id,
      }))
    }
    const handle = readProfileFromLocation()
    if (handle) {
      setProfileHandle(handle)
      setSettings((s) => ({ ...s, mode: 'profile' }))
    }
    // Challenge, combo, and profile links should start once on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!rush || rush.finished) return
    const stage = rush.stages[rush.stageIndex]
    if (!stage) return
    setSettings((s) =>
      s.gameId === stage.gameId && s.characterId === stage.characterId && s.trialId === stage.trialId
        ? s
        : {
            ...s,
            mode: 'boss',
            gameId: stage.gameId,
            characterId: stage.characterId,
            trialId: stage.trialId,
          },
    )
  }, [rush])

  useEffect(() => {
    if (settings.mode === 'rehearsal' && bnbTrials[0] && !bnbTrials.some((t) => t.id === settings.trialId)) {
      setSettings((s) => ({
        ...s,
        trialId: bnbTrials[0].id,
        characterId: bnbTrials[0].characterId ?? s.characterId,
      }))
    }
    if (
      settings.mode === 'legendary' &&
      filteredLegendary[0] &&
      !filteredLegendary.some((t) => t.id === settings.trialId)
    ) {
      setSettings((s) => ({
        ...s,
        trialId: filteredLegendary[0].id,
        characterId: filteredLegendary[0].characterId ?? s.characterId,
      }))
    }
  }, [settings.mode, settings.trialId, bnbTrials, filteredLegendary])

  const pickCharacter = (id: string) => {
    const next = roster.find((c) => c.id === id)
    const generated = generateTrials(game, id, next?.name ?? id, movesById[id] ?? [])
    const firstTrial = next?.trials[0] ?? generated[0]
    setActiveMove(null)
    setSettings((s) => ({
      ...s,
      characterId: id,
      trialId: firstTrial?.id ?? '',
      mode: 'trials',
    }))
  }

  const drillMove = (move: MoveData) => {
    setActiveMove(move)
    setLastGrade(null)
    setSettings((s) => ({
      ...s,
      mode: 'moves',
      trialId: `move-${move.id}`,
    }))
  }

  const drillDexEntry = (entry: MoveDexEntry) => {
    setLastGrade(null)
    if (entry.entryType === 'move' && entry.move) {
      setActiveMove(entry.move)
      setSettings((s) => ({
        ...s,
        gameId: entry.gameId,
        characterId: entry.characterId,
        mode: 'moves',
        trialId: `move-${entry.move!.id}`,
      }))
      return
    }
    setActiveMove(null)
    setSettings((s) => ({
      ...s,
      gameId: entry.gameId,
      characterId: entry.characterId,
      mode: entry.entryType === 'legendary' ? 'legendary' : 'rehearsal',
      trialId: entry.entryId,
    }))
  }

  const stopListen = () => {
    setCapturing(null)
    keyRef.current.capture = null
    keyRef.current.cancelCapture = null
    padRef.current.capture = null
  }

  const startListen = (slot: string) => {
    setCapturing(slot)
    const armPad = () => {
      padRef.current.capture = (source: PadSource) => {
        if (slot === 'dir:upAlt' || (slot.startsWith('btn:') && source.kind !== 'button')) {
          armPad()
          return
        }
        setGamepad((prev) => applyPadBind(prev, slot, source))
        stopListen()
      }
    }
    keyRef.current.capture = (code) => {
      setKeyboard((prev) => applyKeyBind(prev, slot, code))
      stopListen()
    }
    keyRef.current.cancelCapture = () => stopListen()
    armPad()
  }

  const applyPreset = (preset: PresetId) => {
    const next = defaultKeyboard(settings.gameId, preset, settings.wasdUp)
    setKeyboard(next)
    savePreset(settings.gameId, preset)
    setSettings((s) => ({ ...s, preset }))
    stopListen()
  }

  const hudMove =
    activeMove ??
    characterMoves.find((m) =>
      `${activeTrial?.steps[0]?.notation ?? ''} ${activeTrial?.steps[0]?.name ?? ''}`
        .toLowerCase()
        .includes(m.notation.toLowerCase()),
    ) ??
    null

  return (
    <div className={`app ${stealth ? 'is-stealth' : ''}`} data-testid="app-root">
      <header className="top">
        <div className="brand">
          <strong data-testid="app-title">
            {stealth ? 'Keystroke Latency & Input Diagnostics' : 'FGC Combo Lab'}
          </strong>
          <span>
            {stealth
              ? '60 Hz sample · local only'
              : `Practice Mode · 60 FPS · facing ${proLab.side === 'p2' ? 'left' : 'right'}`}
          </span>
        </div>
        <nav className="games" data-testid="game-tabs">
          {GAMES.map((g, i) => (
            <button
              key={g.id}
              type="button"
              data-testid={`game-${g.id}`}
              className={settings.gameId === g.id ? 'on' : ''}
              onClick={() => pickGame(g.id)}
            >
              {stealth ? `Set ${String.fromCharCode(65 + i)}` : g.shortName}
            </button>
          ))}
        </nav>
        <div className="tools">
          <button
            type="button"
            data-testid="mode-trials"
            className={settings.mode === 'trials' ? 'on' : ''}
            onClick={() =>
              setSettings((s) => ({
                ...s,
                mode: 'trials',
                trialId: character.trials[0]?.id ?? '',
              }))
            }
          >
            {stealth ? 'Sequence' : 'Trials'}
          </button>
          <button
            type="button"
            data-testid="mode-lab"
            className={settings.mode === 'lab' ? 'on' : ''}
            onClick={() =>
              setSettings((s) => ({ ...s, mode: 'lab', trialId: lab[0].id }))
            }
          >
            {stealth ? 'Primitives' : 'Motion Lab'}
          </button>
          <button
            type="button"
            data-testid="mode-custom"
            className={settings.mode === 'custom' ? 'on' : ''}
            onClick={() =>
              setSettings((s) => ({
                ...s,
                mode: 'custom',
                trialId: custom[0]?.id ?? '',
              }))
            }
          >
            {stealth ? 'User list' : 'Custom'}
          </button>
          <button
            type="button"
            data-testid="mode-moves"
            className={settings.mode === 'moves' ? 'on' : ''}
            onClick={() =>
              setSettings((s) => ({
                ...s,
                mode: 'moves',
                trialId: moveTrial?.id ?? character.trials[0]?.id ?? '',
              }))
            }
          >
            {stealth ? 'Actions' : 'Moves'}
          </button>
          <button
            type="button"
            data-testid="mode-rehearsal"
            className={settings.mode === 'rehearsal' ? 'on' : ''}
            onClick={() => {
              setRush(null)
              setSettings((s) => ({
                ...s,
                mode: 'rehearsal',
                characterId: bnbTrials[0]?.characterId ?? s.characterId,
                trialId: bnbTrials[0]?.id ?? '',
              }))
            }}
          >
            {stealth ? 'Drill set' : 'Rehearsal'}
          </button>
          <button
            type="button"
            data-testid="mode-legendary"
            className={settings.mode === 'legendary' ? 'on' : ''}
            onClick={() => {
              setRush(null)
              setSettings((s) => ({
                ...s,
                mode: 'legendary',
                characterId: legendaryTrials[0]?.characterId ?? s.characterId,
                trialId: legendaryTrials[0]?.id ?? '',
              }))
            }}
          >
            {stealth ? 'Advanced' : 'Legendary'}
          </button>
          <button
            type="button"
            data-testid="mode-boss"
            className={settings.mode === 'boss' ? 'on' : ''}
            onClick={() =>
              setSettings((s) => ({
                ...s,
                mode: 'boss',
              }))
            }
          >
            {stealth ? 'Sequence run' : 'Boss Rush'}
          </button>
          <button
            type="button"
            data-testid="mode-movedex"
            className={settings.mode === 'movedex' ? 'on' : ''}
            onClick={() => {
              setRush(null)
              setSettings((s) => ({ ...s, mode: 'movedex' }))
            }}
          >
            {stealth ? 'Catalog' : 'Move-Dex'}
          </button>
          <button
            type="button"
            data-testid="mode-stats"
            className={settings.mode === 'stats' ? 'on' : ''}
            onClick={() => {
              setRush(null)
              setSettings((s) => ({ ...s, mode: 'stats' }))
              void leaderboardAdapter.list({ boardId: 'daily', metric: 'time' }).then(setBoardRuns)
            }}
          >
            {stealth ? 'Metrics' : 'Stats'}
          </button>
          <button
            type="button"
            data-testid="mode-profile"
            className={settings.mode === 'profile' ? 'on' : ''}
            onClick={() => {
              setRush(null)
              setProfileHandle(profile.tag)
              setSettings((s) => ({ ...s, mode: 'profile' }))
            }}
          >
            {stealth ? 'Card' : 'Profile'}
          </button>
          <button
            type="button"
            data-testid="kudos-inbox-open"
            className={inboxOpen ? 'on' : ''}
            onClick={() => setInboxOpen(true)}
          >
            {stealth ? 'Notes' : 'Inbox'}
          </button>
          <button
            type="button"
            data-testid="account-open"
            className={accountOpen ? 'on' : ''}
            onClick={() => setAccountOpen(true)}
          >
            {stealth ? 'Profile' : 'Account'}
          </button>
          <DisplaySettingsPanel
            open={displayOpen}
            settings={display}
            stealth={stealth}
            onToggleOpen={() => setDisplayOpen((open) => !open)}
            onChange={setDisplay}
          />
          {!stealth && (
            <button
              type="button"
              data-testid="step25-open"
              className={labBasicsOpen ? 'on' : ''}
              onClick={() => setLabBasicsOpen((open) => !open)}
            >
              Lab Basics
            </button>
          )}
          <button
            type="button"
            data-testid="stealth-toggle"
            className={stealth ? 'on' : ''}
            onClick={() => setSettings((s) => ({ ...s, stealth: !s.stealth }))}
          >
            {stealth ? 'Studio view' : 'Stealth'}
          </button>
          {display.inputConfig && (
            <button
              type="button"
              data-testid="settings-open"
              className={configOpen ? 'on' : ''}
              onClick={() => setConfigOpen((open) => !open)}
            >
              {stealth ? 'Map' : 'Controls'}
            </button>
          )}
        </div>
      </header>

      {(settings.mode === 'movedex' || settings.mode === 'stats' || settings.mode === 'profile') && (
        <div className="layout dex-layout">
          <Suspense fallback={<p className="hint">Loading…</p>}>
            {settings.mode === 'movedex' && (
              <MoveDexPanel stealth={stealth} mastery={mastery} onDrill={drillDexEntry} />
            )}
            {settings.mode === 'stats' && (
              <StatsPanel
                stealth={stealth}
                mastery={mastery}
                runs={boardRuns}
                profile={profile}
                onImport={(next) => setMastery(next)}
                onOpenProfile={() => {
                  setProfileHandle(profile.tag)
                  setSettings((s) => ({ ...s, mode: 'profile' }))
                }}
              />
            )}
            {settings.mode === 'profile' && (
              <ProfilePanel
                stealth={stealth}
                handle={profileHandle || profile.tag}
                ownHandle={profile.tag}
                profile={profile}
                community={community}
                mastery={mastery}
                runs={boardRuns}
                onCommunity={setCommunity}
                onDrillCombo={(combo: CustomComboRecord) => {
                  const trial = trialFromNotation(getGame(combo.gameId), combo.name, combo.notation, {
                    id: combo.id,
                    gameId: combo.gameId,
                    characterId: combo.characterId,
                  })
                  setSharedTrial(trial)
                  setCustom((prev) => (prev.some((t) => t.id === trial.id) ? prev : [...prev, trial]))
                  setSettings((s) => ({
                    ...s,
                    gameId: combo.gameId,
                    characterId: combo.characterId,
                    mode: 'custom',
                    trialId: trial.id,
                  }))
                }}
                onSendKudos={(badge: KudosBadgeId, note: string, targetKind, targetId) => {
                  const recipientHandle = profileHandle || profile.tag
                  const recipientId =
                    recipientHandle.toLowerCase() === profile.tag.toLowerCase()
                      ? community.localUserId
                      : recipientHandle.toLowerCase() === DEMO_PEER_HANDLE.toLowerCase()
                        ? DEMO_PEER_ID
                        : recipientHandle
                  setCommunity((prev) =>
                    sendLocalKudos(prev, {
                      senderId: prev.localUserId,
                      senderHandle: profile.tag,
                      recipientId,
                      recipientHandle,
                      targetKind,
                      targetId,
                      badgeType: badge,
                      privateNote: note,
                    }),
                  )
                }}
              />
            )}
          </Suspense>
        </div>
      )}

      {settings.mode !== 'movedex' && settings.mode !== 'stats' && settings.mode !== 'profile' && (
      <div className={`layout ${display.moveList ? 'with-moves' : ''}`}>
        <aside className="side">
          {(settings.mode === 'trials' || settings.mode === 'moves') && (
            <>
              <h2>{stealth ? 'Profiles' : 'Characters'}</h2>
              <CharacterPicker
                roster={roster}
                activeId={character.id}
                stealth={stealth}
                onPick={pickCharacter}
              />
            </>
          )}
          {settings.mode === 'legendary' && (
            <div className="seg legendary-filters" data-testid="legendary-filters">
              {(['all', 'Master', 'Legendary', 'Godlike'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  data-testid={`filter-${tier}`}
                  className={legendaryFilter === tier ? 'on' : ''}
                  onClick={() => setLegendaryFilter(tier)}
                >
                  {tier === 'all' ? (stealth ? 'All' : 'All tiers') : stealth ? 'Tier' : tier}
                </button>
              ))}
            </div>
          )}
          <h2>
            {stealth
              ? 'Scripts'
              : settings.mode === 'lab'
                ? 'Motion Lab'
                : settings.mode === 'moves'
                  ? 'Move drill'
                  : settings.mode === 'rehearsal'
                    ? 'Top 10 Rehearsal'
                    : settings.mode === 'legendary'
                      ? 'Legendary Trials'
                      : settings.mode === 'boss'
                        ? 'Boss Rush'
                        : 'Trials'}
          </h2>
          {settings.mode === 'rehearsal' && (
            <p className="hint" data-testid="rehearsal-track-label">
              {stealth
                ? 'Top 10 drill tracks'
                : 'Top 10 Characters — Rehearsed Performance (BnB) Track'}
            </p>
          )}
          <div className="list" data-testid="trial-list">
            {trials.map((t) => {
              const key = progressKey(
                settings.gameId,
                settings.mode === 'trials' || settings.mode === 'moves'
                  ? settings.characterId
                  : t.characterId ?? settings.mode,
                t.id,
              )
              const row = progress.trials[key]
              const cleared = row?.cleared
              const perfect = (row?.perfectClears ?? 0) > 0
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`trial-${t.id}`}
                  className={activeTrial?.id === t.id ? 'on' : ''}
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      trialId: t.id,
                      characterId: t.characterId ?? s.characterId,
                    }))
                  }
                >
                  <span>
                    {perfect ? '★★ ' : cleared ? '★ ' : ''}
                    {t.characterName && !stealth ? `${t.characterName}: ` : ''}
                    {t.name}
                  </span>
                  <em>
                    {row
                      ? formatMasteryRates(row.successes, row.attempts, row.perfectClears ?? 0)
                      : t.difficulty}
                  </em>
                </button>
              )
            })}
          </div>
          {settings.mode === 'custom' && (
            <Suspense fallback={<p className="hint">Loading…</p>}>
              <CustomBuilder
                game={game}
                gameId={settings.gameId}
                characterId={settings.characterId}
                trials={custom}
                stealth={stealth}
                activeId={activeTrial?.id ?? ''}
                onPick={(id) => setSettings((s) => ({ ...s, trialId: id }))}
                onSave={(trial, meta) => {
                  setCustom((prev) => [...prev, trial])
                  setCommunity((prev) =>
                    upsertCombo(prev, {
                      id: trial.id,
                      ownerId: prev.localUserId,
                      ownerHandle: profile.tag,
                      gameId: settings.gameId,
                      characterId: settings.characterId,
                      name: trial.name,
                      notation: meta.notation,
                      isPublic: meta.isPublic,
                      createdAt: new Date().toISOString(),
                    }),
                  )
                  setSettings((s) => ({ ...s, trialId: trial.id, mode: 'custom' }))
                }}
                onDelete={(id) => setCustom((prev) => prev.filter((t) => t.id !== id))}
              />
            </Suspense>
          )}
        </aside>

        <main className="stage">
          {settings.mode === 'boss' && (!rush || rush.finished) && (
            <>
              {rush?.finished && (
                <div className="rush-result" data-testid="rush-result">
                  <h1>{rush.failed ? (stealth ? 'Run ended' : 'Sequence run failed') : stealth ? 'Run clear' : 'Sequence run clear'}</h1>
                  <p>
                    {rush.stages.length} stages · {rush.attempts} attempts · {runConsistency(rush)}% consistency
                  </p>
                  <LeaderboardPanel
                    boardId={rush.boardId}
                    stealth={stealth}
                    refreshKey={lbTick}
                    onOpenProfile={(handle) => {
                      setProfileHandle(handle)
                      setSettings((s) => ({ ...s, mode: 'profile' }))
                    }}
                  />
                  <button type="button" data-testid="rush-again" onClick={() => setRush(null)}>
                    {stealth ? 'Back' : 'Back to sequence lobby'}
                  </button>
                </div>
              )}
              {!rush && (
                <Suspense fallback={<p className="hint">Loading…</p>}>
                  <BossRushPanel
                    stealth={stealth}
                    gameId={settings.gameId}
                    dailyDone={dailyStamp === todayStamp()}
                    refreshKey={lbTick}
                    onStart={beginRush}
                    onOpenProfile={(handle) => {
                      setProfileHandle(handle)
                      setSettings((s) => ({ ...s, mode: 'profile' }))
                    }}
                  />
                </Suspense>
              )}
            </>
          )}
          {(settings.mode !== 'boss' || (rush && !rush.finished)) && (
          <>
          {rush && !rush.finished && <GauntletHud run={rush} now={rushNow} stealth={stealth} />}
          <div className="trial-head">
            <div>
              <p className="kicker">
                {stealth
                  ? 'Active script'
                  : `${game.name} · ${
                      settings.mode === 'rehearsal' || settings.mode === 'legendary' || settings.mode === 'boss'
                        ? activeTrial?.characterName ?? character.name
                        : settings.mode === 'trials' || settings.mode === 'moves'
                          ? character.name
                          : settings.mode
                    }`}
              </p>
              <h1 data-testid="trial-name">{activeTrial?.name ?? 'No trial selected'}</h1>
              <p className="summary">{activeTrial?.summary}</p>
            </div>
            <div className="statbox" data-testid="stats">
              <div>
                <span>Streak</span>
                <b data-testid="streak">
                  {stats.streak}x / {activeTrial?.streakGoal ?? settings.streakGoal}x
                </b>
              </div>
              <div>
                <span>Success</span>
                <b data-testid="success-rate">{rate}%</b>
              </div>
              <div>
                <span>{stealth ? 'Marks' : 'Mastery'}</span>
                <b data-testid="mastery-rates">{masteryRateLabel}</b>
              </div>
              {ewgfPct !== null && (
                <div>
                  <span>{stealth ? 'Timing' : 'Just-frame'}</span>
                  <b data-testid="ewgf-rate">{ewgfPct}%</b>
                </div>
              )}
              <div>
                <span>Loop</span>
                <b data-testid="fps">{snap?.fps ?? 60} Hz</b>
              </div>
            </div>
          </div>

          <ProLabBar
            stealth={stealth}
            settings={proLab}
            rehearsal={settings.mode === 'rehearsal'}
            hitFlash={snap?.hitFlash ?? null}
            hitStats={hitStats}
            sideStreaks={sideStreaks}
            timingDeltaLabel={snap?.timingDeltaLabel ?? null}
            onChange={setProLab}
            onPlayRhythm={() => {
              rhythmStopRef.current?.()
              if (stealth || !activeTrial) return
              const plan = buildRhythmPlan(activeTrial, settings.leniency, proLab.practiceSpeed)
              rhythmStopRef.current = playRhythmTrack(
                true,
                plan.countInBeats,
                plan.beatMs,
                plan.stepOffsetsMs,
              )
            }}
          />
          {settings.mode === 'rehearsal' && (
            <RehearsalTracker stats={rehearsalStats} stealth={stealth} />
          )}
          <GradeBadge grade={lastGrade} stealth={stealth} hitspark={display.hitspark} />
          {activeTrial?.trackKind === 'legendary' && (
            <LegendaryMeta trial={activeTrial} stealth={stealth} />
          )}
          {display.attackStrip && (
            <AttackStrip
              move={hudMove}
              stealth={stealth}
              gameId={settings.gameId}
              gameName={game.name}
              characterName={
                settings.mode === 'rehearsal' || settings.mode === 'legendary' || settings.mode === 'boss'
                  ? activeTrial?.characterName ?? character.name
                  : character.name
              }
            />
          )}
          {display.frameMeter && (
            <FrameMeter move={hudMove} playhead={meterPlayhead} stealth={stealth} />
          )}

          <ol className="steps" data-testid="step-list">
            {activeTrial?.steps.map((st, i) => {
              const idx = snap?.trial.stepIndex ?? 0
              const state =
                snap?.trial.status === 'success' || i < idx
                  ? 'done'
                  : i === idx
                    ? 'now'
                    : 'wait'
              return (
                <li key={st.id} className={state} data-testid={`step-${i}`}>
                  <b>{st.name}</b>
                  <span>{st.notation}</span>
                  {state === 'now' && snap?.timingDeltaLabel && (
                    <em data-testid="step-timing-delta">{snap.timingDeltaLabel}</em>
                  )}
                </li>
              )
            })}
          </ol>

          {display.coaching && (
            <div
              className={`coach ${snap?.trial.coach?.kind ?? 'info'}`}
              data-testid="coaching"
            >
              {snap?.trial.coach?.text ??
                (stealth
                  ? 'Perform the listed sequence. Timing is measured in frames.'
                  : 'Trial is armed. Hit the first step — cancel windows are live.')}
            </div>
          )}
          <div className="status-line">
            <span data-testid="trial-status">{snap?.trial.status ?? 'idle'}</span>
            <span data-testid="current-step">
              Step {(snap?.trial.stepIndex ?? 0) + (snap?.trial.status === 'success' ? 0 : 1)} /{' '}
              {activeTrial?.steps.length ?? 0}
            </span>
            <button
              type="button"
              data-testid="retry-trial"
              onClick={() => engineRef.current?.armTrial(activeTrial)}
            >
              Retry
            </button>
            {E2E && (
              <>
                <button
                  type="button"
                  data-testid="e2e-clear"
                  onClick={() => engineRef.current?.forceClear()}
                >
                  E2E clear
                </button>
                <button
                  type="button"
                  data-testid="e2e-clear-sloppy"
                  onClick={() => engineRef.current?.forceClear({ extraInputs: 2, loose: true })}
                >
                  E2E sloppy clear
                </button>
                <button
                  type="button"
                  data-testid="e2e-fail"
                  onClick={() => engineRef.current?.forceFail()}
                >
                  E2E fail
                </button>
              </>
            )}
          </div>

          {snap && display.controller && (
            <ControllerViz
              dir={snap.dir}
              held={snap.held}
              game={game}
              charge={snap.charge}
              chargeNeed={chargeNeed}
              cancelElapsed={snap.cancelElapsed}
              cancelMax={snap.cancelMax}
              stealth={stealth}
              socdX={snap.socdX}
              socdY={snap.socdY}
              airborne={snap.airborne}
              showCancel={display.cancelBar}
            />
          )}
          {snap && !display.controller && display.cancelBar && (
            <div className="bar window" data-testid="cancel-bar">
              <i
                style={{
                  width: `${
                    snap.cancelElapsed === null
                      ? 0
                      : Math.min(100, (snap.cancelElapsed / Math.max(1, snap.cancelMax)) * 100)
                  }%`,
                }}
              />
            </div>
          )}
          </>
          )}
        </main>

        {snap && display.inputHistory && (
          <InputHistory entries={snap.history} game={game} stealth={stealth} />
        )}
        {display.moveList && (
          <MoveList
            moves={characterMoves}
            activeId={activeMove?.id ?? null}
            loading={movesLoading}
            stealth={stealth}
            source={moveSource}
            gameId={settings.gameId}
            characterId={character.id}
            mastery={mastery}
            onPick={drillMove}
          />
        )}
      </div>
      )}

      <Suspense fallback={null}>
        <Step25Guide open={labBasicsOpen} stealth={stealth} onClose={() => setLabBasicsOpen(false)} />
      </Suspense>

      <AccountModal
        open={accountOpen}
        stealth={stealth}
        auth={auth}
        profile={profile}
        onClose={() => setAccountOpen(false)}
        onProfile={setProfile}
        onOpenPublicProfile={() => {
          setAccountOpen(false)
          setProfileHandle(profile.tag)
          setSettings((s) => ({ ...s, mode: 'profile' }))
        }}
      />

      <Suspense fallback={null}>
        <KudosInbox
          stealth={stealth}
          open={inboxOpen}
          rows={visibleInbox(community, community.localUserId)}
          onClose={() => setInboxOpen(false)}
          onHide={(id) => setCommunity((prev) => hideKudosNote(prev, prev.localUserId, id))}
          onMute={(senderId) => setCommunity((prev) => muteSender(prev, prev.localUserId, senderId))}
        />
      </Suspense>

      {display.inputConfig && settings.mode !== 'movedex' && settings.mode !== 'stats' && settings.mode !== 'profile' && (
        <InputConfigPanel
          open={configOpen}
          game={game}
          preset={settings.preset}
          wasdUp={settings.wasdUp}
          socd={settings.socd}
          leniency={settings.leniency}
          audio={settings.audio}
          streakGoal={settings.streakGoal}
          keyboard={keyboard}
          gamepad={gamepad}
          live={padLive}
          capturing={capturing}
          stealth={stealth}
          onToggle={() => setConfigOpen((open) => !open)}
          onPreset={applyPreset}
          onFightstick={() => {
            setGamepad(defaultGamepad(settings.gameId))
            stopListen()
          }}
          onWasdUp={(wasdUp) => {
            setSettings((s) => ({ ...s, wasdUp }))
            setKeyboard((prev) => ({
              ...prev,
              upAlt: wasdUp ? (settings.preset === 'wasd' ? 'Space' : 'KeyW') : '',
            }))
          }}
          onSocd={(socd) => setSettings((s) => ({ ...s, socd }))}
          onLeniency={(leniency) => setSettings((s) => ({ ...s, leniency }))}
          onAudio={(audio) => setSettings((s) => ({ ...s, audio }))}
          onStreak={(streakGoal) => setSettings((s) => ({ ...s, streakGoal }))}
          onListen={startListen}
          onClearKey={(slot) => setKeyboard((prev) => applyKeyBind(prev, slot, ''))}
          onClearPad={(slot) => setGamepad((prev) => clearPadBind(prev, slot))}
          onReset={() => {
            setKeyboard(defaultKeyboard(settings.gameId, 'hitbox-numpad', settings.wasdUp))
            setGamepad(defaultGamepad(settings.gameId))
            savePreset(settings.gameId, 'hitbox-numpad')
            setSettings((s) => ({ ...s, preset: 'hitbox-numpad' }))
            stopListen()
          }}
        />
      )}
    </div>
  )
}

function applyKeyBind(
  prev: ReturnType<typeof loadKeyboard>,
  slot: string,
  code: string,
) {
  if (slot.startsWith('btn:')) {
    const id = slot.slice(4)
    return { ...prev, buttons: { ...prev.buttons, [id]: code } }
  }
  const dir = slot.slice(4) as DirSlot | 'upAlt'
  return { ...prev, [dir]: code }
}

function applyPadBind(
  prev: ReturnType<typeof loadGamepad>,
  slot: string,
  source: PadSource,
) {
  if (slot.startsWith('btn:') && source.kind === 'button') {
    const id = slot.slice(4)
    return { ...prev, buttons: { ...prev.buttons, [id]: source.index } }
  }
  if (slot.startsWith('dir:')) {
    const dir = slot.slice(4)
    if (dir === 'upAlt') return prev
    return { ...prev, dirs: { ...prev.dirs, [dir]: [source] } }
  }
  return prev
}

function clearPadBind(prev: ReturnType<typeof loadGamepad>, slot: string) {
  if (slot.startsWith('btn:')) {
    const id = slot.slice(4)
    return { ...prev, buttons: { ...prev.buttons, [id]: -1 } }
  }
  if (slot.startsWith('dir:')) {
    const dir = slot.slice(4)
    if (dir === 'upAlt') return prev
    return { ...prev, dirs: { ...prev.dirs, [dir]: [] } }
  }
  return prev
}
