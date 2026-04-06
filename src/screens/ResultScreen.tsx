import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Application } from 'pixi.js'
import type { Participant, GameOptions } from '../types'
import { THEMES } from '../themes'
import type { RaceTimeline } from '../engine/types'
import { RaceRenderer } from '../renderer/RaceRenderer'
import { usePixiApp } from '../renderer/usePixiApp'
import Podium from '../components/Podium'
import Confetti from '../components/Confetti'
import {
  buildRankedRaceResults,
  formatRaceTime,
} from '../utils/raceResults'

interface Props {
  participants: Participant[]
  winnerId: string
  options: GameOptions
  timeline: RaceTimeline
  onRestart: () => void
  onEditParticipants: () => void
}

const RESULT_BACKDROP_PREROLL_STEPS = 144
const RESULT_BACKDROP_SNAPSHOT_TIME = 1.85
const RESULT_BACKDROP_PREROLL_DT = RESULT_BACKDROP_SNAPSHOT_TIME / RESULT_BACKDROP_PREROLL_STEPS
const RESULT_BACKDROP_SETTLE_STEPS = 96

function formatDistance(trackLength: number) {
  return trackLength >= 1000 ? `${trackLength / 1000}km` : `${trackLength}m`
}

function rankLabel(rank: number) {
  if (rank === 1) return '👑'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return `${rank}`
}

export default function ResultScreen({
  participants,
  winnerId: _winnerId,
  options,
  timeline,
  onRestart,
  onEditParticipants,
}: Props) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<RaceRenderer | null>(null)
  const [visible, setVisible] = useState(false)
  const theme = THEMES[options.theme]
  const ranked = useMemo(
    () => buildRankedRaceResults(participants, timeline, options.trackLength),
    [options.trackLength, participants, timeline]
  )
  const winner = ranked[0]?.participant ?? participants[0]
  const podiumEntries = ranked.slice(0, Math.min(3, ranked.length))

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 100)
    return () => window.clearTimeout(timer)
  }, [])

  const handleClose = useCallback(() => {
    onEditParticipants()
  }, [onEditParticipants])

  const handleBackdropReady = useCallback((app: Application) => {
    const renderer = new RaceRenderer(app, theme, participants, options.characterType, options.trackLength)
    rendererRef.current = renderer
    renderer.setTimeline(timeline)

    for (let i = 0; i < RESULT_BACKDROP_PREROLL_STEPS; i++) {
      renderer.tick(1, RESULT_BACKDROP_PREROLL_DT, true)
    }
    for (let i = 0; i < RESULT_BACKDROP_SETTLE_STEPS; i++) {
      renderer.tick(1, 0, true)
    }

    return () => {
      renderer.destroy()
      rendererRef.current = null
    }
  }, [options.characterType, options.trackLength, participants, theme, timeline])

  const handleBackdropResize = useCallback((_app: Application, width: number, height: number) => {
    rendererRef.current?.resize(width, height)
  }, [])

  usePixiApp(backdropRef, {
    theme,
    onReady: handleBackdropReady,
    onResize: handleBackdropResize,
    deps: [theme, handleBackdropReady],
  })

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <div ref={backdropRef} className="absolute inset-0" />
      <div className="absolute inset-0 bg-black/40" />
      <div className={`absolute inset-0 bg-gradient-to-br ${theme.bgClass} opacity-35`} />
      <Confetti />

      <div
        className="absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full opacity-30 blur-3xl"
        style={{ backgroundColor: winner.colorHex }}
      />

      <div
        className={`relative z-10 flex h-full items-center justify-center p-4 transition-all duration-700 ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
        }`}
      >
        <div className="grid w-full max-w-[72rem] gap-3 lg:h-[42rem] lg:max-h-[78vh] lg:grid-cols-2">
          <section className="flex min-h-0 flex-col rounded-[1.8rem] border border-white/15 bg-black/42 p-4 shadow-2xl backdrop-blur-md lg:h-full">
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <div className="flex items-start justify-between gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/8 px-3 py-1 text-xs font-bold uppercase tracking-[0.3em] text-white/65">
                  <span>{theme.emoji}</span>
                  <span>{theme.name}</span>
                </div>
                <button
                  onClick={handleClose}
                  className="rounded-full border border-white/14 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 transition-all hover:bg-white/18 hover:text-white"
                >
                  ✕ 닫기
                </button>
              </div>

              <div className="mt-3 text-5xl">🏆</div>
              <div
                className="mt-2.5 text-3xl font-black drop-shadow-2xl md:text-4xl"
                style={{
                  color: winner.colorHex,
                  textShadow: `0 0 60px ${winner.colorHex}88, 0 4px 20px rgba(0,0,0,0.5)`,
                }}
              >
                {winner.name}
              </div>

              <p className="mt-2.5 text-lg font-black text-white md:text-xl">
                1등입니다. 당첨을 축하합니다.
              </p>
              <p className="mt-1 text-sm font-medium text-white/60">
                {participants.length}명 레이스에서 가장 먼저 결승선을 통과했습니다.
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="rounded-full border border-white/12 bg-white/8 px-3 py-1 text-sm font-semibold text-white/70">
                  {formatDistance(options.trackLength)}
                </span>
                <span className="rounded-full border border-white/12 bg-white/8 px-3 py-1 text-sm font-semibold text-white/70">
                  참가자 {participants.length}명
                </span>
              </div>

              <Podium entries={podiumEntries} characterType={options.characterType} />
            </div>

            <div className="mt-4 flex flex-shrink-0 flex-col gap-2.5 sm:flex-row">
              <button
                onClick={onRestart}
                className="flex-1 rounded-2xl bg-gradient-to-r from-yellow-400 to-orange-500 px-5 py-3 text-base font-black text-gray-900 shadow-lg shadow-orange-500/30 transition-all active:scale-95 hover:from-yellow-300 hover:to-orange-400"
              >
                🔄 다시하기
              </button>
              <button
                onClick={onEditParticipants}
                className="rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-base font-semibold text-white transition-all active:scale-95 hover:bg-white/20"
              >
                ↩️ 처음으로
              </button>
            </div>
          </section>

          <section className="flex min-h-0 flex-col rounded-[1.8rem] border border-white/15 bg-black/56 p-3.5 shadow-2xl backdrop-blur-md lg:h-full">
            <div className="mb-2.5">
              <div className="text-[10px] font-bold uppercase tracking-[0.35em] text-white/35">Final Ranking</div>
              <div className="text-lg font-black text-white">최종 순위</div>
            </div>

            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
              {ranked.map((entry) => {
                const isWinner = entry.rank === 1

                return (
                  <div
                    key={entry.participant.id}
                    className={`rounded-xl border px-3 py-2 ${
                      isWinner
                        ? 'border-white/20 bg-white/12'
                        : 'border-white/8 bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 flex-shrink-0 text-center text-sm font-black text-white/90">
                        {rankLabel(entry.rank)}
                      </div>
                      <div
                        className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                        style={{ backgroundColor: entry.participant.colorHex }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <div
                            className="min-w-0 truncate text-sm font-bold"
                            style={{ color: isWinner ? entry.participant.colorHex : 'rgba(255,255,255,0.92)' }}
                          >
                            {entry.participant.name}
                          </div>
                          <div className="flex-shrink-0 text-xs font-bold text-white/88">
                            {formatRaceTime(entry.timeSeconds)}
                          </div>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-white/45">
                          <span>{entry.rank === 1 ? '가장 먼저 결승 통과' : `1위와 +${entry.gapFromWinner.toFixed(2)}초`}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
