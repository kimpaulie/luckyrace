import { Container, Graphics, Text } from 'pixi.js'
import { lerp } from '../utils/math'

const HEAD_RADIUS = 10
const BODY_LENGTH = 22
const LEG_LENGTH = 18
const ARM_LENGTH = 14

export class StickmanCharacter extends Container {
  private halo: Graphics
  private head: Graphics
  private body: Graphics
  private leftLeg: Graphics
  private rightLeg: Graphics
  private leftArm: Graphics
  private rightArm: Graphics
  private joints: Graphics
  private nameLabel: Text
  private rankLabel: Text

  private color: number
  private animTime = 0
  private currentSpeed = 0
  private motionPhase: number
  private motionTempo: number
  private motionSwing: number

  constructor(name: string, color: number, motionSeed = 0) {
    super()
    this.color = color
    this.motionPhase = motionSeed * 3.91
    this.motionTempo = 7.4 + ((Math.sin(motionSeed * 2.41) + 1) * 0.7)
    this.motionSwing = 0.54 + ((Math.sin(motionSeed * 4.07) + 1) * 0.12)

    this.halo = new Graphics()
    this.head = new Graphics()
    this.body = new Graphics()
    this.leftLeg = new Graphics()
    this.rightLeg = new Graphics()
    this.leftArm = new Graphics()
    this.rightArm = new Graphics()
    this.joints = new Graphics()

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
    this.nameLabel.y = -HEAD_RADIUS - BODY_LENGTH - 2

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
    this.rankLabel.x = -HEAD_RADIUS - 18
    this.rankLabel.y = -HEAD_RADIUS + 2
    this.rankLabel.visible = false

    this.addChild(this.halo)
    this.addChild(this.leftLeg, this.rightLeg, this.leftArm, this.rightArm)
    this.addChild(this.body, this.head, this.joints)
    this.addChild(this.nameLabel, this.rankLabel)

    this.draw(0)
  }

  setRank(rank: number) {
    const label = rank === 1 ? '👑' : rank >= 2 && rank <= 3 ? `${rank}위` : ''
    this.rankLabel.text = label
    this.rankLabel.visible = label.length > 0
  }

  update(dt: number, speed: number, isFinished: boolean) {
    if (!isFinished) {
      this.animTime += dt * (1 + speed * 4)
    }
    this.currentSpeed = lerp(this.currentSpeed, speed, 0.15)
    if (!isFinished) this.scale.set(1)
    this.draw(this.animTime)
  }

  private draw(animTime: number) {
    const phaseTime = animTime + this.motionPhase
    const s = this.currentSpeed
    const lean = s * 0.3   // 앞으로 기울기

    // 기준점: y=0 이 캐릭터 중심 (몸통 중앙)
    const topY = -(BODY_LENGTH / 2)      // 몸통 위 = 머리 붙는 곳
    const botY = BODY_LENGTH / 2         // 몸통 아래 = 다리 시작

    this.halo.clear()
    this.halo.circle(0, topY - HEAD_RADIUS, HEAD_RADIUS + 7)
    this.halo.fill({ color: 0x05070d, alpha: 0.25 })
    this.halo.moveTo(0, topY)
    this.halo.lineTo(0, botY)
    this.halo.stroke({ color: 0x05070d, width: 10, cap: 'round' })

    // 머리
    this.head.clear()
    this.head.circle(0, topY - HEAD_RADIUS, HEAD_RADIUS)
    this.head.fill(this.color)
    this.head.circle(0, topY - HEAD_RADIUS, HEAD_RADIUS)
    this.head.stroke({ color: 0xffffff, width: 2, alpha: 0.4 })
    this.head.circle(-3, topY - HEAD_RADIUS - 1, 1.8)
    this.head.fill(0xffffff)
    this.head.circle(3, topY - HEAD_RADIUS - 1, 1.8)
    this.head.fill(0xffffff)
    this.head.circle(-3, topY - HEAD_RADIUS - 1, 0.7)
    this.head.fill(0x1f2937)
    this.head.circle(3, topY - HEAD_RADIUS - 1, 0.7)
    this.head.fill(0x1f2937)

    // 몸통
    this.body.clear()
    this.body.moveTo(0, topY)
    this.body.lineTo(0, botY)
    this.body.stroke({ color: this.color, width: 4, cap: 'round' })
    this.body.stroke({ color: 0xffffff, width: 1.5, alpha: 0.3, cap: 'round' })

    // 다리 (달리기 사이클)
    const legSwing = Math.sin(phaseTime * this.motionTempo) * this.motionSwing
    const leftLeg = this.drawLimb(this.leftLeg, botY, lean, legSwing, LEG_LENGTH, true)
    const rightLeg = this.drawLimb(this.rightLeg, botY, lean, -legSwing, LEG_LENGTH, true)

    // 팔 (반대 방향)
    const armY = topY + (BODY_LENGTH * 0.35)
    const leftArm = this.drawLimb(this.leftArm, armY, lean, -legSwing * 0.6, ARM_LENGTH, false)
    const rightArm = this.drawLimb(this.rightArm, armY, lean, legSwing * 0.6, ARM_LENGTH, false)

    this.joints.clear()
    const jointColor = { color: 0xffffff, alpha: 0.18 }
    this.joints.circle(0, armY, 3)
    this.joints.fill(jointColor)
    this.joints.circle(0, botY, 3)
    this.joints.fill(jointColor)
    this.joints.circle(leftArm.midX, leftArm.midY, 2.5)
    this.joints.fill(jointColor)
    this.joints.circle(rightArm.midX, rightArm.midY, 2.5)
    this.joints.fill(jointColor)
    this.joints.circle(leftLeg.midX, leftLeg.midY, 2.8)
    this.joints.fill(jointColor)
    this.joints.circle(rightLeg.midX, rightLeg.midY, 2.8)
    this.joints.fill(jointColor)
  }

  private drawLimb(g: Graphics, startY: number, lean: number, swing: number, len: number, isLeg: boolean) {
    g.clear()
    const endX = Math.sin(swing + lean) * len
    const endY = startY + Math.cos(swing) * len
    const bend = (isLeg ? 0.3 : 0.24) * len
    const midX = endX * 0.52 + Math.cos(swing + lean) * bend
    const midY = startY + (endY - startY) * 0.52 - Math.sin(swing + lean) * bend * 0.45

    this.halo.moveTo(0, startY)
    this.halo.lineTo(midX, midY)
    this.halo.lineTo(endX, endY)
    this.halo.stroke({ color: 0x05070d, width: isLeg ? 8 : 7, cap: 'round', join: 'round' })

    g.moveTo(0, startY)
    g.lineTo(midX, midY)
    g.lineTo(endX, endY)
    g.stroke({ color: this.color, width: 4, cap: 'round' })
    g.stroke({ color: 0xffffff, width: 1.5, alpha: 0.3, cap: 'round', join: 'round' })

    return { midX, midY, endX, endY }
  }

  celebrate(t: number, baseY: number) {
    this.y = baseY - 4
    this.scale.set(1.01)
  }
}
