import type { CharacterType, Participant } from '../types'
import { withAlpha } from '../utils/color'
import { formatRaceTime } from '../utils/raceResults'

interface PodiumEntry {
  rank: number
  participant: Participant
  timeSeconds: number
}

interface Props {
  entries: PodiumEntry[]
  characterType: CharacterType
}

function BlobAvatar({ colorHex }: { colorHex: string }) {
  return (
    <div className="relative h-16 w-12">
      <div
        className="absolute bottom-2 left-1/2 h-10 w-10 -translate-x-1/2 rounded-[999px] border-2 border-white/30"
        style={{ backgroundColor: colorHex }}
      />
      <div className="absolute bottom-[2.2rem] left-[34%] h-2 w-2 rounded-full bg-white" />
      <div className="absolute bottom-[2.2rem] right-[34%] h-2 w-2 rounded-full bg-white" />
      <div className="absolute bottom-[2.2rem] left-[37%] h-1 w-1 rounded-full bg-slate-900" />
      <div className="absolute bottom-[2.2rem] right-[37%] h-1 w-1 rounded-full bg-slate-900" />
      <div className="absolute bottom-0 left-[34%] h-3 w-1.5 rounded-full bg-white/35" />
      <div className="absolute bottom-0 right-[34%] h-3 w-1.5 rounded-full bg-white/35" />
    </div>
  )
}

function StickmanAvatar({ colorHex }: { colorHex: string }) {
  return (
    <div className="relative h-16 w-12">
      <div
        className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white/25"
        style={{ backgroundColor: colorHex }}
      />
      <div
        className="absolute left-1/2 top-4 h-6 w-1 -translate-x-1/2 rounded-full"
        style={{ backgroundColor: colorHex }}
      />
      <div
        className="absolute left-[20%] top-6 h-1 w-7 rotate-[24deg] rounded-full"
        style={{ backgroundColor: colorHex }}
      />
      <div
        className="absolute left-[27%] top-[2.65rem] h-1 w-6 rotate-[125deg] rounded-full"
        style={{ backgroundColor: colorHex }}
      />
      <div
        className="absolute right-[27%] top-[2.65rem] h-1 w-6 rotate-[55deg] rounded-full"
        style={{ backgroundColor: colorHex }}
      />
    </div>
  )
}

function PodiumAvatar({ colorHex, characterType }: { colorHex: string; characterType: CharacterType }) {
  return characterType === 'stickman' ? <StickmanAvatar colorHex={colorHex} /> : <BlobAvatar colorHex={colorHex} />
}

export default function Podium({ entries, characterType }: Props) {
  const second = entries.find((entry) => entry.rank === 2)
  const first = entries.find((entry) => entry.rank === 1)
  const third = entries.find((entry) => entry.rank === 3)
  const displayEntries = [
    second ? { ...second, heightClass: 'h-16' } : null,
    first ? { ...first, heightClass: 'h-22' } : null,
    third ? { ...third, heightClass: 'h-14' } : null,
  ].filter(Boolean) as Array<PodiumEntry & { heightClass: string }>

  return (
    <div className="mt-4 rounded-[1.35rem] border border-white/12 bg-black/24 px-3 py-3">
      <div className="mb-2 flex items-end justify-between">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.35em] text-white/35">Podium</div>
          <div className="text-lg font-black text-white">시상대</div>
        </div>
        <div className="text-[11px] font-semibold text-white/45">TOP 3</div>
      </div>

      <div className="flex items-end justify-center gap-2 md:gap-3">
        {displayEntries.map((entry) => (
          <div key={entry.participant.id} className="flex w-[31%] max-w-28 flex-col items-center">
            <div className="mb-1.5 flex flex-col items-center">
              <PodiumAvatar colorHex={entry.participant.colorHex} characterType={characterType} />
              <div
                className="mt-1 rounded-full border px-2 py-0.5 text-[10px] font-bold text-white"
                style={{
                  backgroundColor: withAlpha(entry.participant.colorHex, '24'),
                  borderColor: withAlpha(entry.participant.colorHex, '66'),
                }}
              >
                {entry.participant.name}
              </div>
            </div>

            <div
              className={`flex w-full flex-col items-center justify-center rounded-t-[1rem] border border-white/15 px-2 py-1.5 ${entry.heightClass}`}
              style={{
                background: `linear-gradient(180deg, ${withAlpha(entry.participant.colorHex, '40')} 0%, rgba(255,255,255,0.08) 100%)`,
              }}
            >
              <div className="text-xl font-black text-white">{entry.rank}</div>
              <div className="mt-0.5 text-center text-[10px] font-semibold text-white/80">
                {formatRaceTime(entry.timeSeconds)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
