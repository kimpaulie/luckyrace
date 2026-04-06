import { random } from '../utils/random'
import { clamp, lerp } from '../utils/math'

const KEYFRAME_COUNT = 48 // 긴 레이스에서 더 잦은 교차를 만들기 위해 포인트를 늘림

/**
 * 참가자별 단조증가 progress 곡선 생성
 * - 당첨자: 1.0에 정확히 도달
 * - 나머지: 0.85 ~ 0.99 범위 최종값
 */
export function generateProgressCurve(
  isWinner: boolean,
  seed: number,
  duration: number
): number[] {
  const durationFactor = clamp((duration - 10) / 50, 0, 1)
  const finalProgress = isWinner
    ? 1.0
    : 0.78 + random() * (0.17 + durationFactor * 0.04)
  const segmentCount = 4 + Math.round(durationFactor * 3)
  const volatility = (isWinner ? 0.12 : 0.16) + durationFactor * 0.14
  const surgeCount = 2 + Math.round(durationFactor * 3)
  const segmentTempo = Array.from({ length: segmentCount }, (_, index) => {
    const base = isWinner
      ? 0.62 + random() * 0.34
      : 0.48 + random() * 0.44
    const lateBias = isWinner && index >= segmentCount - 2 ? 0.12 + durationFactor * 0.15 : 0
    return base + lateBias
  })
  const surges = Array.from({ length: surgeCount }, (_, index) => ({
    center: 0.14 + (index / Math.max(1, surgeCount - 1)) * 0.72 + (random() - 0.5) * 0.08,
    width: 0.05 + random() * 0.05,
    amount: (0.08 + random() * 0.12) * (isWinner ? 1.05 : 1) * (1 + durationFactor * 0.55),
  }))

  const points: number[] = new Array(KEYFRAME_COUNT + 1)
  points[0] = 0

  for (let i = 1; i <= KEYFRAME_COUNT; i++) {
    const t = i / KEYFRAME_COUNT
    const segmentIdx = Math.min(segmentCount - 1, Math.floor(t * segmentCount))
    const baseTempo = segmentTempo[segmentIdx]
    const ripple = Math.sin(t * (7 + durationFactor * 7) * Math.PI + seed * 2.7) * volatility * 0.22
    const wobble = Math.cos(t * (15 + durationFactor * 6) * Math.PI + seed * 1.3) * volatility * 0.16
    const surgeBoost = surges.reduce((sum, surge) => {
      const distance = (t - surge.center) / surge.width
      return sum + Math.exp(-(distance * distance)) * surge.amount
    }, 0)
    const winnerKick = isWinner ? Math.max(0, t - 0.68) * (0.24 + durationFactor * 0.18) : 0
    const fadeOut = !isWinner ? Math.max(0, t - 0.78) * (0.1 + durationFactor * 0.2) : 0
    const rawStep = (baseTempo + surgeBoost + winnerKick - fadeOut) / KEYFRAME_COUNT
    const step = Math.max(0.0026, rawStep * (1 + ripple + wobble))

    points[i] = clamp(points[i - 1] + step, 0, 1)
  }

  // 최종값 스케일링 (단조증가 유지하면서 목표값에 맞춤)
  const rawFinal = points[KEYFRAME_COUNT]
  if (rawFinal > 0) {
    for (let i = 1; i <= KEYFRAME_COUNT; i++) {
      points[i] = (points[i] / rawFinal) * finalProgress
    }
  }

  return enforceMonotonic(points)
}

/**
 * 두 곡선 사이를 부드럽게 교차시킴 (추월 효과)
 */
export function swapCurves(
  a: number[],
  b: number[],
  swapStart: number, // 0~1
  swapEnd: number
): [number[], number[]] {
  const newA = [...a]
  const newB = [...b]
  const n = a.length

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    if (t >= swapStart && t <= swapEnd) {
      const localT = (t - swapStart) / (swapEnd - swapStart)
      const blend = localT < 0.5
        ? 2 * localT * localT
        : -1 + (4 - 2 * localT) * localT // easeInOut
      newA[i] = lerp(a[i], b[i], blend)
      newB[i] = lerp(b[i], a[i], blend)
    } else if (t > swapEnd) {
      // 교차 완료: 값 유지 (단조증가를 위해 보정)
      newA[i] = a[i]
      newB[i] = b[i]
    }
  }

  // 교차 후 단조증가 보정
  return [enforceMonotonic(newA), enforceMonotonic(newB)]
}

/** 단조증가 보장 */
function enforceMonotonic(curve: number[]): number[] {
  const result = [...curve]
  for (let i = 1; i < result.length; i++) {
    if (result[i] < result[i - 1]) {
      result[i] = result[i - 1]
    }
  }
  return result
}

/** t 시점의 progress 보간 */
export function interpolateProgress(curve: number[], t: number): number {
  const n = curve.length - 1
  const idx = t * n
  const lo = Math.floor(idx)
  const hi = Math.min(lo + 1, n)
  const frac = idx - lo
  return lerp(curve[lo], curve[hi], frac)
}
