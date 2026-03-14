import type { BalloonData, BalloonState } from './types'
import { BALLOON_COLORS, BALLOON_CONFIG } from '../config/gameConfig'

let nextId = 0

/** 创建一个新气球 */
export function createBalloon(
  canvasWidth: number,
  canvasHeight: number,
  radius: number,
  text: string,
  speed: number,
): BalloonData {
  const padding = radius + 10
  return {
    id: nextId++,
    x: padding + Math.random() * (canvasWidth - padding * 2),
    y: canvasHeight + radius,
    radius,
    color: BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)],
    text,
    speed,
    driftPhase: Math.random() * Math.PI * 2,
    driftAmplitude: 15 + Math.random() * 20,
    swingAngle: 0,
    state: 'rising' as BalloonState,
    createdAt: performance.now(),
  }
}

/** 更新气球位置，返回是否出屏
 * @param offsetX 视区水平偏移（分屏模式下非零）
 */
export function updateBalloon(balloon: BalloonData, dt: number, canvasWidth: number, offsetX = 0): boolean {
  if (balloon.state !== 'rising') return false

  // 上升
  balloon.y -= balloon.speed * dt

  // 水平正弦漂移
  balloon.driftPhase += 0.8 * dt
  balloon.x += Math.sin(balloon.driftPhase) * balloon.driftAmplitude * 0.02

  // 水平边界约束（在视区范围内）
  const padding = balloon.radius + 5
  const minX = offsetX + padding
  const maxX = offsetX + canvasWidth - padding
  if (balloon.x < minX) balloon.x = minX
  if (balloon.x > maxX) balloon.x = maxX

  // 摇摆
  const maxSwing = (BALLOON_CONFIG.swingAngle * Math.PI) / 180
  balloon.swingAngle = Math.sin(performance.now() * BALLOON_CONFIG.swingSpeed) * maxSwing

  // 出屏检测
  return balloon.y + balloon.radius < -20
}
