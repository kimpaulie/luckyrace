import { Container, Graphics, Text } from 'pixi.js'
import type { Theme } from '../themes'
import type { TrackLength } from '../types'

export const TRACK_PADDING_TOP = 96
export const TRACK_PADDING_BOTTOM = 30
export const FINISH_X_RATIO = 0.84

export class TrackRenderer extends Container {
  private bg: Graphics
  private skyDecor: Graphics
  private stadiumLights: Graphics
  private crowd: Graphics
  private rail: Graphics
  private track: Graphics
  private laneDetails: Graphics
  private laneLabels: Text[] = []
  private distanceLabels: Text[] = []
  private distanceMarkers: Graphics
  private finishLine: Graphics
  private finishText: Text
  private theme: Theme
  private laneCount: number
  private trackLength: TrackLength
  private worldWidth: number
  private screenHeight: number
  private _trackHeight: number

  constructor(theme: Theme, laneCount: number, trackLength: TrackLength, worldWidth: number, screenHeight: number) {
    super()
    this.theme = theme
    this.laneCount = laneCount
    this.trackLength = trackLength
    this.worldWidth = worldWidth
    this.screenHeight = screenHeight
    this._trackHeight = this.calculateTrackHeight()

    this.bg = new Graphics()
    this.skyDecor = new Graphics()
    this.stadiumLights = new Graphics()
    this.crowd = new Graphics()
    this.rail = new Graphics()
    this.track = new Graphics()
    this.laneDetails = new Graphics()
    this.distanceMarkers = new Graphics()
    this.finishLine = new Graphics()
    this.finishText = new Text({
      text: 'FINISH',
      style: { fontSize: 13, fill: this.theme.finishLineColor, fontWeight: 'bold' },
    })
    this.finishText.anchor.set(0.5, 1)

    for (let i = 0; i < laneCount; i++) {
      const label = new Text({
        text: String(i + 1),
        style: { fontSize: 11, fill: 0xffffff, fontWeight: 'bold' },
      })
      label.anchor.set(0.5, 0.5)
      label.alpha = 0.35
      this.laneLabels.push(label)
    }

    this.addChild(
      this.bg,
      this.skyDecor,
      this.stadiumLights,
      this.crowd,
      this.rail,
      this.track,
      this.laneDetails,
      this.distanceMarkers,
      this.finishLine,
      this.finishText
    )
    for (const l of this.laneLabels) this.addChild(l)
    this.render()
  }

  private calculateTrackHeight() {
    const available = this.screenHeight - TRACK_PADDING_TOP - TRACK_PADDING_BOTTOM
    return Math.max(18, Math.floor(available / this.laneCount))
  }

  private clearDistanceLabels() {
    for (const label of this.distanceLabels) this.removeChild(label)
    this.distanceLabels = []
  }

  get trackHeight(): number { return this._trackHeight }

  getTrackTop(): number { return TRACK_PADDING_TOP }

  getLaneY(laneIndex: number): number {
    return TRACK_PADDING_TOP + laneIndex * this._trackHeight + this._trackHeight / 2
  }

  getTotalTrackHeight(): number {
    return this.laneCount * this._trackHeight + TRACK_PADDING_TOP + TRACK_PADDING_BOTTOM
  }

  getFinishX(): number {
    return this.worldWidth * FINISH_X_RATIO
  }

  private render() {
    this.clearDistanceLabels()

    const totalH = this.screenHeight
    const trackEnd = TRACK_PADDING_TOP + this.laneCount * this._trackHeight
    const startX = 80
    const fx = this.getFinishX()
    const runWidth = fx - startX

    this.bg.clear()
    this.bg.rect(0, 0, this.worldWidth, totalH)
    this.bg.fill(this.theme.skyColor)
    this.bg.rect(0, TRACK_PADDING_TOP - 24, this.worldWidth, 24)
    this.bg.fill({ color: this.theme.groundColor, alpha: 0.55 })
    this.bg.rect(0, trackEnd, this.worldWidth, totalH - trackEnd)
    this.bg.fill({ color: this.theme.groundColor, alpha: 0.92 })

    this.skyDecor.clear()
    for (let i = 0; i < 3; i++) {
      const bandY = 10 + i * 22
      this.skyDecor.rect(0, bandY, this.worldWidth, 10)
      this.skyDecor.fill({ color: 0xffffff, alpha: 0.03 - i * 0.006 })
    }
    const beamCount = Math.max(4, Math.floor(this.worldWidth / 520))
    for (let i = 0; i < beamCount; i++) {
      const beamX = (i + 0.5) * (this.worldWidth / beamCount)
      this.skyDecor.moveTo(beamX - 80, 0)
      this.skyDecor.lineTo(beamX + 80, 0)
      this.skyDecor.lineTo(beamX + 18, TRACK_PADDING_TOP - 22)
      this.skyDecor.lineTo(beamX - 18, TRACK_PADDING_TOP - 22)
      this.skyDecor.closePath()
      this.skyDecor.fill({ color: this.theme.finishLineColor, alpha: 0.04 })
    }

    this.stadiumLights.clear()
    const lightCount = Math.max(4, Math.floor(this.worldWidth / 500))
    for (let i = 0; i <= lightCount; i++) {
      const x = (i / lightCount) * this.worldWidth
      this.stadiumLights.rect(x - 2, 10, 4, TRACK_PADDING_TOP - 36)
      this.stadiumLights.fill({ color: 0xc7d2fe, alpha: 0.3 })
      this.stadiumLights.rect(x - 24, 8, 48, 8)
      this.stadiumLights.fill({ color: 0xe5e7eb, alpha: 0.35 })
      this.stadiumLights.circle(x - 14, 16, 3)
      this.stadiumLights.fill({ color: 0xffffff, alpha: 0.18 })
      this.stadiumLights.circle(x, 16, 3)
      this.stadiumLights.fill({ color: 0xffffff, alpha: 0.18 })
      this.stadiumLights.circle(x + 14, 16, 3)
      this.stadiumLights.fill({ color: 0xffffff, alpha: 0.18 })
    }

    this.crowd.clear()
    const crowdY = TRACK_PADDING_TOP - 16
    const crowdCount = Math.ceil(this.worldWidth / 28)
    for (let c = 0; c < crowdCount; c++) {
      const x = c * 28 + 8
      const h = 10 + ((c * 7) % 8)
      this.crowd.rect(x, crowdY - h, 14, h)
      this.crowd.fill({ color: this.theme.laneLineColor, alpha: 0.08 + ((c * 3) % 5) * 0.02 })
      this.crowd.circle(x + 7, crowdY - h - 5, 5)
      this.crowd.fill({ color: this.theme.laneLineColor, alpha: 0.07 })
    }

    this.rail.clear()
    this.rail.rect(0, TRACK_PADDING_TOP - 8, this.worldWidth, 4)
    this.rail.fill({ color: 0xffffff, alpha: 0.14 })
    this.rail.rect(0, trackEnd + 4, this.worldWidth, 4)
    this.rail.fill({ color: 0xffffff, alpha: 0.14 })
    this.rail.moveTo(0, TRACK_PADDING_TOP - 2)
    this.rail.lineTo(this.worldWidth, TRACK_PADDING_TOP - 2)
    this.rail.stroke({ color: this.theme.finishLineColor, width: 1.5, alpha: 0.18 })
    this.rail.moveTo(0, trackEnd + 10)
    this.rail.lineTo(this.worldWidth, trackEnd + 10)
    this.rail.stroke({ color: this.theme.finishLineColor, width: 1.5, alpha: 0.14 })

    this.track.clear()
    for (let i = 0; i < this.laneCount; i++) {
      const y = TRACK_PADDING_TOP + i * this._trackHeight
      this.track.rect(0, y, this.worldWidth, this._trackHeight)
      this.track.fill(i % 2 === 0 ? this.theme.trackColor : this.theme.laneColor)

      if (i > 0) {
        this.track.moveTo(0, y)
        this.track.lineTo(this.worldWidth, y)
        this.track.stroke({ color: this.theme.laneLineColor, width: 1, alpha: 0.2 })
      }

      // 레인 번호 (왼쪽 여백에 표시)
      const laneLabel = this.laneLabels[i]
      if (laneLabel) {
        laneLabel.x = startX - 18
        laneLabel.y = y + this._trackHeight / 2
      }
    }

    this.track.moveTo(0, TRACK_PADDING_TOP)
    this.track.lineTo(this.worldWidth, TRACK_PADDING_TOP)
    this.track.stroke({ color: 0xffffff, width: 2, alpha: 0.35 })
    this.track.moveTo(0, trackEnd)
    this.track.lineTo(this.worldWidth, trackEnd)
    this.track.stroke({ color: 0xffffff, width: 2, alpha: 0.35 })

    this.track.moveTo(startX, TRACK_PADDING_TOP)
    this.track.lineTo(startX, trackEnd)
    this.track.stroke({ color: 0xffffff, width: 3, alpha: 0.85 })

    this.laneDetails.clear()
    const arrowSpacing = Math.max(190, Math.floor(runWidth / 5))
    for (let i = 0; i < this.laneCount; i++) {
      const laneY = this.getLaneY(i)
      for (let arrowX = startX + 110; arrowX < fx - 80; arrowX += arrowSpacing) {
        this.laneDetails.moveTo(arrowX - 12, laneY)
        this.laneDetails.lineTo(arrowX, laneY - 7)
        this.laneDetails.lineTo(arrowX + 12, laneY)
        this.laneDetails.stroke({ color: 0xffffff, width: 1.5, alpha: 0.1, cap: 'round', join: 'round' })

        this.laneDetails.moveTo(arrowX, laneY - 7)
        this.laneDetails.lineTo(arrowX + 12, laneY)
        this.laneDetails.lineTo(arrowX, laneY + 7)
        this.laneDetails.stroke({ color: 0xffffff, width: 1.5, alpha: 0.1, cap: 'round', join: 'round' })
      }
    }

    this.distanceMarkers.clear()
    const markerInterval = this.trackLength >= 1000 ? 250 : 100
    for (let meter = markerInterval; meter < this.trackLength; meter += markerInterval) {
      const mx = startX + runWidth * (meter / this.trackLength)
      this.distanceMarkers.moveTo(mx, TRACK_PADDING_TOP)
      this.distanceMarkers.lineTo(mx, trackEnd)
      this.distanceMarkers.stroke({ color: 0xffffff, width: 1, alpha: 0.09 })

      const label = new Text({
        text: meter >= 1000 ? `${meter / 1000}km` : `${meter}m`,
        style: {
          fontSize: 10,
          fill: 0xffffff,
          fontWeight: 'bold',
        },
      })
      label.anchor.set(0.5, 0.5)
      label.alpha = 0.42
      label.x = mx
      label.y = TRACK_PADDING_TOP - 12
      this.distanceLabels.push(label)
      this.addChild(label)
    }

    this.finishLine.clear()
    const checkSize = 10
    const trackHeight = this.laneCount * this._trackHeight
    const rowCount = Math.ceil(trackHeight / checkSize)
    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < 4; col++) {
        const isDark = (row + col) % 2 === 0
        this.finishLine.rect(
          fx - checkSize * 2 + col * checkSize,
          TRACK_PADDING_TOP + row * checkSize,
          checkSize,
          checkSize
        )
        this.finishLine.fill({ color: isDark ? 0x000000 : 0xffffff, alpha: 0.9 })
      }
    }
    this.finishLine.rect(fx - 22, TRACK_PADDING_TOP - 30, 4, 30)
    this.finishLine.fill({ color: this.theme.finishLineColor, alpha: 0.9 })
    this.finishLine.rect(fx + 18, TRACK_PADDING_TOP - 30, 4, 30)
    this.finishLine.fill({ color: this.theme.finishLineColor, alpha: 0.9 })
    this.finishLine.moveTo(fx - 22, TRACK_PADDING_TOP - 30)
    this.finishLine.lineTo(fx + 22, TRACK_PADDING_TOP - 30)
    this.finishLine.stroke({ color: this.theme.finishLineColor, width: 3, alpha: 0.9 })

    this.finishText.x = fx
    this.finishText.y = TRACK_PADDING_TOP - 34
    this.finishText.style.fill = this.theme.finishLineColor
  }

  updateTheme(theme: Theme) {
    this.theme = theme
    this.render()
  }

  resize(worldWidth: number, screenHeight: number) {
    this.worldWidth = worldWidth
    this.screenHeight = screenHeight
    this._trackHeight = this.calculateTrackHeight()
    this.render()
  }
}
