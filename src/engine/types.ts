/** 특정 시점의 참가자 상태 */
export interface ParticipantKeyframe {
  t: number;       // 시간 [0, 1]
  progress: number; // 트랙 진행률 [0, 1]
  yOffset: number;  // 레인 기준 y 이탈 [-1, 1]
  speed: number;    // 현재 속도 (시각 효과용)
}

/** 참가자별 타임라인 */
export interface ParticipantTimeline {
  participantId: string;
  keyframes: ParticipantKeyframe[];
  isWinner: boolean;
}

/** 전체 레이스 타임라인 */
export interface RaceTimeline {
  duration: number;           // 실제 레이스 시간 (초)
  timelines: ParticipantTimeline[];
  winnerId: string;
  finishOrder: string[];
  patterns: PatternType[];    // 이번 레이스에 사용된 패턴들
}

export type PatternType =
  | 'EARLY_LEAD_SWAP'   // A: 초반 선두 교체
  | 'DROPOUT'           // B: 낙오 발생
  | 'COMEBACK'          // C: 역전 드라마
  | 'PACK_RACE'         // D: 집단 혼전
  | 'WILD_CARD'         // E: 돌발 행동

/** 레이스 생성 파라미터 */
export interface RaceConfig {
  participantIds: string[];
  winnerId: string;
  duration: number;
  recentPatterns?: PatternType[];
}
