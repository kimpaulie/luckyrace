import { useState, useMemo, useCallback } from 'react'
import type { Participant, GameOptions } from '../types'
import { DEFAULT_OPTIONS } from '../types'
import { CHARACTER_COLORS, THEMES } from '../themes'
import { withAlpha } from '../utils/color'
import OptionsPanel from '../components/OptionsPanel'

interface Props {
  onEnterStadium: (participants: Participant[], options: GameOptions) => void
  initialParticipants: Participant[]
  initialOptions: GameOptions
}

const SAMPLE_NAMES = '김민준, 이서연, 박지호, 최수아, 정도윤, 한예린, 오민서, 윤재원'

function parseNames(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map((n) => n.trim())
    .filter((n) => n.length > 0)
}

function buildParticipants(names: string[]): Participant[] {
  return names.map((name, i) => {
    const colorEntry = CHARACTER_COLORS[i % CHARACTER_COLORS.length]
    return {
      id: `p_${i}_${name}`,
      name,
      color: colorEntry.pixi,
      colorHex: colorEntry.css,
    }
  })
}

function chipStyle(colorHex: string) {
  return {
    backgroundColor: withAlpha(colorHex, '1f'),
    border: `1px solid ${withAlpha(colorHex, '70')}`,
  }
}

export default function InputScreen({ onEnterStadium, initialParticipants, initialOptions }: Props) {
  const [text, setText] = useState(
    initialParticipants.length > 0
      ? initialParticipants.map((p) => p.name).join('\n')
      : ''
  )
  const [options, setOptions] = useState<GameOptions>(initialOptions || DEFAULT_OPTIONS)
  const [showOptions, setShowOptions] = useState(false)
  const theme = THEMES[options.theme]

  const names = useMemo(() => parseNames(text), [text])
  const participants = useMemo(() => buildParticipants(names), [names])
  const canStart = names.length >= 2

  const handleLoadSample = useCallback(() => {
    setText(SAMPLE_NAMES)
  }, [])

  const handleStart = useCallback(() => {
    if (!canStart) return
    onEnterStadium(participants, options)
  }, [canStart, participants, options, onEnterStadium])

  return (
    <div className="w-full h-full bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col items-center justify-center p-4">
      {/* 옵션 팝업 모달 */}
      {showOptions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setShowOptions(false)}
        >
          <div
            className="w-full max-w-4xl bg-gray-900 border border-white/20 rounded-[2rem] px-5 py-5 shadow-2xl sm:px-7 sm:py-6 lg:px-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-black text-white">⚙️ 옵션 설정</h3>
              <button
                onClick={() => setShowOptions(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white/60 transition-all text-xl hover:bg-white/20 hover:text-white"
              >
                ✕
              </button>
            </div>
            <OptionsPanel options={options} onChange={setOptions} />
            <button
              onClick={() => setShowOptions(false)}
              className="mt-5 w-full rounded-2xl bg-white/10 py-3 text-sm font-semibold text-white transition-all hover:bg-white/20"
            >
              완료
            </button>
          </div>
        </div>
      )}
      <div className="w-full max-w-lg space-y-6">
        {/* 타이틀 */}
        <div className="text-center">
          <h1 className="mb-1 inline-flex items-center justify-center gap-3 text-5xl font-black text-white">
            <span>Lucky Race</span>
            <span aria-hidden="true">🏃</span>
          </h1>
          <p className="text-white/50 text-sm">달리는 추첨 — 끝까지 모르는 레이스</p>
        </div>

        {/* 이름 입력 */}
        <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-white/70">
              참가자 이름
            </label>
            <div className="flex items-center gap-3">
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                names.length >= 2 ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white/40'
              }`}>
                {names.length}명
              </span>
              <button
                onClick={handleLoadSample}
                className="text-xs text-white/40 hover:text-white/70 transition-colors"
              >
                샘플 불러오기
              </button>
            </div>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"쉼표 또는 줄바꿈으로 이름을 입력하세요\n예) 김민준, 이서연, 박지호"}
            className="w-full h-36 bg-white/5 border border-white/10 rounded-xl p-3 text-white placeholder-white/20 text-sm resize-none focus:outline-none focus:border-white/30 transition-colors"
          />

          {/* 참가자 칩 미리보기 */}
          {names.length > 0 && (
            <div className="mt-3 max-h-[10rem] overflow-y-auto pr-1">
              <div className="flex flex-wrap gap-1.5">
                {participants.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-white"
                    style={chipStyle(p.colorHex)}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: p.colorHex }}
                    />
                    <span>{p.name}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {names.length === 1 && (
            <p className="text-xs text-amber-400 mt-2">⚠️ 참가자가 최소 2명 이상이어야 합니다</p>
          )}
        </div>

        {/* 옵션 버튼 */}
        <button
          onClick={() => setShowOptions(true)}
            className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm font-medium text-white/60 transition-all hover:bg-white/10 hover:text-white sm:px-6"
        >
          <span>⚙️</span>
          <span className="text-left text-base font-semibold">옵션 설정</span>
          <span className="ml-auto truncate text-right text-xs text-white/40 sm:max-w-56">
            {theme.name} · {options.trackLength >= 1000 ? '1km' : `${options.trackLength}m`} · {options.characterType === 'blob' ? '젤리' : '졸라맨'}
          </span>
        </button>

        {/* 시작 버튼 */}
        <button
          onClick={handleStart}
          disabled={!canStart}
          className={`w-full py-4 rounded-2xl text-lg font-black transition-all ${
            canStart
              ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-gray-900 hover:from-yellow-300 hover:to-orange-400 shadow-lg shadow-orange-500/30 active:scale-95'
              : 'bg-white/10 text-white/30 cursor-not-allowed'
          }`}
        >
          {canStart ? `🏟️ 경기장 입장 (${names.length}명)` : '참가자를 2명 이상 입력하세요'}
        </button>
      </div>
    </div>
  )
}
