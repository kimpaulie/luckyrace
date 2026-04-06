import { useCallback, useEffect, useRef, useState } from 'react'
import type { Application } from 'pixi.js'
import type { Participant, GameOptions } from '../types'
import { THEMES } from '../themes'
import { RaceRenderer } from '../renderer/RaceRenderer'
import { usePixiApp } from '../renderer/usePixiApp'
import type { RaceTimeline } from '../engine/types'
import Scoreboard from '../components/Scoreboard'
import { SoundManager } from '../audio/soundManager'
import { getRaceDuration } from '../utils/raceConfig'

interface Props {
  participants: Participant[]
  options: GameOptions
  winnerId: string
  timeline: RaceTimeline
  onFinished: () => void
}

const FINISH_SLOWMO_START = 0.92
const FINISH_SLOWMO_RATE = 0.34
const FINISH_CLOSEUP_MS = 1650

function formatDistance(trackLength: number) {
  return trackLength >= 1000 ? `${trackLength / 1000}km` : `${trackLength}m`
}

export default function RaceScreen({ participants, options, winnerId, timeline, onFinished }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<RaceRenderer | null>(null)
  const finishedRef = useRef(false)
  const finishTimerRef = useRef<number | null>(null)
  const [currentT, setCurrentT] = useState(0)
  const [isFinishing, setIsFinishing] = useState(false)

  const theme = THEMES[options.theme]
  const raceDuration = getRaceDuration(options.trackLength)

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current)
      }
    }
  }, [])

  const handleFinished = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    setIsFinishing(true)

    if (options.soundEnabled) {
      SoundManager.enabled = true
      SoundManager.playFinish()
      window.setTimeout(() => SoundManager.playCrowd(), 300)
    }

    finishTimerRef.current = window.setTimeout(onFinished, FINISH_CLOSEUP_MS)
  }, [onFinished, options.soundEnabled])

  const handleRendererReady = useCallback((app: Application) => {
    const renderer = new RaceRenderer(app, theme, participants, options.characterType, options.trackLength)
    rendererRef.current = renderer
    renderer.setTimeline(timeline)

    let raceTime = 0
    const tickRace = (ticker: { elapsedMS: number }) => {
      const dt = ticker.elapsedMS / 1000
      if (finishedRef.current) {
        renderer.tick(1, dt, true)
        return
      }

      const playbackRate = raceTime >= FINISH_SLOWMO_START ? FINISH_SLOWMO_RATE : 1
      raceTime = Math.min(raceTime + (dt / raceDuration) * playbackRate, 1)
      const nextT = raceTime
      setCurrentT(nextT)
      renderer.tick(nextT, dt, false)

      if (nextT >= 1) {
        setCurrentT(1)
        handleFinished()
      }
    }

    app.ticker.add(tickRace)

    return () => {
      app.ticker.remove(tickRace)
      renderer.destroy()
      rendererRef.current = null
    }
  }, [
    handleFinished,
    options.characterType,
    options.trackLength,
    participants,
    raceDuration,
    theme,
    timeline,
  ])

  const handleRendererResize = useCallback((_app: Application, width: number, height: number) => {
    rendererRef.current?.resize(width, height)
  }, [])

  usePixiApp(containerRef, {
    theme,
    onReady: handleRendererReady,
    onResize: handleRendererResize,
    deps: [theme, handleRendererReady],
  })

  const winner = participants.find((participant) => participant.id === winnerId)

  return (
    <div className="relative flex h-full w-full flex-col bg-black">
      <div className="relative h-1.5 flex-shrink-0 bg-white/10">
        <div
          className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 transition-none"
          style={{ width: `${currentT * 100}%` }}
        />
      </div>

      <div ref={containerRef} className="relative flex-1 overflow-hidden">
        <div className="absolute left-4 top-4 z-10 rounded-[1.75rem] border border-white/10 bg-black/68 px-4 py-3 shadow-xl backdrop-blur-md">
          <div className="text-[10px] font-bold uppercase tracking-[0.35em] text-white/35">Venue</div>
          <div className="text-lg font-black text-white">
            {theme.emoji} {theme.name}
          </div>
          <div className="text-xs font-medium text-white/55">
            {participants.length}명 · {formatDistance(options.trackLength)}
          </div>
        </div>

        {!isFinishing && (
          <Scoreboard
            participants={participants}
            timeline={timeline}
            currentT={currentT}
          />
        )}

        {isFinishing && winner && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center px-4">
            <div className="rounded-full border border-white/12 bg-black/58 px-5 py-2.5 text-sm font-semibold text-white/80 backdrop-blur-md">
              슬로 모션, {winner.name} 선수가 결승선을 뚫고 나갑니다...
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
