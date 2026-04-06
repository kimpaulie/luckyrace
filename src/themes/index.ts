import type { ThemeId } from '../types';

export interface Theme {
  id: ThemeId;
  name: string;
  emoji: string;
  // 트랙
  trackColor: number;
  laneColor: number;
  laneLineColor: number;
  // 배경
  skyColor: number;
  groundColor: number;
  // 결승선
  finishLineColor: number;
  // UI
  bgClass: string;
  titleClass: string;
}

export const THEMES: Record<ThemeId, Theme> = {
  playground: {
    id: 'playground',
    name: '학교 운동장',
    emoji: '🏫',
    trackColor: 0xc4a265,
    laneColor: 0xb8955a,
    laneLineColor: 0xffffff,
    skyColor: 0x87ceeb,
    groundColor: 0x8b7355,
    finishLineColor: 0xffffff,
    bgClass: 'from-sky-300 to-amber-200',
    titleClass: 'text-amber-800',
  },
  stadium: {
    id: 'stadium',
    name: '올림픽 경기장',
    emoji: '🏟️',
    trackColor: 0xd2411a,
    laneColor: 0xc03a17,
    laneLineColor: 0xffffff,
    skyColor: 0x1a1a2e,
    groundColor: 0x333355,
    finishLineColor: 0xffd700,
    bgClass: 'from-red-900 to-gray-900',
    titleClass: 'text-yellow-300',
  },
  grass: {
    id: 'grass',
    name: '초록 잔디 필드',
    emoji: '🌿',
    trackColor: 0x5a9e3a,
    laneColor: 0x4e8f31,
    laneLineColor: 0xffffff,
    skyColor: 0xb7d9f5,
    groundColor: 0x3d7a25,
    finishLineColor: 0xffffff,
    bgClass: 'from-green-300 to-sky-200',
    titleClass: 'text-green-900',
  },
  fantasy: {
    id: 'fantasy',
    name: '판타지 왕국',
    emoji: '✨',
    trackColor: 0x6a0dad,
    laneColor: 0x5a0099,
    laneLineColor: 0xe040fb,
    skyColor: 0x0d0d2b,
    groundColor: 0x1a0040,
    finishLineColor: 0xe040fb,
    bgClass: 'from-purple-900 to-indigo-950',
    titleClass: 'text-purple-300',
  },
  night: {
    id: 'night',
    name: '야간 스타디움',
    emoji: '🌙',
    trackColor: 0x2d2d44,
    laneColor: 0x252540,
    laneLineColor: 0xffa500,
    skyColor: 0x050510,
    groundColor: 0x1a1a2e,
    finishLineColor: 0xffa500,
    bgClass: 'from-gray-950 to-blue-950',
    titleClass: 'text-orange-400',
  },
};

export const CHARACTER_COLORS: { pixi: number; css: string }[] = [
  { pixi: 0xff6b6b, css: '#ff6b6b' },
  { pixi: 0x4ecdc4, css: '#4ecdc4' },
  { pixi: 0xffe66d, css: '#ffe66d' },
  { pixi: 0x6bcb77, css: '#6bcb77' },
  { pixi: 0x4d96ff, css: '#4d96ff' },
  { pixi: 0xff9a3c, css: '#ff9a3c' },
  { pixi: 0xf72585, css: '#f72585' },
  { pixi: 0x7209b7, css: '#7209b7' },
  { pixi: 0x00b4d8, css: '#00b4d8' },
  { pixi: 0x80b918, css: '#80b918' },
  { pixi: 0xff499e, css: '#ff499e' },
  { pixi: 0x06d6a0, css: '#06d6a0' },
];
