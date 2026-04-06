import type { Participant } from '../types'
import type { RaceTimeline } from '../engine/types'
import { getStateAt } from '../engine/raceEngine'

interface Props {
  participants: Participant[]
  timeline: RaceTimeline
  currentT: number
}

export default function Scoreboard({ participants, timeline, currentT }: Props) {
  const ranked = participants
    .map((participant) => {
      const participantTimeline = timeline.timelines.find((entry) => entry.participantId === participant.id)
      const progress = participantTimeline ? getStateAt(participantTimeline, currentT).progress : 0
      return { participant, progress }
    })
    .sort((a, b) => b.progress - a.progress)

  return (
    <div className="absolute right-3 top-3 z-10 w-44 rounded-[1.25rem] border border-white/10 bg-black/72 px-2.5 py-2.5 shadow-2xl backdrop-blur-md">
      <div className="mb-2 rounded-full bg-white/8 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.28em] text-white/45">
        Live Rank
      </div>

      {ranked.slice(0, Math.min(8, ranked.length)).map((item, index) => (
        <div
          key={item.participant.id}
          className={`mb-1.5 rounded-xl px-2 py-1.5 last:mb-0 ${
            index === 0 ? 'bg-white/10' : 'bg-white/[0.04]'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-6 flex-shrink-0 text-center text-sm font-black text-white/80">
              {index === 0 ? '👑' : `${index + 1}`}
            </span>
            <div
              className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
              style={{ backgroundColor: item.participant.colorHex }}
            />
            <div
              className="min-w-0 flex-1 truncate text-xs font-semibold"
              style={{ color: index === 0 ? item.participant.colorHex : 'rgba(255,255,255,0.9)' }}
            >
              {item.participant.name}
            </div>
          </div>
        </div>
      ))}

      {ranked.length > 8 && (
        <div className="mt-1 text-center text-[10px] text-white/30">+{ranked.length - 8}명</div>
      )}
    </div>
  )
}
