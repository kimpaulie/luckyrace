import { Container, Graphics } from 'pixi.js'

interface Particle {
  g: Graphics
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: number
  type: 'dust' | 'speedline'
}

const POOL_SIZE = 200

export class ParticleSystem extends Container {
  private pool: Particle[] = []
  private active: Particle[] = []

  constructor() {
    super()
    // 풀 초기화
    for (let i = 0; i < POOL_SIZE; i++) {
      const g = new Graphics()
      this.addChild(g)
      g.visible = false
      this.pool.push({
        g, x: 0, y: 0,
        vx: 0, vy: 0,
        life: 0, maxLife: 1,
        size: 4, color: 0xffffff,
        type: 'dust',
      })
    }
  }

  private acquire(): Particle | null {
    return this.pool.pop() ?? null
  }

  private release(p: Particle) {
    p.g.visible = false
    this.active = this.active.filter((a) => a !== p)
    this.pool.push(p)
  }

  spawnDust(x: number, y: number, color: number, speed: number) {
    const count = Math.floor(2 + speed * 3)
    for (let i = 0; i < count; i++) {
      const p = this.acquire()
      if (!p) return
      p.type = 'dust'
      p.x = x + (Math.random() - 0.5) * 10
      p.y = y
      p.vx = -0.5 - Math.random() * 1.5 - speed * 2
      p.vy = -(Math.random() * 1.5 + 0.5)
      p.maxLife = 0.4 + Math.random() * 0.4
      p.life = p.maxLife
      p.size = 2 + Math.random() * 3
      p.color = color

      p.g.clear()
      p.g.circle(0, 0, p.size)
      p.g.fill({ color: p.color, alpha: 0.7 })
      p.g.position.set(p.x, p.y)
      p.g.visible = true
      this.active.push(p)
    }
  }

  spawnSpeedLine(x: number, y: number, speed: number) {
    if (speed < 0.5) return
    const p = this.acquire()
    if (!p) return
    p.type = 'speedline'
    p.x = x
    p.y = y + (Math.random() - 0.5) * 20
    p.vx = -3 - speed * 4
    p.vy = 0
    p.maxLife = 0.15 + Math.random() * 0.1
    p.life = p.maxLife
    p.size = 20 + speed * 30
    p.color = 0xffffff

    p.g.clear()
    p.g.rect(0, -1, p.size, 2)
    p.g.fill({ color: p.color, alpha: 0.3 })
    p.g.position.set(p.x, p.y)
    p.g.visible = true
    this.active.push(p)
  }

  update(dt: number) {
    const toRelease: Particle[] = []

    for (const p of this.active) {
      p.life -= dt
      if (p.life <= 0) {
        toRelease.push(p)
        continue
      }

      p.x += p.vx
      p.y += p.vy
      if (p.type === 'dust') p.vy -= 0.03

      const alpha = p.life / p.maxLife
      p.g.alpha = alpha
      p.g.position.set(p.x, p.y)
    }

    for (const p of toRelease) {
      this.release(p)
    }
  }
}
