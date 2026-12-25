import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { playDrop, playJustFrame, playConnected, playRhythmTrack, playStepHit, playGuardBlock, playWhiff, playSuperFlash, playTrialClear } from './audio/sfx'
import {
  audioModeLabel,
  cycleAudioMode,
  getSfxEngineState,
  playHitSfx,
  playSfx,
  setAudioMode,
  setStealthAudioLock,
  toggleQuickMute,
  type AudioMode,
} from './audio/sfxEngine'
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
import { ROSTER, getGame } from './data/games'
import { mergeRoster } from './data/generateTrials'
import { gameSupportBadge, gameSupportTier } from './data/gameTier'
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
import { nextAlternateSide } from './engine/sides'
import { publishLiveHud, resetLiveHudInputFlag } from './engine/liveHud'
import { modeAfterCharacterSwitch, modeAfterGameSwitch } from './engine/modePreserve'
import { shouldShowE2eControls } from './engine/e2eFlag'
import { startFixedLoop, TrainerEngine } from './engine/trainer'
import { gameAccent } from './data/gameAccent'
import { difficultyTierLabel, formatCharacterDisplayName } from './data/characterName'
import { type CharacterDef, type GameId, type LegendaryTier, type TrialDef } from './engine/types'
import type { MoveDexEntry } from './data/movedex'
import { GamepadState, mergeInputs } from './input/gamepad'
import {
  isTypingTarget,
  loadTrainerHotkeys,
  resolveTrainerHotkey,
  shouldSuppressTab,
} from './input/hotkeys'
import { getVisualProfile } from './stage/moveVisualMapper'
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
  formatTime,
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
import { CharacterPicker } from './ui/CharacterPicker'
import { CoachMascot } from './ui/CoachMascot'
import { ControlsPopover } from './ui/ControlsPopover'
import { loadVisualizer, saveVisualizer, type VisualizerSettings } from './storage/visualizer'
import { CommandPalette } from './ui/CommandPalette'
import { DisplaySettingsPanel } from './ui/DisplaySettings'
import {
  PRIMARY_TABS,
  TRAIN_SUBMODES,
  isTrainMode,
  primaryTabForMode,
} from './ui/navModel'
import {
  coachMascotSrc,
  loadMascotEnabled,
  mascotVisible,
  saveMascotEnabled,
} from './storage/mascot'
import { FrameDataBar } from './ui/FrameDataBar'
import { MoveVisualDebugPill, TrainingStageCanvas } from './ui/TrainingStageCanvas'
import { SuperCutInOverlay } from './ui/SuperCutInOverlay'
import { GamePicker } from './ui/GamePicker'
import { GauntletHud } from './ui/GauntletHud'
import { GradeBadge } from './ui/GradeBadge'
import { InputConfigPanel } from './ui/InputConfigPanel'
import { LeaderboardPanel } from './ui/LeaderboardPanel'
import { LegendaryMeta } from './ui/LegendaryMeta'
import {
  LiveChargeCancel,
  LiveCoach,
  LiveComboRail,
  LiveController,
  LiveHealthBars,
  LiveHistory,
  LiveProLab,
  LiveStatus,
} from './ui/LiveBits'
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
  typeof window !== 'undefined' &&
  shouldShowE2eControls(window.location.search, import.meta.env.DEV)


export default function App() {
  const [settings, setSettings] = useState<Settings>(() => {
    const loaded = loadSettings()
    return { ...loaded, preset: loadPreset(loaded.gameId, loaded.preset) }
  })
  const [display, setDisplay] = useState<DisplaySettings>(() => loadDisplay())
  const [visualizer, setVisualizer] = useState<VisualizerSettings>(() => loadVisualizer())
  const [toolsOpen, setToolsOpen] = useState(false)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [audioMode, setAudioModeState] = useState<AudioMode>(() => getSfxEngineState().mode)
  const [displayOpen, setDisplayOpen] = useState(false)
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())
  const [custom, setCustom] = useState<TrialDef[]>(() => loadCustom())
  const [keyboard, setKeyboard] = useState(() =>
    loadKeyboard(settings.gameId, settings.preset, settings.wasdUp),
  )
  const [gamepad, setGamepad] = useState(() => loadGamepad(settings.gameId))
  const [configOpen, setConfigOpen] = useState(false)
  const [capturing, setCapturing] = useState<string | null>(null)
  const [remoteRoster, setRemoteRoster] = useState<{ id: string; name: string }[]>([])
  const [movesById, setMovesById] = useState<Record<string, MoveData[]>>({})
  const [moveSource, setMoveSource] = useState<string | null>(null)
  const [movesLoading, setMovesLoading] = useState(false)
  const [activeMove, setActiveMove] = useState<MoveData | null>(null)
  const meterPlayheadRef = useRef<number | null>(null)
  const [trackMoves, setTrackMoves] = useState<Record<string, MoveData[]>>({})
  const [rehearsal, setRehearsal] = useState<RehearsalState>(() => loadRehearsal())
  const [legendaryFilter, setLegendaryFilter] = useState<LegendaryTier | 'all'>('all')
  const [rush, setRush] = useState<RushRunState | null>(null)
  const [rushNow, setRushNow] = useState(() => Date.now())
  const [lbTick, setLbTick] = useState(0)
  const [dailyStamp, setDailyStamp] = useState(() => localStorage.getItem(DAILY_STAMP_KEY) ?? '')
  const [mastery, setMastery] = useState<MasteryState>(() => loadMastery())
  const [lastGrade, setLastGrade] = useState<GradeResult | null>(null)
  const [superFreeze, setSuperFreeze] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile())
  const [auth, setAuth] = useState<AuthSnapshot>({ configured: false, session: null, user: null })
  const [boardRuns, setBoardRuns] = useState<import('./storage/leaderboard').LeaderboardEntry[]>([])
  const [labBasicsOpen, setLabBasicsOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [mascotEnabled, setMascotEnabled] = useState(() => loadMascotEnabled())
  const [charDrawerOpen, setCharDrawerOpen] = useState(false)
  const lastTrainMode = useRef<(typeof TRAIN_SUBMODES)[number]['id']>('trials')
  const [trainerHotkeys] = useState(loadTrainerHotkeys)
  const endedAtRef = useRef(0)
  const rearmTimerRef = useRef<number | null>(null)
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
    (tuned[0] ? { ...tuned[0], name: formatCharacterDisplayName(tuned[0].name) } : { id: '', name: '', trials: [] })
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
  // TrainerEngine normalizes physical P2 inputs. Keep recognition and wiki lookups facing right.
  const activeTrial =
    settings.mode === 'boss'
      ? rushTrial
      : trials.find((t) => t.id === settings.trialId) ?? trials[0] ?? null
  const needsDrill = settings.mode === 'trials' && !activeTrial
  const trialIndex = activeTrial ? trials.indexOf(activeTrial) : -1
  const pickTrial = (t: TrialDef) => setSettings(s => ({
    ...s, trialId: t.id, characterId: t.characterId ?? s.characterId,
  }))

  const engineRef = useRef(new TrainerEngine(game))
  const keyRef = useRef(new KeyboardState(keyboard))
  const padRef = useRef(new GamepadState(gamepad))
  const settingsRef = useRef(settings)
  const displayRef = useRef(display)

  useEffect(() => {
    settingsRef.current = settings
    saveSettings(settings)
    setStealthAudioLock(settings.stealth)
    if (settings.stealth) setAudioModeState(getSfxEngineState().priorMode)
    else setAudioModeState(getSfxEngineState().mode)
    document.body.classList.toggle('stealth', settings.stealth)
    document.documentElement.dataset.displayMode = settings.stealth ? 'stealth' : displayRef.current.cutInMode
    document.title = settings.stealth
      ? 'Keystroke Latency & Input Diagnostics'
      : 'FGC Combo Lab'
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (icon) {
      icon.href = settings.stealth
        ? `${import.meta.env.BASE_URL}favicon-sheet.svg`
        : `${import.meta.env.BASE_URL}favicon.svg`
    }
  }, [settings])

  useEffect(() => {
    displayRef.current = display
    saveDisplay(display)
    document.documentElement.dataset.displayMode = settingsRef.current.stealth
      ? 'stealth'
      : display.cutInMode
  }, [display])

  useEffect(() => {
    saveMascotEnabled(mascotEnabled)
  }, [mascotEnabled])

  useEffect(() => {
    saveVisualizer(visualizer)
  }, [visualizer])

  useEffect(() => {
    if (isTrainMode(settings.mode)) lastTrainMode.current = settings.mode
  }, [settings.mode])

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
      setRemoteRoster(file.characters.map((c) => ({ id: c.id, name: formatCharacterDisplayName(c.name) })))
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
    meterPlayheadRef.current = null
    resetLiveHudInputFlag()
  }, [activeTrial?.id, rush?.stageIndex, rush?.finished, proLab.side, proLab.practiceSpeed, proLab.hitConfirm])

  useEffect(() => {
    const engine = engineRef.current
    engine.onCoach = (event) => {
      const audioOn = settingsRef.current.audio && displayRef.current.audio
      if (event.kind === 'fail') {
        playDrop(audioOn)
        playWhiff(audioOn)
      } else if (event.kind === 'electric') playJustFrame(audioOn)
      else if (engine.hitFlash === 'block') playGuardBlock(audioOn)
      else {
        const step = engine.activeTrial?.steps[Math.max(0, engine.trial.stepIndex - 1)]
        const text = `${step?.notation ?? ''} ${step?.name ?? ''}`
        if (/236236|214214|super/i.test(text)) playHitSfx('super', audioOn)
        else if (/launcher|623|uppercut|shoryu/i.test(text)) playSfx('launcher', audioOn)
        else if (/HP|HK|4|H\b/i.test(text)) playHitSfx('heavy', audioOn)
        else if (/LP|LK|1|P\b/i.test(text)) playHitSfx('light', audioOn)
        else playStepHit(audioOn)
        playSfx('combo_step', audioOn)
        if (step && /236236|214214|super/i.test(text)) {
          playSuperFlash(audioOn)
        }
      }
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
      if (ok) setLastGrade(grade)
      endedAtRef.current = performance.now()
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
            if (ok) playConnected(s.audio && displayRef.current.audio)
            else playDrop(s.audio && displayRef.current.audio)
            if (ok) meterPlayheadRef.current = 0
            window.setTimeout(() => {
              if (!nextRush.finished) engineRef.current.armTrial(engineRef.current.activeTrial)
            }, 300)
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
        if (ok) playConnected(s.audio && displayRef.current.audio)
        else playDrop(s.audio && displayRef.current.audio)
        if (ok) meterPlayheadRef.current = 0
        if (rearmTimerRef.current) window.clearTimeout(rearmTimerRef.current)
        rearmTimerRef.current = window.setTimeout(() => {
          if (!nextRush.finished) engineRef.current.armTrial(engineRef.current.activeTrial)
        }, 300)
        return
      }
      if (ok) {
        if (grade?.grade === 'perfect') playJustFrame(s.audio && displayRef.current.audio)
        else playConnected(s.audio && displayRef.current.audio)
        playTrialClear(s.audio && displayRef.current.audio)
      } else playDrop(s.audio && displayRef.current.audio)
      if (ok) meterPlayheadRef.current = 0
      if (rearmTimerRef.current) window.clearTimeout(rearmTimerRef.current)
      rearmTimerRef.current = window.setTimeout(() => {
        if (engineRef.current.activeTrial?.id === trial.id) {
          engineRef.current.armTrial(trial)
        }
      }, 300)
    }
  }, [])

  useEffect(() => {
    const keys = keyRef.current
    keys.attach()
    const onHotkey = (e: KeyboardEvent) => {
      const practiceActive = ['trials', 'lab', 'custom', 'moves', 'rehearsal', 'legendary', 'boss'].includes(
        settingsRef.current.mode,
      )
      if (shouldSuppressTab(e, practiceActive)) {
        e.preventDefault()
        return
      }
      if (e.code === 'KeyM' && !isTypingTarget(e.target) && !capturing) {
        e.preventDefault()
        const next = toggleQuickMute()
        setAudioModeState(next)
        setSettings((s) => ({ ...s, audio: next !== 'mute' }))
        return
      }
      const action = resolveTrainerHotkey(e, trainerHotkeys, {
        capturing: Boolean(capturing),
        practiceActive,
      })
      if (!action) return
      e.preventDefault()
      if (action === 'blurSearch') {
        const el = e.target
        if (el instanceof HTMLElement) el.blur()
        return
      }
      if (action === 'stealth') setSettings((s) => ({ ...s, stealth: !s.stealth }))
      if (action === 'retry') engineRef.current.armTrial(engineRef.current.activeTrial)
      if (action === 'quickJump') setPaletteOpen(true)
      if (action === 'toggleMoveList') setDisplay((d) => ({ ...d, moveList: !d.moveList }))
      if (action === 'toggleHistory') setDisplay((d) => ({ ...d, inputHistory: !d.inputHistory }))
      if (action === 'sideSwitch') {
        setProLab((p) => ({ ...p, side: p.side === 'p1' ? 'p2' : 'p1' }))
      }
      if (action === 'slowMo') {
        setProLab((p) => ({
          ...p,
          practiceSpeed: p.practiceSpeed === 100 ? 75 : p.practiceSpeed === 75 ? 50 : 100,
        }))
      }
      if (action === 'playRhythm') {
        document.querySelector<HTMLButtonElement>('[data-testid="play-rhythm"]')?.click()
      }
      if (action === 'nextTrial' || action === 'prevTrial') {
        const list = document.querySelectorAll<HTMLButtonElement>('[data-testid="trial-list"] button')
        const idx = [...list].findIndex(btn => btn.classList.contains('is-active'))
        if (idx >= 0) list[idx + (action === 'nextTrial' ? 1 : -1)]?.click()
      }
    }
    const onPointer = (e: PointerEvent) => {
      const t = e.target
      if (t instanceof HTMLButtonElement) t.blur()
    }
    window.addEventListener('keydown', onHotkey)
    window.addEventListener('pointerup', onPointer)
    const stop = startFixedLoop((now) => {
      const pad = padRef.current.poll()
      const listening = Boolean(keys.capture || padRef.current.capture || capturing)
      const input = listening
        ? { left: false, right: false, up: false, down: false, buttons: [] }
        : mergeInputs(keys.sample(), pad)
      const engine = engineRef.current
      if (
        (engine.trial.status === 'success' || engine.trial.status === 'fail') &&
        input.buttons.length > 0 &&
        performance.now() - endedAtRef.current > 80
      ) {
        engine.armTrial(engine.activeTrial)
      }
      const next = engine.tick(input, now)
      meterPlayheadRef.current =
        next.trial.lastSuccessFrame !== null ? next.frame - next.trial.lastSuccessFrame : null
      publishLiveHud({
        snap: next,
        padLive: padRef.current.live,
        meterPlayhead: meterPlayheadRef.current,
      })
    })
    return () => {
      keys.detach()
      window.removeEventListener('keydown', onHotkey)
      window.removeEventListener('pointerup', onPointer)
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
  const masteryRateLabel = formatMasteryRates(
    stats.successes,
    stats.attempts,
    stats.perfectClears ?? 0,
  )
  const pickGame = (id: GameId) => {
    const first = ROSTER[id][0]
    setRush(null)
    setSettings((s) => ({
      ...s,
      gameId: id,
      characterId: first?.id ?? '',
      trialId: first?.trials[0]?.id ?? '',
      mode: modeAfterGameSwitch(s.mode),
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
    const firstTrial = next?.trials[0]
    setActiveMove(null)
    setCharDrawerOpen(false)
    setSettings((s) => ({
      ...s,
      characterId: id,
      trialId: firstTrial?.id ?? '',
      mode: modeAfterCharacterSwitch(s.mode),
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
  const trainingLive =
    settings.mode !== 'movedex' &&
    settings.mode !== 'stats' &&
    settings.mode !== 'profile' &&
    (settings.mode !== 'boss' || Boolean(rush && !rush.finished))
  const mobileTab = primaryTabForMode(settings.mode)

  const openTrainMode = (mode: (typeof TRAIN_SUBMODES)[number]['id']) => {
    if (mode === 'rehearsal' || mode === 'legendary') setRush(null)
    if (mode === 'trials') {
      setSettings((s) => ({ ...s, mode: 'trials', trialId: character.trials[0]?.id ?? '' }))
      return
    }
    if (mode === 'moves') {
      setDisplay((d) => ({ ...d, moveList: true }))
      setSettings((s) => ({
        ...s,
        mode: 'moves',
        trialId: moveTrial?.id ?? character.trials[0]?.id ?? '',
      }))
      return
    }
    if (mode === 'lab') {
      setSettings((s) => ({ ...s, mode: 'lab', trialId: lab[0].id }))
      return
    }
    if (mode === 'rehearsal') {
      setSettings((s) => ({
        ...s,
        mode: 'rehearsal',
        characterId: bnbTrials[0]?.characterId ?? s.characterId,
        trialId: bnbTrials[0]?.id ?? '',
      }))
      return
    }
    if (mode === 'legendary') {
      setSettings((s) => ({
        ...s,
        mode: 'legendary',
        characterId: legendaryTrials[0]?.characterId ?? s.characterId,
        trialId: legendaryTrials[0]?.id ?? '',
      }))
      return
    }
    setSettings((s) => ({ ...s, mode: 'boss' }))
  }

  const openPrimaryTab = (tab: (typeof PRIMARY_TABS)[number]['id']) => {
    if (tab === 'train') {
      openTrainMode(isTrainMode(settings.mode) ? settings.mode : lastTrainMode.current)
      return
    }
    if (tab === 'moves') {
      setRush(null)
      setSettings((s) => ({ ...s, mode: 'movedex' }))
      return
    }
    if (tab === 'custom') {
      setSettings((s) => ({
        ...s,
        mode: 'custom',
        trialId: custom[0]?.id ?? '',
      }))
      return
    }
    setRush(null)
    setProfileHandle(profile.tag)
    setSettings((s) => ({ ...s, mode: settings.mode === 'stats' ? 'stats' : 'profile' }))
  }

  return (
    <div
      className={`app ${stealth ? 'is-stealth' : ''} ${trainingLive ? 'training-lock' : ''} ${isTrainMode(settings.mode) ? 'has-train-subnav' : ''}`}
      data-testid="app-root"
      data-game={settings.gameId}
      data-display-mode={stealth ? 'stealth' : display.cutInMode}
      style={{ ['--game-accent' as string]: stealth ? '#6a6a6a' : gameAccent(settings.gameId) }}
    >
      <header className="top">
        <div className="brand">
          <strong data-testid="app-title">
            {stealth ? 'Keystroke Latency & Input Diagnostics' : 'FGC Combo Lab'}
          </strong>
          <GamePicker gameId={settings.gameId} stealth={stealth} onPick={pickGame} />
          <button
            type="button"
            className="character-chip header-char-chip"
            data-testid="character-chip-header"
            onClick={() => setCharDrawerOpen(true)}
          >
            {stealth ? 'Profile' : character.name}
          </button>
        </div>
        <div className="top-center">
          <div className="primary-tabs hud-skew-row" data-testid="primary-tabs">
            {PRIMARY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={
                  tab.id === 'train'
                    ? 'nav-train'
                    : tab.id === 'moves'
                      ? 'mode-movedex'
                      : tab.id === 'custom'
                        ? 'mode-custom'
                        : 'mode-profile'
                }
                className={primaryTabForMode(settings.mode) === tab.id ? 'on' : ''}
                onClick={() => {
                  playSfx('ui_confirm', settings.audio && display.audio)
                  openPrimaryTab(tab.id)
                }}
              >
                <span className="tab-label">{stealth ? tab.stealth : tab.label}</span>
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="tools-toggle" aria-expanded={toolsOpen}
          aria-controls="lab-tools" onClick={() => setToolsOpen(!toolsOpen)}>
          {toolsOpen ? 'Close' : 'Settings'}
        </button>
        <div id="lab-tools" className={`tools top-right${toolsOpen ? ' expanded' : ''}`}>
          <div className="account-cluster">
          <div className="account-menu desk-only">
            <button
              type="button"
              data-testid="account-menu"
              className={accountMenuOpen ? 'on' : ''}
              onClick={() => setAccountMenuOpen((open) => !open)}
            >
              {stealth ? 'Card' : 'Account'}
            </button>
            {accountMenuOpen && (
              <div className="account-pop">
                <button type="button" data-testid="kudos-inbox-open" onClick={() => { setInboxOpen(true); setAccountMenuOpen(false) }}>
                  {stealth ? 'Notes' : 'Inbox'}
                </button>
                <button type="button" data-testid="account-open" onClick={() => { setAccountOpen(true); setAccountMenuOpen(false) }}>
                  {stealth ? 'Profile' : 'Account'}
                </button>
                {!stealth && (
                  <button type="button" data-testid="step25-open" onClick={() => { setLabBasicsOpen(true); setAccountMenuOpen(false) }}>
                    Lab Basics
                  </button>
                )}
              </div>
            )}
          </div>
          {!stealth && (
            <button
              type="button"
              data-testid="mascot-toggle"
              className={mascotEnabled ? 'on mascot-toggle' : 'mascot-toggle'}
              onClick={() => setMascotEnabled((on) => !on)}
            >
              Coach
            </button>
          )}
          </div>
          <div className="quick-pills" data-testid="quick-pills">
            <button
              type="button"
              className={`quick-pill${audioMode !== 'mute' ? ' on' : ''}`}
              data-testid="audio-quick-pill"
              onClick={() => {
                const next = cycleAudioMode()
                setAudioModeState(next)
                setSettings((s) => ({ ...s, audio: next !== 'mute' }))
                playSfx('ui_focus', next !== 'mute')
              }}
            >
              {audioModeLabel(stealth ? 'mute' : audioMode, stealth)}
              {!stealth && <kbd className="hotkey-badge">M</kbd>}
            </button>
            {!stealth && (
              <span className="quick-pill bgm-ready" data-testid="bgm-ready-pill" title="BGM tracks stay ready once picked">
                BGM
              </span>
            )}
            <button
              type="button"
              className={`quick-pill${display.cutInMode === 'full' ? ' on' : ''}`}
              data-testid="display-quick-pill"
              onClick={() =>
                setDisplay((d) => ({
                  ...d,
                  cutInMode: d.cutInMode === 'full' ? 'fast' : d.cutInMode === 'fast' ? 'stealth' : 'full',
                }))
              }
            >
              {display.cutInMode === 'full'
                ? stealth
                  ? 'Full flash'
                  : 'Full 28f'
                : display.cutInMode === 'fast'
                  ? stealth
                    ? 'Short flash'
                    : 'Fast 12f'
                  : 'Stealth'}
            </button>
          </div>
          <DisplaySettingsPanel
            open={displayOpen}
            settings={display}
            stealth={stealth}
            mascotEnabled={mascotEnabled}
            onToggleOpen={() => { setDisplayOpen((open) => !open); setControlsOpen(false) }}
            onChange={next => {
              if (next.controller && !display.controller && visualizer.layout === 'hidden') {
                setVisualizer(v => ({ ...v, layout: 'leverless' }))
              }
              setDisplay(next)
            }}
            onMascotChange={setMascotEnabled}
            onOpenConfig={() => setConfigOpen(true)}
          />
          <button
            type="button"
            data-testid="stealth-toggle"
            className={stealth ? 'on' : ''}
            onClick={() => setSettings((s) => ({ ...s, stealth: !s.stealth }))}
          >
            {stealth ? 'Studio view' : 'Stealth'}
            {!stealth && <kbd className="hotkey-badge">F2</kbd>}
          </button>
          <div className="controls-wrap">
          <button
            type="button"
            data-testid="settings-open"
            className={controlsOpen ? 'on' : ''}
            aria-expanded={controlsOpen}
            onClick={() => { setControlsOpen((open) => !open); setDisplayOpen(false) }}
          >
            {stealth ? 'Pad' : 'Controls'}
          </button>
          <ControlsPopover
            open={controlsOpen}
            stealth={stealth}
            settings={display.controller ? visualizer : { ...visualizer, layout: 'hidden' }}
            onChange={next => {
              setVisualizer(next)
              setDisplay(d => ({ ...d, controller: next.layout !== 'hidden' }))
            }}
            onOpenMap={() => {
              setControlsOpen(false)
              setConfigOpen(true)
            }}
          />
          </div>
        </div>
      </header>

      {isTrainMode(settings.mode) && (
        <div className="train-subnav" data-testid="train-subnav">
          {TRAIN_SUBMODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              data-testid={mode.testId}
              className={settings.mode === mode.id ? 'on' : ''}
              onClick={() => openTrainMode(mode.id)}
            >
              {stealth ? mode.stealth : mode.label}
            </button>
          ))}
          <button
            type="button"
            data-testid="move-list-toggle"
            className={display.moveList ? 'on move-list-toggle' : 'move-list-toggle'}
            onClick={() => setDisplay((d) => ({ ...d, moveList: !d.moveList }))}
          >
            {stealth ? 'Action list' : 'Move List'}
          </button>
          <button
            type="button"
            className="character-chip"
            data-testid="character-chip"
            onClick={() => setCharDrawerOpen(true)}
          >
            {stealth ? 'Profile' : character.name}
          </button>
        </div>
      )}

      {(settings.mode === 'movedex' || settings.mode === 'stats' || settings.mode === 'profile') && (
        <div className="layout dex-layout">
          {(settings.mode === 'stats' || settings.mode === 'profile') && (
            <div className="profile-subtabs" data-testid="profile-subtabs">
              <button
                type="button"
                data-testid="profile-card-tab"
                className={settings.mode === 'profile' ? 'on' : ''}
                onClick={() => {
                  setProfileHandle(profile.tag)
                  setSettings((s) => ({ ...s, mode: 'profile' }))
                }}
              >
                {stealth ? 'Card' : 'Profile'}
              </button>
              <button
                type="button"
                data-testid="mode-stats"
                className={settings.mode === 'stats' ? 'on' : ''}
                onClick={() => {
                  setSettings((s) => ({ ...s, mode: 'stats' }))
                  void leaderboardAdapter.list({ boardId: 'daily', metric: 'time' }).then(setBoardRuns)
                }}
              >
                {stealth ? 'Metrics' : 'Stats'}
              </button>
            </div>
          )}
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
      <div className={`layout ${display.moveList ? 'with-moves' : ''} ${trainingLive ? 'training-layout' : ''}`}>
        <aside className="side">
          <div className="trial-switch">
            <b>
              {stealth ? 'Pick' : `${game.shortName} › ${character.name}`}
            </b>
            <button type="button" data-testid="quick-jump" onClick={() => setPaletteOpen(true)}>
              Jump
            </button>
          </div>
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
                  {tier === 'all'
                    ? stealth
                      ? 'All'
                      : 'All tiers'
                    : stealth
                      ? tier === 'Master'
                        ? 'Tier 1'
                        : tier === 'Legendary'
                          ? 'Tier 2'
                          : 'Tier 3'
                      : tier}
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
          {settings.mode === 'trials' && (
            <p
              className={`support-tier support-tier-${gameSupportTier(settings.gameId)}`}
              data-testid="game-support-tier"
            >
              {gameSupportBadge(settings.gameId, stealth)}
            </p>
          )}
          {settings.mode === 'trials' && gameSupportTier(settings.gameId) === 'beta' && trials.length === 0 && (
            <p className="hint" data-testid="beta-trials-note">
              {stealth
                ? 'Use the catalog or custom scripts for this profile.'
                : 'Beta roster. Use motion drills to practice inputs, or build a custom route.'}
            </p>
          )}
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
                  className={`${activeTrial?.id === t.id ? 'on is-active' : ''} ${perfect ? 'is-mastered' : cleared ? 'is-cleared' : 'is-unplayed'}`}
                  onClick={() => pickTrial(t)}
                >
                  <span>
                    {t.tier && !stealth ? <i className={`tier-badge ${t.tier}`}>{t.tier}</i> : null}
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
          {(settings.mode === 'trials' || settings.mode === 'moves') && (
            <div className="char-block">
              <h2>{stealth ? 'Profiles' : 'Characters'}</h2>
              <CharacterPicker
                roster={roster}
                activeId={character.id}
                stealth={stealth}
                onPick={pickCharacter}
              />
            </div>
          )}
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

        <main className={`stage ${trainingLive ? 'training-viewport' : ''}`}>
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
          <div
            className="training-viewport-shell"
            data-testid="training-viewport"
          >
          <div className="hud-layer hud-top">
            <LiveHealthBars
              stealth={stealth}
              gameLabel={game.shortName}
              stanceLabel={getVisualProfile(settings.gameId).stance.replace('_', ' ').toUpperCase()}
              playerName={activeTrial?.characterName ?? character.name}
              stepCount={activeTrial?.steps.length ?? 0}
              timerLabel={rush && !rush.finished ? formatTime(Math.max(0, rushNow - rush.startedAt)) : '∞'}
              timerPaused={superFreeze}
            />
            {rush && !rush.finished && <GauntletHud run={rush} now={rushNow} stealth={stealth} />}
            <div className="hud-header-strip">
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
                <h1 data-testid="trial-name" title={activeTrial?.name}>{activeTrial?.name ?? (needsDrill ? (stealth ? 'Choose a script' : 'Free practice') : 'No trial selected')}</h1>
                {activeTrial && !stealth && (
                  <span className="difficulty-tier-pill" data-testid="difficulty-tier-pill">
                    {difficultyTierLabel(activeTrial.difficulty, activeTrial.tier, activeTrial.role)}
                  </span>
                )}
                <p className="summary">{activeTrial?.summary}</p>
              </div>
              {activeTrial && <div className="statbox" data-testid="stats">
                <div>
                  <span>Streak</span>
                  <b data-testid="streak">
                    {stats.streak}x / {activeTrial?.streakGoal ?? settings.streakGoal}x
                  </b>
                </div>
                {stats.attempts > 0 && (
                <div>
                  <span>{stealth ? 'Marks' : 'Mastery'}</span>
                  <b data-testid="mastery-rates">{masteryRateLabel}</b>
                </div>
                )}
                {ewgfPct !== null && (
                  <div>
                    <span>{stealth ? 'Timing' : 'Just-frame'}</span>
                    <b data-testid="ewgf-rate">{ewgfPct}%</b>
                  </div>
                )}
              </div>}
            </div>
            <LiveCoach stealth={stealth} enabled={display.coaching} trial={activeTrial} />
            <div className="training-hud">
            {settings.mode === 'rehearsal' && (
              <RehearsalTracker stats={rehearsalStats} stealth={stealth} />
            )}
            <GradeBadge grade={lastGrade} stealth={stealth} hitspark={display.hitspark} />
            </div>
            </div>
            {activeTrial?.trackKind === 'legendary' && (
              <LegendaryMeta trial={activeTrial} stealth={stealth} />
            )}
          </div>
          <div className={`practice-floor${display.trainingStage ? '' : ' no-art'}`}>
          <TrainingStageCanvas
            enabled={display.trainingStage}
            stealth={stealth}
            gameId={settings.gameId}
            accent={gameAccent(settings.gameId)}
            moves={characterMoves}
            trial={activeTrial}
            fallbackMove={hudMove}
          />
          <MoveVisualDebugPill
            move={settings.mode === 'moves' ? activeMove : null}
            gameId={settings.gameId}
            stealth={stealth}
            enabled={display.trainingStage}
          />
          <SuperCutInOverlay
            gameId={settings.gameId}
            moves={characterMoves}
            trial={activeTrial}
            fallbackMove={hudMove}
            mode={display.cutInMode}
            stealth={stealth}
            onActiveChange={setSuperFreeze}
          />
          <div className="hud-layer hud-left">
          {display.inputHistory && (
            <LiveHistory
              game={game}
              stealth={stealth}
              leverless={display.notationStyle === 'leverless'}
            />
          )}
          {display.controller && visualizer.layout !== 'hidden' && !stealth && visualizer.placement === 'stage' && (
            <LiveController
              game={game}
              trial={activeTrial}
              stealth={stealth}
              showCancel={display.cancelBar}
              showMacros={visualizer.showMacros}
              layout={visualizer.layout}
              scale={visualizer.scale}
              opacity={visualizer.opacity}
              binds={keyboard}
            />
          )}
          </div>
          </div>
          <div className="hud-layer hud-bottom">
          <div className="command-deck">
          {display.controller && visualizer.layout !== 'hidden' && !stealth && visualizer.placement === 'dock' && (
            <LiveController
              game={game}
              trial={activeTrial}
              stealth={stealth}
              showCancel={display.cancelBar}
              showMacros={visualizer.showMacros}
              layout={visualizer.layout}
              scale={visualizer.scale}
              opacity={visualizer.opacity}
              binds={keyboard}
            />
          )}
          {needsDrill && (
            <div className="practice-start" data-testid="practice-start">
              <span>{stealth ? 'No scripts for this profile.' : `No preset trials for ${character.name} yet.`}</span>
              <button type="button" data-testid="start-motion" onClick={() => openTrainMode('lab')}>
                {stealth ? 'Input drills' : 'Start motion drill'}
              </button>
              <button type="button" onClick={() => openPrimaryTab('moves')}>{stealth ? 'Catalog' : 'Move data'}</button>
              <button type="button" onClick={() => openPrimaryTab('custom')}>{stealth ? 'New script' : 'Custom Lab'}</button>
            </div>
          )}
          {!needsDrill && <LiveComboRail
            trial={activeTrial}
            game={game}
            stealth={stealth}
            leverless={display.notationStyle === 'leverless'}
            cancelSlot={
              display.cancelBar ? (
                <LiveChargeCancel trial={activeTrial} stealth={stealth} showCancel={display.cancelBar} />
              ) : null
            }
          />}
          {trialIndex >= 0 && trials.length > 1 && (
            <nav className="route-picker" aria-label="Trial navigation">
              <span>{stealth ? 'Script' : 'Trial'} {trialIndex + 1} / {trials.length}</span>
              <button type="button" disabled={trialIndex === 0} onClick={() => pickTrial(trials[trialIndex - 1])}
                data-testid="prev-route" aria-label="Previous trial">‹ Prev</button>
              <button type="button" disabled={trialIndex + 1 === trials.length} onClick={() => pickTrial(trials[trialIndex + 1])}
                data-testid="next-route" aria-label="Next trial">Next ›</button>
            </nav>
          )}
          </div>
          {!needsDrill && <>
          <div className="hud-control-rail" data-testid="hud-control-rail">
            <LiveProLab
              stealth={stealth}
              settings={proLab}
              rehearsal={settings.mode === 'rehearsal'}
              hitStats={hitStats}
              sideStreaks={sideStreaks}
              onChange={setProLab}
              onPlayRhythm={() => {
                rhythmStopRef.current?.()
                if (stealth || !activeTrial) return
                const plan = buildRhythmPlan(activeTrial, settings.leniency, proLab.practiceSpeed, settings.gameId)
                rhythmStopRef.current = playRhythmTrack(
                  !stealth,
                  plan.countInBeats,
                  plan.beatMs,
                  plan.stepOffsetsMs,
                  () => setProLab((p) => ({ ...p, rhythm: false })),
                )
              }}
            />
            <LiveStatus
              trial={activeTrial}
              e2e={E2E}
              retryKey={trainerHotkeys.retry}
              onRetry={() => engineRef.current?.armTrial(activeTrial)}
              onClear={() => engineRef.current?.forceClear()}
              onSloppy={() => engineRef.current?.forceClear({ extraInputs: 2, loose: true })}
              onFail={() => engineRef.current?.forceFail()}
            />
          </div>
          <FrameDataBar
            move={hudMove}
            moves={characterMoves}
            trial={activeTrial}
            game={game}
            stealth={stealth}
            gameId={settings.gameId}
            gameName={game.name}
            characterName={
              settings.mode === 'rehearsal' || settings.mode === 'legendary' || settings.mode === 'boss'
                ? activeTrial?.characterName ?? character.name
                : character.name
            }
            leverless={display.notationStyle === 'leverless'}
            showMeter={display.frameMeter}
            showStrip={display.attackStrip}
            overlay
          />
          </>}
          </div>
          {mascotVisible({ enabled: mascotEnabled, stealth }) && lastGrade && (
            <CoachMascot src={coachMascotSrc()} cleared />
          )}
          </div>
          )}
        </main>

        {display.moveList && (
          <div className="move-drawer">
          <MoveList
            moves={characterMoves}
            activeId={activeMove?.id ?? null}
            loading={movesLoading}
            stealth={stealth}
            source={moveSource}
            gameId={settings.gameId}
            characterId={character.id}
            mastery={mastery}
            game={game}
            leverless={display.notationStyle === 'leverless'}
            onPick={drillMove}
            onClose={() => setDisplay((d) => ({ ...d, moveList: false }))}
          />
          </div>
        )}
      </div>
      )}

      <CommandPalette
        open={paletteOpen}
        stealth={stealth}
        roster={roster}
        trials={trials}
        onClose={() => setPaletteOpen(false)}
        onPickCharacter={pickCharacter}
        onPickTrial={(id, characterId) =>
          setSettings((s) => ({
            ...s,
            trialId: id,
            characterId: characterId ?? s.characterId,
          }))
        }
      />

      {charDrawerOpen && (
        <div className="char-drawer open" data-testid="character-drawer" onClick={() => setCharDrawerOpen(false)}>
          <div className="char-drawer-card" onClick={(e) => e.stopPropagation()}>
            <header className="trial-switch">
              <b>{stealth ? 'Profiles' : 'Characters'}</b>
              <button type="button" data-testid="character-drawer-close" onClick={() => setCharDrawerOpen(false)}>
                Close
              </button>
            </header>
            <CharacterPicker
              roster={roster}
              activeId={character.id}
              stealth={stealth}
              onPick={pickCharacter}
            />
          </div>
        </div>
      )}

      <nav className="mobile-tabs" data-testid="mobile-tabs">
        <button type="button" className={mobileTab === 'train' ? 'on' : ''} onClick={() => openPrimaryTab('train')}>
          {stealth ? 'Bench' : 'Train'}
        </button>
        <button type="button" className={mobileTab === 'moves' ? 'on' : ''} onClick={() => openPrimaryTab('moves')}>
          {stealth ? 'Catalog' : 'Moves'}
        </button>
        <button type="button" className={mobileTab === 'custom' ? 'on' : ''} onClick={() => openPrimaryTab('custom')}>
          {stealth ? 'User list' : 'Custom'}
        </button>
        <button type="button" className={mobileTab === 'profile' ? 'on' : ''} onClick={() => openPrimaryTab('profile')}>
          {stealth ? 'Card' : 'Profile'}
        </button>
      </nav>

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
          onAudio={(audio) => {
            setSettings((s) => ({ ...s, audio }))
            const next = audio ? (audioMode === 'bgm_sfx' ? 'bgm_sfx' : 'sfx') : 'mute'
            setAudioMode(next)
            setAudioModeState(next)
          }}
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
