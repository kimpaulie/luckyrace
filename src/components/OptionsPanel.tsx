import type { GameOptions, ThemeId, TrackLength, CharacterType } from '../types'
import { THEMES } from '../themes'

interface Props {
  options: GameOptions
  onChange: (options: GameOptions) => void
}

export default function OptionsPanel({ options, onChange }: Props) {
  const update = <K extends keyof GameOptions>(key: K, value: GameOptions[K]) =>
    onChange({ ...options, [key]: value })

  return (
    <div className="space-y-4 px-1 sm:px-2">
      {/* 테마 */}
      <div>
        <label className="mb-2 block text-sm font-medium text-white/60">테마</label>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {(Object.values(THEMES) as typeof THEMES[ThemeId][]).map((theme) => (
            <button
              key={theme.id}
              onClick={() => update('theme', theme.id)}
              className={`flex min-h-22 flex-col items-center justify-center gap-1.5 rounded-2xl border px-3 py-3 text-center text-xs transition-all ${
                options.theme === theme.id
                  ? 'border-white bg-white/20 text-white shadow-[0_0_0_2px_rgba(255,255,255,0.18)]'
                  : 'border-white/15 bg-white/[0.04] text-white/55 hover:bg-white/10'
              }`}
            >
              <span className="text-xl">{theme.emoji}</span>
              <span className="leading-snug">{theme.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 경기장 길이 */}
      <div>
        <label className="mb-2 block text-sm font-medium text-white/60">경기 거리</label>
        <div className="flex gap-2">
          {([100, 300, 500, 1000] as TrackLength[]).map((l) => (
            <button
              key={l}
              onClick={() => update('trackLength', l)}
              className={`flex-1 rounded-2xl border px-4 py-2.5 text-sm transition-all ${
                options.trackLength === l
                  ? 'border-white bg-white/20 text-white font-semibold'
                  : 'border-white/15 bg-white/[0.04] text-white/55 hover:bg-white/10'
              }`}
            >
              {l >= 1000 ? '1km' : `${l}m`}
            </button>
          ))}
        </div>
      </div>

      {/* 캐릭터 종류 */}
      <div>
        <label className="mb-2 block text-sm font-medium text-white/60">캐릭터</label>
        <div className="flex gap-2">
          {([
            { type: 'blob' as CharacterType, emoji: '🟡', label: '젤리' },
            { type: 'stickman' as CharacterType, emoji: '🏃', label: '졸라맨' },
          ]).map(({ type, emoji, label }) => (
            <button
              key={type}
              onClick={() => update('characterType', type)}
              className={`flex min-h-18 flex-1 items-center justify-center gap-3 rounded-2xl border px-4 py-3 text-sm transition-all ${
                options.characterType === type
                  ? 'border-white bg-white/20 text-white font-semibold'
                  : 'border-white/15 bg-white/[0.04] text-white/55 hover:bg-white/10'
              }`}
            >
              <span className="text-2xl">{emoji}</span>
              <span className="text-sm">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 사운드 */}
      <div>
        <label className="mb-2 block text-sm font-medium text-white/60">사운드</label>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => update('soundEnabled', true)}
            className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm transition-all ${
              options.soundEnabled
                ? 'border-white bg-white/20 text-white font-semibold'
                : 'border-white/15 bg-white/[0.04] text-white/55 hover:bg-white/10'
            }`}
          >
            <span>🔊</span>
            <span>사운드 ON</span>
          </button>
          <button
            onClick={() => update('soundEnabled', false)}
            className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-sm transition-all ${
              !options.soundEnabled
                ? 'border-white bg-white/20 text-white font-semibold'
                : 'border-white/15 bg-white/[0.04] text-white/55 hover:bg-white/10'
            }`}
          >
            <span>🔇</span>
            <span>사운드 OFF</span>
          </button>
        </div>
      </div>
    </div>
  )
}
