import type { TrackLength } from '../types'

export const RACE_DURATION_BY_TRACK: Record<TrackLength, number> = {
  100: 10,
  300: 20,
  500: 35,
  1000: 60,
}

export function getRaceDuration(trackLength: TrackLength) {
  return RACE_DURATION_BY_TRACK[trackLength]
}
