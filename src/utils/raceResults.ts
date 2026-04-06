import type { Participant, TrackLength } from '../types'
import type { RaceTimeline } from '../engine/types'
import { getStateAt } from '../engine/raceEngine'

export interface RecordReference {
  seconds: number
  label: string
  holder: string
  date: string
  note?: string
}

export interface RankedRaceResult {
  rank: number
  participant: Participant
  progress: number
  timeSeconds: number
  gapFromWinner: number
}

export const RECORD_REFERENCES: Record<TrackLength, RecordReference> = {
  100: {
    seconds: 9.58,
    label: '9.58초',
    holder: '우사인 볼트',
    date: '2009-08-16',
  },
  300: {
    seconds: 30.69,
    label: '30.69초',
    holder: '레칠레 테보고',
    date: '2024-02-17',
    note: '비표준 거리의 세계 최고기록 기준',
  },
  500: {
    seconds: 57.69,
    label: '57.69초',
    holder: '데이비드 루디샤',
    date: '2016-09-10',
    note: '비표준 거리의 세계기록급 기준',
  },
  1000: {
    seconds: 131.96,
    label: '2:11.96',
    holder: '노아 응게니',
    date: '1999-09-05',
  },
}

function hashSeed(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash >>> 0)
}

function seededFloat(seed: string, min: number, max: number) {
  const normalized = hashSeed(seed) / 0xffffffff
  return min + (max - min) * normalized
}

export function formatRaceTime(seconds: number) {
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60)
    const remainder = seconds - minutes * 60
    return `${minutes}:${remainder.toFixed(2).padStart(5, '0')}`
  }

  return `${seconds.toFixed(2)}초`
}

export function buildRankedRaceResults(
  participants: Participant[],
  timeline: RaceTimeline,
  trackLength: TrackLength
) {
  const reference = RECORD_REFERENCES[trackLength]
  const participantsById = new Map(participants.map((participant) => [participant.id, participant]))
  const orderedIds = timeline.finishOrder.length > 0
    ? timeline.finishOrder
    : participants.map((participant) => participant.id)
  const orderedByProgress = orderedIds
    .map((participantId) => {
      const participant = participantsById.get(participantId)
      if (!participant) return null
      const participantTimeline = timeline.timelines.find((entry) => entry.participantId === participant.id)
      const progress = participantTimeline ? getStateAt(participantTimeline, 1).progress : 0
      return { participant, progress }
    })
    .filter(Boolean) as Array<{ participant: Participant; progress: number }>

  const winnerOffset = seededFloat(
    `${orderedIds[0] ?? timeline.winnerId}:${trackLength}:winner`,
    -reference.seconds * 0.004,
    reference.seconds * 0.026
  )
  const winnerTime = Math.max(reference.seconds * 0.985, reference.seconds + winnerOffset)

  let previousTime = winnerTime

  return orderedByProgress.map(({ participant, progress }, index) => {
    if (index === 0) {
      return {
        rank: 1,
        participant,
        progress,
        timeSeconds: winnerTime,
        gapFromWinner: 0,
      }
    }

    const progressGap = Math.max(0.01, 1 - progress)
    const distanceGap = progressGap * reference.seconds * 0.92
    const placeGap = index * reference.seconds * 0.008
    const jitter = seededFloat(
      `${participant.id}:${trackLength}:${index}`,
      reference.seconds * 0.002,
      reference.seconds * 0.018
    )

    const timeSeconds = Math.max(previousTime + 0.04, winnerTime + distanceGap + placeGap + jitter)
    previousTime = timeSeconds

    return {
      rank: index + 1,
      participant,
      progress,
      timeSeconds,
      gapFromWinner: timeSeconds - winnerTime,
    }
  })
}
