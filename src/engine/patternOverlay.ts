import { random, randomInt, shuffle } from '../utils/random'
import { clamp, lerp, smoothNoise } from '../utils/math'
import type { PatternType } from './types'
import { swapCurves } from './curveGenerator'

interface CurveSet {
  [id: string]: number[]
}

/**
 * 패턴을 선택하고 곡선에 적용
 * recentPatterns: 최근 사용된 패턴들 (반복 방지)
 */
export function applyPatterns(
  curves: CurveSet,
  winnerId: string,
  participantIds: string[],
  recentPatterns: PatternType[] = [],
  duration = 12
): { curves: CurveSet; appliedPatterns: PatternType[] } {
  const allPatterns: PatternType[] = [
    'EARLY_LEAD_SWAP',
    'DROPOUT',
    'COMEBACK',
    'PACK_RACE',
    'WILD_CARD',
  ]

  // 최근 2개 패턴 제외 (반복 방지)
  const available = allPatterns.filter((p) => !recentPatterns.slice(-2).includes(p))
  const shuffled = shuffle(available)
  const durationFactor = clamp((duration - 10) / 50, 0, 1)

  // 거리/시간이 길수록 더 많은 변수
  const baseCount = durationFactor > 0.75 ? 3 : durationFactor > 0.2 ? 2 : 1
  const count = Math.min(
    shuffled.length,
    baseCount + (random() < durationFactor * 0.45 ? 1 : 0)
  )
  const chosen = shuffled.slice(0, count) as PatternType[]

  let result = { ...curves }

  for (const pattern of chosen) {
    result = applyPattern(result, pattern, winnerId, participantIds, duration)
  }

  return { curves: result, appliedPatterns: chosen }
}

function applyPattern(
  curves: CurveSet,
  pattern: PatternType,
  winnerId: string,
  ids: string[],
  duration = 12
): CurveSet {
  const result = { ...curves }
  const nonWinners = ids.filter((id) => id !== winnerId)
  const durationFactor = clamp((duration - 10) / 50, 0, 1)

  switch (pattern) {
    case 'EARLY_LEAD_SWAP': {
      // 초반(0~0.25)에 무작위 2명 교차
      if (nonWinners.length < 2) break
      const eventCount = durationFactor > 0.45 ? 2 : 1
      for (let event = 0; event < eventCount; event++) {
        const [a, b] = shuffle(nonWinners).slice(0, 2)
        const swapStart = 0.04 + event * 0.16 + random() * 0.08
        const swapEnd = swapStart + 0.09 + random() * (0.12 + durationFactor * 0.05)
        const [newA, newB] = swapCurves(result[a], result[b], swapStart, Math.min(0.82, swapEnd))
        result[a] = newA
        result[b] = newB
      }
      break
    }

    case 'DROPOUT': {
      // 1~2명 중반에 급감속
      const dropCount = Math.min(randomInt(1, 3), nonWinners.length)
      const droppers = shuffle(nonWinners).slice(0, dropCount)
      const n = result[droppers[0]].length

      for (const id of droppers) {
        const dropPoint = randomInt(Math.floor(n * 0.3), Math.floor(n * 0.55))
        const dropDuration = randomInt(3, 7 + Math.round(durationFactor * 3))
        for (let i = dropPoint; i < Math.min(dropPoint + dropDuration, n); i++) {
          const prev = result[id][i - 1] || 0
          result[id][i] = prev + (result[id][i] - prev) * (0.14 + durationFactor * 0.12)
        }
        // 이후 단조증가 재정렬
        for (let i = dropPoint; i < n; i++) {
          if (result[id][i] < result[id][i - 1]) {
            result[id][i] = result[id][i - 1]
          }
        }
      }
      break
    }

    case 'COMEBACK': {
      // 당첨자가 초반 꼴찌권에서 후반 역전
      const winnerCurve = result[winnerId]
      const n = winnerCurve.length
      const slowUntil = Math.floor(n * (0.42 + random() * (0.18 + durationFactor * 0.08)))

      // 초반 의도적으로 느리게
      for (let i = 1; i <= slowUntil; i++) {
        const t = i / slowUntil
        result[winnerId][i] = lerp(
          winnerCurve[i] * (0.42 + durationFactor * 0.12),
          winnerCurve[i],
          t * t
        )
      }
      // 후반 강력 가속 (최종값은 그대로 1.0)
      const slowFinal = result[winnerId][slowUntil]
      const targetFinal = 1.0
      for (let i = slowUntil + 1; i < n; i++) {
        const t = (i - slowUntil) / (n - slowUntil)
        const punch = Math.sin(t * Math.PI) * (0.02 + durationFactor * 0.03)
        result[winnerId][i] = lerp(slowFinal, targetFinal, t * t) + punch
      }
      for (let i = 1; i < n; i++) {
        if (result[winnerId][i] < result[winnerId][i - 1]) {
          result[winnerId][i] = result[winnerId][i - 1]
        }
      }
      break
    }

    case 'PACK_RACE': {
      // 전원이 비슷하게 달리도록 곡선들을 평균 방향으로 수렴
      const n = result[ids[0]].length
      for (let i = 0; i < n; i++) {
        const avg = ids.reduce((sum, id) => sum + result[id][i], 0) / ids.length
        for (const id of ids) {
          if (id === winnerId) continue
          const tension = i > n * 0.7 ? 0.35 : 0.55
          result[id][i] = lerp(result[id][i], avg, tension)
        }
      }
      // 단조증가 재정렬
      for (const id of nonWinners) {
        for (let i = 1; i < n; i++) {
          if (result[id][i] < result[id][i - 1]) {
            result[id][i] = result[id][i - 1]
          }
        }
      }
      break
    }

    case 'WILD_CARD': {
      // 임의의 1명이 중간에 기묘한 속도 변동
      const wildCount = Math.min(nonWinners.length, durationFactor > 0.55 ? 2 : 1)
      const wildOnes = shuffle(nonWinners).slice(0, wildCount)
      for (const wildOne of wildOnes) {
        const n = result[wildOne].length
        const start = randomInt(Math.floor(n * 0.18), Math.floor(n * 0.58))
        const end = Math.min(start + randomInt(4, 10 + Math.round(durationFactor * 4)), n - 1)

        for (let i = start; i < end; i++) {
          const wave = Math.sin((i - start) * (0.8 + durationFactor * 0.35)) * (0.02 + durationFactor * 0.012)
          const kick = i > (start + end) / 2 ? 0.004 + durationFactor * 0.006 : 0
          result[wildOne][i] = clamp(result[wildOne][i] + wave + kick, 0, 0.995)
        }
        // 단조증가 재정렬
        for (let i = 1; i < n; i++) {
          if (result[wildOne][i] < result[wildOne][i - 1]) {
            result[wildOne][i] = result[wildOne][i - 1]
          }
        }
      }
      break
    }
  }

  return result
}

/**
 * 마지막 20% 구간에서 상위권 수렴 (긴장감 극대화)
 * - 상위 2~3명을 결승선 앞에서 붙게 만듦
 * - 당첨자는 마지막 5%에서만 앞서감
 */
export function applyFinishTension(
  curves: CurveSet,
  winnerId: string,
  participantIds: string[],
  duration = 12
): CurveSet {
  const result = { ...curves }
  const n = result[winnerId].length
  const tensionStart = Math.floor(n * 0.8)
  const durationFactor = clamp((duration - 10) / 50, 0, 1)
  const lockStart = Math.floor(n * (0.9 - durationFactor * 0.05))

  // 마지막 구간에서 순위 정렬
  const finalProgress = participantIds.map((id) => ({
    id,
    val: result[id][n - 1],
  }))
  finalProgress.sort((a, b) => b.val - a.val)
  const top3 = finalProgress.slice(0, Math.min(3, finalProgress.length))

  // 상위권을 결승선 전 90% 지점에서 수렴
  for (const entry of top3) {
    if (entry.id === winnerId) continue
    const targetAt80 = 0.89 + random() * (0.05 + durationFactor * 0.02)
    const currentAt80 = result[entry.id][tensionStart]

    for (let i = tensionStart; i < n - 1; i++) {
      const t = (i - tensionStart) / (n - 1 - tensionStart)
      const target = lerp(currentAt80, targetAt80, t) + Math.sin(t * Math.PI) * (0.004 + durationFactor * 0.008)
      result[entry.id][i] = Math.max(result[entry.id][i - 1], target)
    }
    result[entry.id][n - 1] = clamp(result[entry.id][n - 1], 0, 0.98)
  }

  const winnerCurve = result[winnerId]
  for (let i = tensionStart; i < n; i++) {
    const t = (i - tensionStart) / Math.max(1, n - 1 - tensionStart)
    const kick = t * t * (0.02 + durationFactor * 0.03)
    winnerCurve[i] = clamp(Math.max(winnerCurve[i], (winnerCurve[i - 1] ?? winnerCurve[i]) + kick / n), 0, 1)
  }

  // 마지막 구간에서는 실제 우승자가 화면상으로도 분명히 선두가 되도록 잠금
  for (let i = Math.max(1, lockStart); i < n; i++) {
    const lockT = (i - lockStart) / Math.max(1, n - 1 - lockStart)
    const minGap = 0.003 + lockT * (0.012 + durationFactor * 0.01)
    let highestOther = 0

    for (const id of participantIds) {
      if (id === winnerId) continue
      highestOther = Math.max(highestOther, result[id][i])
    }

    winnerCurve[i] = clamp(
      Math.max(winnerCurve[i], highestOther + minGap, winnerCurve[i - 1] ?? winnerCurve[i]),
      0,
      1
    )

    for (const id of participantIds) {
      if (id === winnerId) continue
      const trailingCap = winnerCurve[i] - minGap * 0.6
      result[id][i] = Math.min(result[id][i], trailingCap)
      if (result[id][i] < result[id][i - 1]) {
        result[id][i] = result[id][i - 1]
      }
    }
  }

  return result
}

/**
 * Y축 이탈 값 생성 (레인 이탈)
 */
export function generateYOffsets(
  n: number,
  seed: number,
  isWildCard: boolean
): number[] {
  const offsets: number[] = []
  const amplitude = isWildCard ? 0.7 : 0.35

  for (let i = 0; i < n; i++) {
    const t = i / n
    const noise = smoothNoise(t * 4, seed)
    offsets.push(noise * amplitude)
  }
  return offsets
}
