import { useRef, useState, useCallback, useEffect, useMemo } from 'react'
import type { Application } from 'pixi.js'
import type { Participant, GameOptions } from '../types'
import { THEMES } from '../themes'
import type { RaceTimeline } from '../engine/types'
import { withAlpha } from '../utils/color'
import { clamp, easeIn, lerp } from '../utils/math'
import { getRaceDuration } from '../utils/raceConfig'
import { RaceRenderer } from '../renderer/RaceRenderer'
import { usePixiApp } from '../renderer/usePixiApp'
import Countdown from '../components/Countdown'
import OptionsPanel from '../components/OptionsPanel'
import Scoreboard from '../components/Scoreboard'
import { SoundManager } from '../audio/soundManager'

interface Props {
  participants: Participant[]
  options: GameOptions
  timeline: RaceTimeline | null
  winnerId: string | null
  onStartRace: () => void
  onRaceFinished: () => void
  onBack: () => void
  onOptionsChange: (options: GameOptions) => void
}

const FINISH_SLOWMO_START = 0.994
const FINISH_SLOWMO_RATE = 0.14
const FINISH_CLOSEUP_MS = 2600

export default function PrepScreen({
  participants,
  options,
  timeline,
  winnerId,
  onStartRace,
  onRaceFinished,
  onBack,
  onOptionsChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<RaceRenderer | null>(null)
  const timelineRef = useRef<RaceTimeline | null>(timeline)
  const raceTimeRef = useRef(0)
  const pausedRef = useRef(false)
  const finishTriggeredRef = useRef(false)
  const finishTimerRef = useRef<number | null>(null)
  const [showCountdown, setShowCountdown] = useState(false)
  const [readyPressed, setReadyPressed] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [currentT, setCurrentT] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isFinishing, setIsFinishing] = useState(false)

  const theme = THEMES[options.theme]
  const raceDuration = getRaceDuration(options.trackLength)
  const sceneKey = useMemo(
    () => `${options.theme}:${options.characterType}:${options.trackLength}:${participants.map((p) => p.id).join('|')}`,
    [options.characterType, options.theme, options.trackLength, participants]
  )
  const raceActive = Boolean(timeline)

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement))
    syncFullscreen()
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => document.removeEventListener('fullscreenchange', syncFullscreen)
  }, [])

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current)
      finishTimerRef.current = null
    }

    timelineRef.current = timeline

    if (timeline && rendererRef.current) {
      rendererRef.current.setTimeline(timeline)
      raceTimeRef.current = 0
      pausedRef.current = false
      finishTriggeredRef.current = false
      setCurrentT(0)
      setIsPaused(false)
      setIsFinishing(false)
      setShowCountdown(false)
      return
    }

    if (!timeline) {
      raceTimeRef.current = 0
      pausedRef.current = false
      finishTriggeredRef.current = false
      setCurrentT(0)
      setIsPaused(false)
      setIsFinishing(false)
    }
  }, [timeline])

  const handleFinishSequence = useCallback(() => {
    if (finishTriggeredRef.current) return
    finishTriggeredRef.current = true
    setIsFinishing(true)

    if (options.soundEnabled) {
      SoundManager.enabled = true
      SoundManager.playFinish()
      window.setTimeout(() => SoundManager.playCrowd(), 320)
    }

    finishTimerRef.current = window.setTimeout(() => {
      finishTimerRef.current = null
      onRaceFinished()
    }, FINISH_CLOSEUP_MS)
  }, [onRaceFinished, options.soundEnabled])

  const handleRendererReady = useCallback((app: Application) => {
    const renderer = new RaceRenderer(app, theme, participants, options.characterType, options.trackLength)
    rendererRef.current = renderer

    if (timelineRef.current) {
      renderer.setTimeline(timelineRef.current)
    }

    const tickScene = (ticker: { elapsedMS: number }) => {
      const dt = ticker.elapsedMS / 1000

      if (finishTriggeredRef.current) {
        renderer.tick(1, dt, true)
        return
      }

      if (timelineRef.current) {
        if (pausedRef.current) {
          renderer.tick(raceTimeRef.current, 0, false)
          return
        }

        const finishZoneT = clamp(
          (raceTimeRef.current - FINISH_SLOWMO_START) / (1 - FINISH_SLOWMO_START),
          0,
          1
        )
        const playbackRate = finishZoneT > 0
          ? lerp(1, FINISH_SLOWMO_RATE, easeIn(finishZoneT))
          : 1
        raceTimeRef.current = Math.min(raceTimeRef.current + (dt / raceDuration) * playbackRate, 1)
        const nextT = raceTimeRef.current
        setCurrentT(nextT)

        if (nextT >= 1) {
          renderer.tick(1, dt, true)
          handleFinishSequence()
          return
        }

        renderer.tick(nextT, dt, false)
        return
      }

      renderer.tickIdle(dt)
    }

    app.ticker.add(tickScene)

    return () => {
      app.ticker.remove(tickScene)
      renderer.destroy()
      rendererRef.current = null
    }
  }, [handleFinishSequence, options.characterType, options.trackLength, participants, raceDuration, theme])

  const handleRendererResize = useCallback((_app: Application, width: number, height: number) => {
    rendererRef.current?.resize(width, height)
  }, [])

  usePixiApp(containerRef, {
    theme,
    onReady: handleRendererReady,
    onResize: handleRendererResize,
    deps: [sceneKey],
  })

  const handleStartClick = useCallback(() => {
    setReadyPressed(true)
    setShowCountdown(true)
  }, [])

  const handleCountdownDone = useCallback(() => {
    setShowCountdown(false)
    onStartRace()
  }, [onStartRace])

  const handleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
    } else {
      document.exitFullscreen().catch(() => {})
    }
  }, [])

  const handleTogglePause = useCallback(() => {
    if (!timeline || isFinishing) return
    pausedRef.current = !pausedRef.current
    setIsPaused(pausedRef.current)
  }, [isFinishing, timeline])

  const handleRestartRace = useCallback(() => {
    if (!timeline || isFinishing) return
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current)
      finishTimerRef.current = null
    }
    pausedRef.current = false
    finishTriggeredRef.current = false
    raceTimeRef.current = 0
    setCurrentT(0)
    setIsPaused(false)
    setIsFinishing(false)
    onStartRace()
  }, [isFinishing, onStartRace, timeline])

  const chipStyle = useCallback((colorHex: string) => ({
    backgroundColor: withAlpha(colorHex, '20'),
    border: `1px solid ${withAlpha(colorHex, '72')}`,
  }), [])

  const winnerName = winnerId
    ? participants.find((participant) => participant.id === winnerId)?.name
    : null

  return (
    <div className="w-full h-full relative flex flex-col bg-black">
      {/* 헤더 */}
      <div className="flex items-center justify-between px-3 py-2.5 bg-black/70 border-b border-white/10 flex-shrink-0">
        {!readyPressed && !raceActive ? (
          <button
            onClick={onBack}
            className="text-white/50 hover:text-white text-sm transition-colors flex items-center gap-1 px-2"
          >
            ← 뒤로 가기
          </button>
        ) : (
          <div className="w-16" />
        )}
        <div className="text-center">
          <h2 className="text-base font-black text-white leading-tight">
            {theme.emoji} {theme.name}
          </h2>
          <p className="text-white/40 text-xs">{options.trackLength >= 1000 ? '1km' : `${options.trackLength}m`}</p>
        </div>
        <div className="flex items-center gap-1">
          {raceActive && !isFinishing && (
            <>
              <button
                onClick={handleTogglePause}
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 transition-all hover:bg-white/18 hover:text-white"
                title={isPaused ? '재개' : '스탑'}
              >
                {isPaused ? '▶ 재개' : '⏸ 스탑'}
              </button>
              <button
                onClick={handleRestartRace}
                className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 transition-all hover:bg-white/18 hover:text-white"
                title="재시작"
              >
                ↺ 재시작
              </button>
            </>
          )}
          {/* 설정 버튼 */}
          {!readyPressed && (
            <button
              onClick={() => setShowOptions(true)}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-all text-base"
              title="옵션 설정"
            >
              ⚙️
            </button>
          )}
          {/* 전체화면 버튼 */}
          <button
            onClick={handleFullscreen}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white/60 hover:text-white transition-all text-base"
            title="전체화면"
          >
            {isFullscreen ? '⊡' : '⛶'}
          </button>
        </div>
      </div>

      {/* PixiJS 컨테이너 */}
      <div ref={containerRef} className="flex-1 relative overflow-hidden">
        {/* 카운트다운 */}
        {showCountdown && <Countdown onDone={handleCountdownDone} soundEnabled={options.soundEnabled} />}

        {timeline && !isFinishing && (
          <Scoreboard
            participants={participants}
            timeline={timeline}
            currentT={currentT}
          />
        )}

        {isPaused && timeline && !isFinishing && (
          <div className="pointer-events-none absolute inset-x-0 top-6 z-10 flex justify-center px-4">
            <div className="rounded-full border border-white/12 bg-black/58 px-4 py-2 text-xs font-semibold tracking-[0.22em] text-white/75 backdrop-blur-md">
              PAUSED
            </div>
          </div>
        )}
      </div>

      {/* 하단 상태/시작 영역 */}
      <div className="px-4 py-3 bg-black/70 border-t border-white/10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="truncate text-xs font-bold uppercase tracking-[0.28em] text-white/45">
                출전 선수 {participants.length}명
              </p>
              <span className="flex-shrink-0 rounded-full bg-white/8 px-2 py-1 text-[11px] font-semibold text-white/55">
                {!readyPressed && !raceActive
                  ? 'Ready'
                  : showCountdown
                    ? 'Countdown'
                    : isFinishing
                      ? 'Finish'
                      : isPaused
                        ? 'Paused'
                        : raceActive
                          ? 'Racing'
                          : 'Standby'}
              </span>
            </div>
            <div className="max-h-[6.25rem] overflow-y-auto pr-1">
              <div className="flex flex-wrap gap-1.5">
                {participants.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white"
                    style={chipStyle(p.colorHex)}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: p.colorHex }} />
                    <span>{p.name}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {!readyPressed && !raceActive ? (
            <button
              onClick={handleStartClick}
              className="flex h-full min-w-[10.5rem] flex-col items-center justify-center rounded-2xl bg-gradient-to-r from-green-400 to-emerald-500 px-5 py-4 text-gray-900 shadow-lg shadow-green-500/30 transition-all active:scale-95 hover:from-green-300 hover:to-emerald-400"
            >
              <span className="text-xs font-black uppercase tracking-[0.28em] text-gray-900/60">Start</span>
              <span className="mt-1 text-xl font-black">🏁 경기 시작!</span>
            </button>
          ) : (
            <div className="flex min-w-[10.5rem] flex-col justify-center rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-right">
              <span className="text-[11px] font-black uppercase tracking-[0.24em] text-white/40">
                {showCountdown
                  ? 'Countdown'
                  : isFinishing
                    ? 'Winner'
                    : isPaused
                      ? 'Paused'
                      : raceActive
                        ? 'Live'
                        : 'Standby'}
              </span>
              <span className="mt-1 text-sm font-bold text-white/88">
                {showCountdown
                  ? 'READY · SET · GO'
                  : isFinishing
                    ? `${winnerName ?? '우승자'} 클로즈업`
                    : isPaused
                      ? '일시정지'
                      : raceActive
                        ? '레이스 진행 중'
                        : '출발 대기'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 옵션 팝업 모달 */}
      {showOptions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowOptions(false)}
        >
          <div
            className="w-full max-w-4xl bg-gray-900 border border-white/20 rounded-[2rem] px-5 py-5 shadow-2xl sm:px-7 sm:py-6 lg:px-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-black text-white">⚙️ 옵션 설정</h3>
              <button
                onClick={() => setShowOptions(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white/60 transition-all text-xl hover:bg-white/20 hover:text-white"
              >
                ✕
              </button>
            </div>
            <OptionsPanel options={options} onChange={onOptionsChange} />
            <button
              onClick={() => setShowOptions(false)}
              className="mt-5 w-full rounded-2xl bg-white/10 py-3 text-sm font-semibold text-white transition-all hover:bg-white/20"
            >
              완료
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
