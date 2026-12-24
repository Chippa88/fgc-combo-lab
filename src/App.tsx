import { useEffect, useMemo, useRef, useState } from 'react'
import { playTone } from './audio/sfx'
import { loadCharacterMoves, loadRoster, type MoveData } from './data/frameData'
import { GAMES, ROSTER, getGame } from './data/games'
import { generateTrials, mergeRoster } from './data/generateTrials'
import { motionLabTrials } from './data/motionLab'
import { parseMoveStep } from './data/notation'
import { startFixedLoop, TrainerEngine, type TrainerSnapshot } from './engine/trainer'
import type { CharacterDef, GameId, TrialDef } from './engine/types'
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
import { AttackStrip } from './ui/AttackStrip'
import { CharacterPicker } from './ui/CharacterPicker'
import { ControllerViz } from './ui/ControllerViz'
import { CustomBuilder } from './ui/CustomBuilder'
import { DisplaySettingsPanel } from './ui/DisplaySettings'
import { FrameMeter } from './ui/FrameMeter'
import { InputConfigPanel } from './ui/InputConfigPanel'
import { InputHistory } from './ui/InputHistory'
import { MoveList } from './ui/MoveList'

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
  const bindsGameRef = useRef(settings.gameId)

  const game = getGame(settings.gameId)
  const tuned = ROSTER[settings.gameId]
  const roster: CharacterDef[] = useMemo(
    () => mergeRoster(game, remoteRoster, tuned, movesById),
    [game, remoteRoster, tuned, movesById],
  )
  const character = roster.find((c) => c.id === settings.characterId) ?? roster[0] ?? tuned[0]
  const lab = useMemo(() => motionLabTrials(settings.gameId), [settings.gameId])
  const characterMoves = movesById[character?.id ?? ''] ?? []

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
        ? custom
        : settings.mode === 'moves'
          ? moveTrial
            ? [moveTrial]
            : character?.trials ?? []
          : character?.trials ?? []
  const activeTrial = trials.find((t) => t.id === settings.trialId) ?? trials[0] ?? null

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
    engine.armTrial(activeTrial)
    setMeterPlayhead(null)
  }, [activeTrial?.id])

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
              streak,
              bestStreak: Math.max(cur.bestStreak, streak),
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
          : settings.mode,
        activeTrial.id,
      )
    : ''
  const stats = progress.trials[pKey] ?? emptyTrialProgress()
  const ewgf = progress.ewgf[`${settings.gameId}:${settings.characterId}`]
  const ewgfPct =
    ewgf && ewgf.attempts > 0 ? Math.round((ewgf.electrics / ewgf.attempts) * 100) : null
  const rate =
    stats.attempts > 0 ? Math.round((stats.successes / stats.attempts) * 100) : 0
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
    setSettings((s) => ({
      ...s,
      gameId: id,
      characterId: first.id,
      trialId: first.trials[0].id,
      mode: 'trials',
    }))
  }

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
    setSettings((s) => ({
      ...s,
      mode: 'moves',
      trialId: `move-${move.id}`,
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
              : 'Practice Mode · 60 FPS · facing right'}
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
          <DisplaySettingsPanel
            open={displayOpen}
            settings={display}
            stealth={stealth}
            onToggleOpen={() => setDisplayOpen((open) => !open)}
            onChange={setDisplay}
          />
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
          <h2>
            {stealth
              ? 'Scripts'
              : settings.mode === 'lab'
                ? 'Motion Lab'
                : settings.mode === 'moves'
                  ? 'Move drill'
                  : 'Trials'}
          </h2>
          <div className="list" data-testid="trial-list">
            {trials.map((t) => {
              const key = progressKey(
                settings.gameId,
                settings.mode === 'trials' || settings.mode === 'moves'
                  ? settings.characterId
                  : settings.mode,
                t.id,
              )
              const cleared = progress.trials[key]?.cleared
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`trial-${t.id}`}
                  className={activeTrial?.id === t.id ? 'on' : ''}
                  onClick={() => setSettings((s) => ({ ...s, trialId: t.id }))}
                >
                  <span>
                    {cleared ? '✓ ' : ''}
                    {t.name}
                  </span>
                  <em>{t.difficulty}</em>
                </button>
              )
            })}
          </div>
          {settings.mode === 'custom' && (
            <CustomBuilder
              game={game}
              trials={custom}
              activeId={activeTrial?.id ?? ''}
              onPick={(id) => setSettings((s) => ({ ...s, trialId: id }))}
              onSave={(trial) => {
                setCustom((prev) => [...prev, trial])
                setSettings((s) => ({ ...s, trialId: trial.id, mode: 'custom' }))
              }}
              onDelete={(id) => setCustom((prev) => prev.filter((t) => t.id !== id))}
            />
          )}
        </aside>

        <main className="stage">
          <div className="trial-head">
            <div>
              <p className="kicker">
                {stealth
                  ? 'Active script'
                  : `${game.name} · ${settings.mode === 'trials' || settings.mode === 'moves' ? character.name : settings.mode}`}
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
              {ewgfPct !== null && (
                <div>
                  <span>Just-frame</span>
                  <b data-testid="ewgf-rate">{ewgfPct}%</b>
                </div>
              )}
              <div>
                <span>Loop</span>
                <b data-testid="fps">{snap?.fps ?? 60} Hz</b>
              </div>
            </div>
          </div>

          {display.attackStrip && <AttackStrip move={hudMove} stealth={stealth} />}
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
            onPick={drillMove}
          />
        )}
      </div>

      {display.inputConfig && (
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
