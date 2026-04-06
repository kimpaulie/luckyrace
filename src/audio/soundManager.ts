/**
 * 사운드 매니저 - Web Audio API로 간단한 효과음 생성
 * (외부 파일 불필요, 절차적 생성)
 */

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext()
  }
  return audioCtx
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainValue = 0.3,
  fadeOut = true
) {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.type = type
  osc.frequency.setValueAtTime(frequency, ctx.currentTime)

  gain.gain.setValueAtTime(gainValue, ctx.currentTime)
  if (fadeOut) {
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  }

  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + duration)
}

export const SoundManager = {
  enabled: true,

  unlock() {
    // 모바일 AudioContext 잠금 해제
    if (audioCtx?.state === 'suspended') {
      audioCtx.resume()
    }
  },

  playReady() {
    if (!this.enabled) return
    playTone(440, 0.15, 'square', 0.2)
  },

  playSet() {
    if (!this.enabled) return
    playTone(550, 0.15, 'square', 0.2)
  },

  playGo() {
    if (!this.enabled) return
    // 짧은 팡파레
    const ctx = getCtx()
    const t = ctx.currentTime
    const notes = [660, 880, 1100]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sawtooth'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.25, t + i * 0.08)
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.2)
      osc.start(t + i * 0.08)
      osc.stop(t + i * 0.08 + 0.2)
    })
  },

  playFinish() {
    if (!this.enabled) return
    const ctx = getCtx()
    const t = ctx.currentTime
    // 짧은 빠른 음계 상승
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'triangle'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.3, t + i * 0.1)
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.3)
      osc.start(t + i * 0.1)
      osc.stop(t + i * 0.1 + 0.3)
    })
  },

  playCrowd() {
    if (!this.enabled) return
    // 환호성 근사 (노이즈 버스트)
    const ctx = getCtx()
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.max(0, 1 - i / data.length)
    }
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1200
    filter.Q.value = 0.5
    source.buffer = buffer
    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    gain.gain.value = 0.4
    source.start()
  },
}
