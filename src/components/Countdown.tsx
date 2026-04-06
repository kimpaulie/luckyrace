import { useState, useEffect } from 'react'
import { SoundManager } from '../audio/soundManager'

interface Props {
  onDone: () => void
  soundEnabled?: boolean
}

const STEPS = ['READY', 'SET', 'GO!']
const STEP_DURATION = 800 // ms

export default function Countdown({ onDone, soundEnabled = true }: Props) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (step >= STEPS.length) {
      onDone()
      return
    }
    // 사운드 재생
    if (soundEnabled) {
      SoundManager.enabled = true
      SoundManager.unlock()
      if (step === 0) SoundManager.playReady()
      else if (step === 1) SoundManager.playSet()
      else SoundManager.playGo()
    }
    const timer = setTimeout(() => setStep((s) => s + 1), STEP_DURATION)
    return () => clearTimeout(timer)
  }, [step, onDone, soundEnabled])

  if (step >= STEPS.length) return null

  const label = STEPS[step]
  const isGo = label === 'GO!'

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
      <div
        key={step}
        className={`text-6xl font-black tracking-wider px-8 py-4 rounded-2xl
          ${isGo
            ? 'text-green-300 bg-green-900/80 scale-110'
            : 'text-yellow-300 bg-gray-900/80'
          }
          animate-bounce
        `}
        style={{
          animation: 'countdown-pop 0.3s ease-out',
          textShadow: isGo ? '0 0 30px #4ade80' : '0 0 20px #fde047',
        }}
      >
        {label}
      </div>
      <style>{`
        @keyframes countdown-pop {
          from { transform: scale(0.5); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  )
}
