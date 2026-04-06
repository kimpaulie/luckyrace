import { Container, Graphics, Text } from 'pixi.js'
import { lerp } from '../utils/math'

const BODY_RADIUS = 20
const EYE_OFFSET_X = 6
const EYE_OFFSET_Y = -4
const EYE_RADIUS = 4
const PUPIL_RADIUS = 2
const LEG_LENGTH = 14
const ARM_LENGTH = 12

export class BlobCharacter extends Container {
  private halo: Graphics
  private body: Graphics
  private leftEye: Graphics
  private rightEye: Graphics
  private leftLeg: Graphics
  private rightLeg: Graphics
  private leftArm: Graphics
  private rightArm: Graphics
  private nameLabel: Text
  private rankLabel: Text

  private color: number
  private animTime = 0
  private targetX = 0
  private targetY = 0
  private currentSpeed = 0
  private _rank = 0
  private motionPhase: number
  private motionTempo: number
  private motionSwing: number

  constructor(name: string, color: number, motionSeed = 0) {
    super()
    this.color = color
    this.motionPhase = motionSeed * 4.17
    this.motionTempo = 7.3 + ((Math.sin(motionSeed * 1.91) + 1) * 0.75)
    this.motionSwing = 0.45 + ((Math.sin(motionSeed * 3.27) + 1) * 0.11)

    this.halo = new Graphics()
    this.body = new Graphics()
    this.leftEye = new Graphics()
    this.rightEye = new Graphics()
    this.leftLeg = new Graphics()
    this.rightLeg = new Graphics()
    this.leftArm = new Graphics()
    this.rightArm = new Graphics()

    this.nameLabel = new Text({
      text: name.length > 6 ? name.slice(0, 5) + '…' : name,
      style: {
        fontSize: 11,
        fill: 0xffffff,
        fontWeight: 'bold',
        dropShadow: { color: 0x000000, blur: 3, distance: 1, alpha: 0.8 },
      },
    })
    this.nameLabel.anchor.set(0.5, 1)
    this.nameLabel.y = -BODY_RADIUS - 2

    this.rankLabel = new Text({
      text: '',
      style: {
        fontSize: 12,
        fill: 0xffd700,
        fontWeight: 'bold',
        dropShadow: { color: 0x000000, blur: 4, distance: 1, alpha: 0.9 },
      },
    })
    this.rankLabel.anchor.set(1, 0.5)
    this.rankLabel.x = -BODY_RADIUS - 12
    this.rankLabel.y = -2
    this.rankLabel.visible = false

    this.addChild(this.halo)
    this.addChild(this.leftLeg, this.rightLeg, this.leftArm, this.rightArm)
    this.addChild(this.body)
    this.addChild(this.leftEye, this.rightEye)
    this.addChild(this.nameLabel, this.rankLabel)

    this.draw(0)
  }

  setRank(rank: number) {
    this._rank = rank
    const label = rank === 1 ? '👑' : rank >= 2 && rank <= 3 ? `${rank}위` : ''
    this.rankLabel.text = label
    this.rankLabel.visible = label.length > 0
  }

  update(dt: number, speed: number, isFinished: boolean) {
    if (!isFinished) {
      this.animTime += dt * (0.8 + speed * 3)
    }
    this.currentSpeed = lerp(this.currentSpeed, speed, 0.15)
    if (!isFinished) this.scale.set(1)
    this.draw(this.animTime)
  }

  private draw(animTime: number) {
    const phaseTime = animTime + this.motionPhase
    const s = this.currentSpeed
    const squashX = 1 + s * 0.3   // 속도 높으면 가로로 납작
    const squashY = 1 - s * 0.15
    const lean = s * 0.25          // 앞으로 기울기 (라디안)

    this.halo.clear()
    this.halo.ellipse(0, 1, BODY_RADIUS * squashX + 8, BODY_RADIUS * squashY + 8)
    this.halo.fill({ color: 0x05070d, alpha: 0.28 })
    this.halo.ellipse(0, 1, BODY_RADIUS * squashX + 8, BODY_RADIUS * squashY + 8)
    this.halo.stroke({ color: 0xffffff, width: 1.5, alpha: 0.12 })

    // Body (squash & stretch)
    this.body.clear()
    this.body.ellipse(0, 0, BODY_RADIUS * squashX, BODY_RADIUS * squashY)
    this.body.fill(this.color)
    this.body.ellipse(0, 0, BODY_RADIUS * squashX, BODY_RADIUS * squashY)
    this.body.stroke({ color: 0xffffff, width: 2, alpha: 0.4 })

    // Eyes
    this.drawEye(this.leftEye, -EYE_OFFSET_X * squashX, EYE_OFFSET_Y * squashY, phaseTime)
    this.drawEye(this.rightEye, EYE_OFFSET_X * squashX, EYE_OFFSET_Y * squashY, phaseTime)

    // Legs (달리기 사이클)
    const legSwing = Math.sin(phaseTime * this.motionTempo) * this.motionSwing
    this.drawLimb(this.leftLeg, lean, legSwing, true)
    this.drawLimb(this.rightLeg, lean, -legSwing, true)

    // Arms (반대 방향)
    this.drawLimb(this.leftArm, lean, -legSwing * 0.7, false)
    this.drawLimb(this.rightArm, lean, legSwing * 0.7, false)
  }

  private drawEye(g: Graphics, ox: number, oy: number, animTime: number) {
    g.clear()
    // 흰 눈
    g.circle(ox, oy, EYE_RADIUS)
    g.fill(0xffffff)
    // 동공 (달리는 방향으로 약간 치우침)
    const pupilX = ox + 1.5
    const pupilY = oy + Math.sin(animTime * 2.2) * 0.5
    g.circle(pupilX, pupilY, PUPIL_RADIUS)
    g.fill(0x222222)
  }

  private drawLimb(g: Graphics, lean: number, swing: number, isLeg: boolean) {
    g.clear()
    const len = isLeg ? LEG_LENGTH : ARM_LENGTH
    const startY = isLeg ? BODY_RADIUS * 0.8 : BODY_RADIUS * 0.1
    const endX = Math.sin(swing + lean) * len
    const endY = startY + Math.cos(swing) * len
    g.moveTo(0, startY)
    g.lineTo(endX, endY)
    g.stroke({ color: this.color, width: 5, cap: 'round' })
    g.stroke({ color: 0xffffff, width: 2, alpha: 0.3, cap: 'round' })
  }

  // 결승선 통과 시 점프 애니메이션
  celebrate(t: number, baseY: number) {
    this.y = baseY - 4
    this.scale.set(1.01)
  }
}
