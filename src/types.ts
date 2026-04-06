import type { RaceTimeline } from './engine/types'

// 참가자
export interface Participant {
  id: string;
  name: string;
  color: number; // PixiJS hex color
  colorHex: string; // CSS hex string
}

// 게임 옵션
export type ThemeId = 'playground' | 'stadium' | 'grass' | 'fantasy' | 'night';
export type TrackLength = 100 | 300 | 500 | 1000;
export type CharacterType = 'blob' | 'stickman';

export interface GameOptions {
  theme: ThemeId;
  trackLength: TrackLength;
  soundEnabled: boolean;
  characterType: CharacterType;
}

export const DEFAULT_OPTIONS: GameOptions = {
  theme: 'stadium',
  trackLength: 300,
  soundEnabled: true,
  characterType: 'blob',
};

// 앱 화면 상태
export type Screen = 'INPUT' | 'PREP' | 'RESULT';

export interface AppState {
  screen: Screen;
  participants: Participant[];
  options: GameOptions;
  winnerId: string | null;
  timeline: RaceTimeline | null;
}

export type AppAction =
  | { type: 'GO_TO_PREP'; participants: Participant[]; options: GameOptions }
  | { type: 'UPDATE_PREP_OPTIONS'; options: GameOptions }
  | { type: 'START_RACE'; winnerId: string; timeline: RaceTimeline }
  | { type: 'RACE_FINISHED' }
  | { type: 'RESTART' }
  | { type: 'EDIT_PARTICIPANTS' };
