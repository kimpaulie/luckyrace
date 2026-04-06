import { Application, Container } from 'pixi.js'
import type { Participant, CharacterType, TrackLength } from '../types'
import type { Theme } from '../themes'
import type { RaceTimeline } from '../engine/types'
import { getStateAt, getRankAt } from '../engine/raceEngine'
import { clamp, easeOut } from '../utils/math'
import { TrackRenderer } from './TrackRenderer'
import { BlobCharacter } from './BlobCharacter'
import { StickmanCharacter } from './StickmanCharacter'
import { ParticleSystem } from './ParticleSystem'
import { CameraController } from './CameraController'

const WORLD_WIDTH_PER_METER = 3.1
const WORLD_EDGE_PADDING = 480
const MIN_WORLD_WIDTH = 2400
const MAX_VISIBLE_LANES = 10

export class RaceRenderer {
  private app: Application
  private viewport: Container
  private track!: TrackRenderer
  private characters: Map<string, BlobCharacter | StickmanCharacter> = new Map()
  private characterType: CharacterType
  private particles!: ParticleSystem
  private camera!: CameraController
  private theme: Theme
  private participants: Participant[]
  private trackLength: TrackLength
  private timeline: RaceTimeline | null = null
  private celebrateTime = 0
  private winnerId = ''
  private finishProgress: Map<string, number> = new Map()
  private finishRanks: Map<string, number> = new Map()
  private characterScale = 1
  private currentWorldWidth = MIN_WORLD_WIDTH
  private lastT = 0
  private lastFinished = false

  constructor(
    app: Application,
    theme: Theme,
    participants: Participant[],
    characterType: CharacterType = 'blob',
    trackLength: TrackLength = 300
  ) {
    this.app = app
    this.theme = theme
    this.participants = participants
    this.characterType = characterType
    this.trackLength = trackLength

    this.viewport = new Container()
    this.app.stage.addChild(this.viewport)

    this.init()
  }

  private get worldWidth(): number {
    return this.currentWorldWidth
  }

  private get screenWidth(): number {
    return this.app.screen.width
  }

  private get screenHeight(): number {
    return this.app.screen.height
  }

  private get visibleLaneCount(): number {
    return Math.min(this.participants.length, MAX_VISIBLE_LANES)
  }

  private getLanePlacement(participantIndex: number) {
    const visibleLaneCount = this.visibleLaneCount
    const laneIndex = participantIndex % visibleLaneCount
    const stackIndex = Math.floor(participantIndex / visibleLaneCount)
    const stackCount = Math.ceil((this.participants.length - laneIndex) / visibleLaneCount)
    const stackCenter = stackCount > 1 ? stackIndex - (stackCount - 1) / 2 : 0
    const maxVerticalSpan = Math.min(this.track.trackHeight * 0.42, 22)
    const maxHorizontalSpan = Math.min(this.track.trackHeight * 0.5, 32)
    const verticalSpread = stackCount > 1
      ? Math.max(1.1, maxVerticalSpan / (stackCount - 1))
      : 0
    const horizontalSpread = stackCount > 1
      ? Math.max(1.4, maxHorizontalSpan / (stackCount - 1))
      : 0

    const stackDepth = Math.abs(stackCenter)

    return {
      laneIndex,
      // 같은 레인 겹침은 "깊이"처럼 보여야지 실제로 더 앞서 달리는 것처럼 보이면 안 된다.
      stackOffsetX: -stackDepth * horizontalSpread,
      stackOffsetY: stackCenter * verticalSpread,
      stackCount,
    }
  }

  private clampCharacterY(y: number) {
    const trackTop = this.track.getTrackTop()
    const trackBottom = trackTop + this.visibleLaneCount * this.track.trackHeight
    const topInset = this.characterType === 'stickman'
      ? Math.max(34, 62 * this.characterScale)
      : Math.max(24, 46 * this.characterScale)
    const bottomInset = this.characterType === 'stickman'
      ? Math.max(34, 60 * this.characterScale)
      : Math.max(24, 38 * this.characterScale)
    return clamp(y, trackTop + topInset, trackBottom - bottomInset)
  }

  private computeWorldWidth(screenWidth = this.app.screen.width) {
    return Math.max(
      MIN_WORLD_WIDTH,
      screenWidth * 2.2,
      this.trackLength * WORLD_WIDTH_PER_METER + WORLD_EDGE_PADDING
    )
  }

  private init() {
    this.viewport.removeChildren()
    this.currentWorldWidth = this.computeWorldWidth()

    this.track = new TrackRenderer(
      this.theme,
      this.visibleLaneCount,
      this.trackLength,
      this.worldWidth,
      this.screenHeight
    )
    this.viewport.addChild(this.track)

    this.particles = new ParticleSystem()
    this.viewport.addChild(this.particles)

    this.characters.clear()
    for (let i = 0; i < this.participants.length; i++) {
      const p = this.participants[i]
      const motionSeed = (i + 1) * 0.731 + p.name.length * 0.173
      const char = this.characterType === 'stickman'
        ? new StickmanCharacter(p.name, p.color, motionSeed)
        : new BlobCharacter(p.name, p.color, motionSeed)
      const placement = this.getLanePlacement(i)
      char.x = 80
      char.y = this.track.getLaneY(placement.laneIndex) + placement.stackOffsetY
      this.characters.set(p.id, char)
      this.viewport.addChild(char)
    }

    this.updateCharacterScale()

    this.camera = new CameraController(this.viewport, this.screenWidth, this.worldWidth)
    this.camera.reset()
  }

  private updateCharacterScale() {
    const overlapLayers = Math.ceil(this.participants.length / this.visibleLaneCount)
    const overlapScale = clamp(1 - (overlapLayers - 1) * 0.12, 0.72, 1)
    const scale = clamp(this.track.trackHeight / 60, 0.38, 1) * overlapScale
    this.characterScale = scale
    for (const [, char] of this.characters) {
      char.scale.set(scale)
    }
  }

  setTimeline(timeline: RaceTimeline) {
    this.timeline = timeline
    const orderedIds = timeline.finishOrder.length > 0
      ? timeline.finishOrder
      : timeline.timelines
        .map((entry) => ({
          id: entry.participantId,
          progress: getStateAt(entry, 1).progress,
        }))
        .sort((a, b) => b.progress - a.progress)
        .map((entry) => entry.id)

    this.finishProgress = new Map(
      timeline.timelines.map((entry) => [entry.participantId, getStateAt(entry, 1).progress])
    )
    this.finishRanks = new Map(orderedIds.map((entry, index) => [entry, index + 1]))
    this.winnerId = orderedIds[0] ?? timeline.winnerId
    this.celebrateTime = 0
    this.lastT = 0
    this.lastFinished = false
  }

  updateTheme(theme: Theme) {
    this.theme = theme
    this.track.updateTheme(theme)
  }

  tick(t: number, dt: number, isFinished: boolean) {
    if (!this.timeline) return
    this.lastT = t
    this.lastFinished = isFinished

    const { timelines } = this.timeline
    const finishX = this.track.getFinishX()

    let leaderProgress = 0
    let leaderWorldX = 80
    let leaderSpeed = 0
    let winnerBaseY = 0

    for (const tl of timelines) {
      const char = this.characters.get(tl.participantId)
      if (!char) continue

      const state = getStateAt(tl, t)
      const liveRank = getRankAt(timelines, tl.participantId, t)
      const finishRank = this.finishRanks.get(tl.participantId) ?? liveRank

      const worldX = this.camera.progressToWorldX(state.progress, finishX)
      const laneIdx = this.participants.findIndex((p) => p.id === tl.participantId)
      const placement = this.getLanePlacement(laneIdx)
      const baseY = this.track.getLaneY(placement.laneIndex) + placement.stackOffsetY
      const yOffset = state.yOffset * this.track.trackHeight * 0.35
      const isWinner = tl.participantId === this.winnerId

      char.x = worldX + placement.stackOffsetX
      char.y = this.clampCharacterY(baseY + yOffset)
      char.setRank(isFinished ? finishRank : liveRank)
      char.update(dt, state.speed, isFinished && isWinner)

      if (isWinner) winnerBaseY = baseY

      if (!isFinished && state.speed > 0.1) {
        this.particles.spawnDust(worldX + placement.stackOffsetX - 20, baseY + 15, this.theme.trackColor, state.speed)
        if (state.speed > 0.5) {
          this.particles.spawnSpeedLine(worldX + placement.stackOffsetX - 25, baseY + yOffset, state.speed)
        }
      }

      if (state.progress > leaderProgress) {
        leaderProgress = state.progress
        leaderWorldX = worldX
        leaderSpeed = state.speed
      }
    }

    if (isFinished) {
      this.celebrateTime += dt
    } else {
      this.celebrateTime = 0
    }

    if (isFinished) {
      for (const tl of timelines) {
        if (tl.participantId === this.winnerId) continue

        const char = this.characters.get(tl.participantId)
        if (!char) continue

        const laneIdx = this.participants.findIndex((p) => p.id === tl.participantId)
        const placement = this.getLanePlacement(laneIdx)
        const baseY = this.track.getLaneY(placement.laneIndex) + placement.stackOffsetY
        const baseProgress = this.finishProgress.get(tl.participantId) ?? getStateAt(tl, 1).progress
        const finishRank = this.finishRanks.get(tl.participantId) ?? 2
        const gap = Math.max(0.01, 1 - baseProgress)
        const delay = 0.08 + (finishRank - 2) * 0.06 + gap * 0.6
        const runDuration = 0.55 + gap * 1.35
        const localT = clamp((this.celebrateTime - delay) / runDuration, 0, 1)
        const catchup = easeOut(localT)
        const overshoot = 8 + Math.max(0, 3 - finishRank) * 4
        const progress = baseProgress + gap * catchup

        char.x = this.camera.progressToWorldX(progress, finishX) + placement.stackOffsetX + overshoot * catchup
        char.y = this.clampCharacterY(baseY)
        char.alpha = 0.5 + (1 - localT) * 0.35
        char.update(dt, 0.28 + gap * 0.6 * (1 - localT), false)
      }

      const winner = this.characters.get(this.winnerId)
      if (winner) {
        const finishBurst = easeOut(Math.min(this.celebrateTime / 0.92, 1))
        const closeupT = clamp((this.celebrateTime - 0.04) / 0.72, 0, 1)
        winner.x = finishX + 58 + finishBurst * 108
        winner.celebrate(this.celebrateTime, this.clampCharacterY(winnerBaseY))
        winner.alpha = 1
        this.viewport.setChildIndex(winner, this.viewport.children.length - 1)
        this.camera.focusOnWinner(winner.x, closeupT)
      }
    } else {
      for (const [, char] of this.characters) {
        char.alpha = 1
      }
      this.camera.zoomForFinish(leaderProgress)
      this.camera.followLeader(leaderWorldX)
      if (leaderSpeed > 0.8) this.camera.shake(2)
    }
    this.camera.update(dt)

    this.particles.update(dt)
  }

  tickIdle(dt: number) {
    this.camera.reset()
    const t = Date.now() * 0.001
    let i = 0
    for (const [, char] of this.characters) {
      const phase = i * 1.45
      const warmup = Math.sin(t * 2.6 + phase)
      const jump = Math.max(0, warmup) ** 2 * 12
      const sway = Math.sin(t * 1.8 + phase * 0.7) * 4
      const jog = Math.sin(t * 4.1 + phase) * 1.8
      const placement = this.getLanePlacement(i)
      const laneY = this.track.getLaneY(placement.laneIndex) + placement.stackOffsetY
      char.x = 80 + placement.stackOffsetX + sway + jog
      char.y = this.clampCharacterY(laneY - jump)
      char.setRank(0)
      char.update(dt, 0.08 + Math.abs(warmup) * 0.18, false)
      i++
    }
    this.particles.update(dt)
  }

  resize(width: number, height: number) {
    this.currentWorldWidth = this.computeWorldWidth(width)
    this.track.resize(this.worldWidth, height)
    this.updateCharacterScale()
    this.camera.resize(width, this.worldWidth)
    if (this.timeline) {
      this.tick(this.lastT, 0, this.lastFinished)
      return
    }

    for (let i = 0; i < this.participants.length; i++) {
      const char = this.characters.get(this.participants[i].id)
      if (char) {
        const placement = this.getLanePlacement(i)
        char.x = 80
        char.y = this.clampCharacterY(this.track.getLaneY(placement.laneIndex) + placement.stackOffsetY)
      }
    }
    this.camera.reset()
  }

  destroy() {
    this.app.stage.removeChild(this.viewport)
    this.viewport.destroy({ children: true })
  }
}
