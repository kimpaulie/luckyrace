export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

export const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export const easeIn = (t: number) => t * t * t;

/** 3점 베지어 곡선 값 */
export function bezier3(t: number, p0: number, p1: number, p2: number): number {
  const mt = 1 - t;
  return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
}

/** 단순 노이즈 (sin 기반 pseudo-perlin) */
export function noise(x: number, seed: number): number {
  const n = Math.sin(x * 127.1 + seed * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** 부드러운 노이즈 (여러 octave 합산) */
export function smoothNoise(x: number, seed: number): number {
  const v1 = noise(Math.floor(x), seed);
  const v2 = noise(Math.floor(x) + 1, seed);
  const t = x - Math.floor(x);
  return lerp(v1, v2, easeInOut(t)) * 2 - 1; // [-1, 1]
}
