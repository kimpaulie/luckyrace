/** 공정한 랜덤 정수 [min, max) */
export function randomInt(min: number, max: number): number {
  const range = max - min;
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return min + (bytes[0] % range);
}

/** 공정한 랜덤 float [0, 1) */
export function random(): number {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return bytes[0] / (0xffffffff + 1);
}

/** 배열에서 랜덤 1개 선택 */
export function randomPick<T>(arr: T[]): T {
  return arr[randomInt(0, arr.length)];
}

/** 배열 shuffle (Fisher-Yates) */
export function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
