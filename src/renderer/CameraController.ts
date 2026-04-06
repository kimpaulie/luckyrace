import { Container } from 'pixi.js'
import { lerp, clamp } from '../utils/math'

export class CameraController {
  private viewport: Container
  private targetX = 0
  private currentX = 0
  private screenWidth: number
  private worldWidth: number
  private shakeAmount = 0
  private shakeDecay = 0.9
  private zoomLevel = 1
  private targetZoom = 1

  constructor(viewport: Container, screenWidth: number, worldWidth: number) {
    this.viewport = viewport
    this.screenWidth = screenWidth
    this.worldWidth = worldWidth
  }

  private getMaxCameraX(zoom: number) {
    return Math.max(0, this.worldWidth - this.screenWidth / zoom)
  }

  private clampCameraX(x: number, zoom: number) {
    return clamp(x, 0, this.getMaxCameraX(zoom))
  }

  /** 선두 캐릭터를 화면 중앙 왼쪽에 오도록 카메라 이동 */
  followLeader(leaderWorldX: number) {
    const visibleWorldWidth = this.screenWidth / this.targetZoom
    this.targetX = this.clampCameraX(leaderWorldX - visibleWorldWidth * 0.38, this.targetZoom)
  }

  /** 결승선 근처에서 줌인 */
  zoomForFinish(leaderProgress: number) {
    if (leaderProgress > 0.85) {
      const t = (leaderProgress - 0.85) / 0.15
      this.targetZoom = lerp(1, 1.35, t)
      this.targetX = this.clampCameraX(this.targetX, this.targetZoom)
      return
    }
    this.targetZoom = 1
  }

  /** 우승자 클로즈업 — 결승 후 우승자 위치로 카메라 이동 + 줌 */
  focusOnWinner(winnerWorldX: number, intensity = 1) {
    const focusT = clamp(intensity, 0, 1)
    const zoom = lerp(1.4, 2.18, focusT)
    const desiredX = this.clampCameraX(winnerWorldX - this.screenWidth / (2 * zoom), zoom)
    this.targetZoom = zoom
    this.targetX = focusT > 0.82
      ? desiredX
      : lerp(this.targetX, desiredX, 0.28 + focusT * 0.44)
  }

  /** 흔들기 효과 */
  shake(intensity: number) {
    this.shakeAmount = Math.max(this.shakeAmount, intensity)
  }

  reset() {
    this.targetX = 0
    this.currentX = 0
    this.zoomLevel = 1
    this.targetZoom = 1
    this.viewport.scale.set(1)
    this.viewport.x = 0
    this.viewport.y = 0
  }

  update(dt: number) {
    // 부드러운 카메라 이동
    const focusBoost = this.targetZoom > 1.05 ? clamp((this.targetZoom - 1) / 1.2, 0, 1) : 0
    this.currentX = lerp(this.currentX, this.targetX, 0.08 + focusBoost * 0.12)
    this.zoomLevel = lerp(this.zoomLevel, this.targetZoom, 0.05 + focusBoost * 0.08)

    // 쉐이크 감쇠
    this.shakeAmount *= this.shakeDecay

    const shakeX = (Math.random() - 0.5) * this.shakeAmount
    const shakeY = (Math.random() - 0.5) * this.shakeAmount * 0.5

    // 뷰포트 적용 (스케일 기준점을 화면 중심으로)
    this.viewport.scale.set(this.zoomLevel)
    this.viewport.x = -this.currentX * this.zoomLevel + shakeX
    this.viewport.y = shakeY
  }

  progressToWorldX(progress: number, finishX?: number): number {
    const fx = finishX ?? this.worldWidth * 0.9
    const startX = 80
    return startX + progress * (fx - startX)
  }

  resize(screenWidth: number, worldWidth: number) {
    this.screenWidth = screenWidth
    this.worldWidth = worldWidth
    this.targetX = this.clampCameraX(this.targetX, this.targetZoom)
    this.currentX = this.clampCameraX(this.currentX, this.zoomLevel)
  }
}
