import { random } from '../utils/random'
import { interpolateProgress, generateProgressCurve } from './curveGenerator'
import { applyPatterns, applyFinishTension, generateYOffsets } from './patternOverlay'
import type { RaceConfig, RaceTimeline, ParticipantTimeline, ParticipantKeyframe } from './types'

const KEYFRAME_COUNT = 60 // 렌더링용 키프레임 수

function buildFinishOrder(
  timelines: ParticipantTimeline[],
  participantIds: string[],
  preferredWinnerId: string
) {
  const participantIndex = new Map(participantIds.map((id, index) => [id, index]))

  return [...timelines]
    .map((timeline) => ({
      id: timeline.participantId,
      progress: getStateAt(timeline, 1).progress,
    }))
    .sort((a, b) => {
      const progressDiff = b.progress - a.progress
      if (Math.abs(progressDiff) > 1e-6) return progressDiff
      if (a.id === preferredWinnerId) return -1
      if (b.id === preferredWinnerId) return 1
      return (participantIndex.get(a.id) ?? 0) - (participantIndex.get(b.id) ?? 0)
    })
    .map((entry) => entry.id)
}

export function generateRaceTimeline(config: RaceConfig): RaceTimeline {
  const { participantIds, winnerId, duration, recentPatterns = [] } = config

  // 1. 참가자별 진행 곡선 생성
  const rawCurves: Record<string, number[]> = {}
  for (let i = 0; i < participantIds.length; i++) {
    const id = participantIds[i]
    const isWinner = id === winnerId
    rawCurves[id] = generateProgressCurve(isWinner, i * 7.3 + random() * 100, duration)
  }

  // 2. 패턴 오버레이 적용
  const { curves: patternedCurves, appliedPatterns } = applyPatterns(
    rawCurves,
    winnerId,
    participantIds,
    recentPatterns,
    duration
  )

  // 3. 결승선 긴장감 적용
  const finalCurves = applyFinishTension(patternedCurves, winnerId, participantIds, duration)

  // 4. 키프레임 생성
  const timelines: ParticipantTimeline[] = participantIds.map((id, pidx) => {
    const curve = finalCurves[id]
    const isWildCard = appliedPatterns.includes('WILD_CARD')
    const yOffsets = generateYOffsets(KEYFRAME_COUNT + 1, pidx * 13.7 + 42, isWildCard)

    const keyframes: ParticipantKeyframe[] = []

    for (let i = 0; i <= KEYFRAME_COUNT; i++) {
      const t = i / KEYFRAME_COUNT
      const progress = interpolateProgress(curve, t)
      const prevProgress = i > 0 ? interpolateProgress(curve, (i - 1) / KEYFRAME_COUNT) : 0
      const speed = (progress - prevProgress) * KEYFRAME_COUNT // 정규화 속도

      keyframes.push({
        t,
        progress,
        yOffset: yOffsets[i],
        speed,
      })
    }

    return {
      participantId: id,
      keyframes,
      isWinner: id === winnerId,
    }
  })

  const finishOrder = buildFinishOrder(timelines, participantIds, winnerId)

  return {
    duration,
    timelines,
    winnerId: finishOrder[0] ?? winnerId,
    finishOrder,
    patterns: appliedPatterns,
  }
}

/**
 * 특정 시점 t에서 참가자의 상태를 보간하여 반환
 */
export function getStateAt(
  timeline: ParticipantTimeline,
  t: number
): ParticipantKeyframe {
  const kf = timeline.keyframes
  const n = kf.length - 1
  const idx = t * n
  const lo = Math.floor(idx)
  const hi = Math.min(lo + 1, n)
  const frac = idx - lo

  return {
    t,
    progress: kf[lo].progress + (kf[hi].progress - kf[lo].progress) * frac,
    yOffset: kf[lo].yOffset + (kf[hi].yOffset - kf[lo].yOffset) * frac,
    speed: kf[lo].speed + (kf[hi].speed - kf[lo].speed) * frac,
  }
}

/**
 * t 시점의 순위 계산 (1-indexed)
 */
export function getRankAt(
  timelines: ParticipantTimeline[],
  participantId: string,
  t: number
): number {
  const progresses = timelines.map((tl) => ({
    id: tl.participantId,
    progress: getStateAt(tl, t).progress,
  }))
  progresses.sort((a, b) => b.progress - a.progress)
  return progresses.findIndex((p) => p.id === participantId) + 1
}
