import type { ParticleData, BalloonData } from './types'
import { PARTICLE_CONFIG } from '../config/gameConfig'

/** 颜色变亮 */
function lightenColor(hex: string, amount: number): string {
  const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + amount)
  const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + amount)
  const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + amount)
  return `rgb(${r},${g},${b})`
}

/** 粒子形状 */
type ParticleShape = 'circle' | 'rect' | 'star'

/** 扩展粒子数据（内部使用） */
interface RichParticle extends ParticleData {
  shape: ParticleShape
  rotation: number
  rotSpeed: number
}

/** 光环特效 */
export interface RingEffect {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
  color: string
}

/** 闪光特效 */
export interface FlashEffect {
  x: number
  y: number
  radius: number
  alpha: number
}

/** 从一个气球位置产生爆炸粒子 + 光环 + 闪光 */
export function spawnParticles(balloon: BalloonData): ParticleData[] {
  const particles: RichParticle[] = []
  const { count, minSpeed, maxSpeed, lifetime, minSize, maxSize } = PARTICLE_CONFIG

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = minSpeed + Math.random() * (maxSpeed - minSpeed)

    // 形状混合：60% 圆形，25% 矩形碎纸屑，15% 星形
    const shapeRoll = Math.random()
    let shape: ParticleShape = 'circle'
    if (shapeRoll > 0.6 && shapeRoll <= 0.85) shape = 'rect'
    else if (shapeRoll > 0.85) shape = 'star'

    // 颜色混合：70% 气球色，20% 浅色版，10% 金色/白色
    const colorRoll = Math.random()
    let pColor = balloon.color
    if (colorRoll > 0.7 && colorRoll <= 0.9) pColor = lightenColor(balloon.color, 60)
    else if (colorRoll > 0.9) pColor = Math.random() > 0.5 ? '#FFD93D' : '#FFFFFF'

    particles.push({
      x: balloon.x,
      y: balloon.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2, // 初始向上偏移
      size: minSize + Math.random() * (maxSize - minSize),
      color: pColor,
      alpha: 1,
      life: lifetime,
      maxLife: lifetime,
      shape,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.15,
    })
  }
  return particles
}

/** 创建光环特效 */
export function spawnRing(balloon: BalloonData): RingEffect {
  return {
    x: balloon.x,
    y: balloon.y,
    radius: 10,
    maxRadius: balloon.radius * 2,
    alpha: 0.7,
    color: balloon.color,
  }
}

/** 创建闪光特效 */
export function spawnFlash(balloon: BalloonData): FlashEffect {
  return {
    x: balloon.x,
    y: balloon.y,
    radius: 5,
    alpha: 1,
  }
}

/** 更新所有粒子，返回仍存活的粒子 */
export function updateParticles(particles: ParticleData[], dtMs: number): ParticleData[] {
  const alive: ParticleData[] = []
  for (const p of particles) {
    p.life -= dtMs
    if (p.life <= 0) continue

    p.x += p.vx
    p.y += p.vy
    p.vy += PARTICLE_CONFIG.gravity

    const progress = 1 - p.life / p.maxLife
    if (PARTICLE_CONFIG.fadeOut) p.alpha = 1 - progress
    if (PARTICLE_CONFIG.scaleDown) p.size *= 0.98

    // 更新旋转（碎纸屑效果）
    const rp = p as RichParticle
    if (rp.rotation !== undefined) {
      rp.rotation += rp.rotSpeed
    }

    alive.push(p)
  }
  return alive
}

/** 更新光环，返回是否仍存活 */
export function updateRing(ring: RingEffect): boolean {
  ring.radius += 2.5
  ring.alpha -= 0.025
  return ring.alpha > 0
}

/** 更新闪光，返回是否仍存活 */
export function updateFlash(flash: FlashEffect): boolean {
  flash.radius += 3
  flash.alpha -= 0.08
  return flash.alpha > 0
}

/** 绘制星形 */
function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 72 - 90) * Math.PI / 180
    const a2 = ((i * 72) + 36 - 90) * Math.PI / 180
    if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r)
    else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r)
    ctx.lineTo(Math.cos(a2) * r * 0.4, Math.sin(a2) * r * 0.4)
  }
  ctx.closePath()
  ctx.fill()
}

/** 绘制所有粒子 */
export function drawParticles(ctx: CanvasRenderingContext2D, particles: ParticleData[]) {
  for (const p of particles) {
    ctx.save()
    ctx.globalAlpha = p.alpha
    ctx.fillStyle = p.color
    ctx.translate(p.x, p.y)

    const rp = p as RichParticle
    if (rp.rotation !== undefined) {
      ctx.rotate(rp.rotation)
    }

    const shape = rp.shape || 'circle'
    if (shape === 'circle') {
      ctx.beginPath()
      ctx.arc(0, 0, p.size, 0, Math.PI * 2)
      ctx.fill()
    } else if (shape === 'rect') {
      // 碎纸屑：扁长矩形
      ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8)
    } else if (shape === 'star') {
      drawStar(ctx, p.size)
    }

    ctx.restore()
  }
  ctx.globalAlpha = 1
}

/** 绘制光环 */
export function drawRing(ctx: CanvasRenderingContext2D, ring: RingEffect) {
  ctx.save()
  ctx.globalAlpha = ring.alpha
  ctx.beginPath()
  ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2)
  ctx.strokeStyle = ring.color
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.restore()
}

/** 绘制闪光 */
export function drawFlash(ctx: CanvasRenderingContext2D, flash: FlashEffect) {
  ctx.save()
  ctx.globalAlpha = flash.alpha
  ctx.beginPath()
  ctx.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.fill()
  ctx.restore()
}
