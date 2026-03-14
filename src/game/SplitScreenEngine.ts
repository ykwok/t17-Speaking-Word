/**
 * 分屏游戏引擎 - 支持独立模式（双区域）和抢答模式（全屏共享）
 */

import type { BalloonData, ParticleData } from './types'
import { createBalloon, updateBalloon } from './Balloon'
import { drawBalloon } from './BalloonRenderer'
import { spawnParticles, updateParticles, drawParticles } from './ParticleSystem'
import { drawBackground } from './Background'
import type { DifficultyParams } from '../config/difficultyConfig'
import type { PlayerId } from '../speech/VoiceprintEngine'
import type { BattleMode } from '../store/battleStore'

/** 渲染视区 */
interface Viewport {
  x: number
  y: number
  width: number
  height: number
}

export interface BattleEngineCallbacks {
  onBalloonEscaped: (balloon: BalloonData, owner: PlayerId | 'shared') => void
  onBalloonPopped: (balloon: BalloonData, owner: PlayerId | 'shared') => void
}

export class SplitScreenEngine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private difficulty: DifficultyParams
  private callbacks: BattleEngineCallbacks
  private battleMode: BattleMode

  // 独立模式：两套气球池
  private p1Balloons: BalloonData[] = []
  private p2Balloons: BalloonData[] = []
  // 抢答模式：共享气球池
  private sharedBalloons: BalloonData[] = []

  private particles: ParticleData[] = []
  private animFrameId = 0
  private lastTime = 0
  private lastSpawnTimeP1 = 0
  private lastSpawnTimeP2 = 0
  private lastSpawnTimeShared = 0
  private running = false

  private p1Words: string[] = []
  private p2Words: string[] = []
  private sharedWords: string[] = []

  /** 抢答模式下，气球被答对后短暂变色的记录 */
  private popColorMap: Map<number, { color: string; time: number }> = new Map()

  constructor(
    canvas: HTMLCanvasElement,
    difficulty: DifficultyParams,
    battleMode: BattleMode,
    callbacks: BattleEngineCallbacks,
  ) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.difficulty = difficulty
    this.battleMode = battleMode
    this.callbacks = callbacks
  }

  setWords(p1Words: string[], p2Words: string[], sharedWords: string[]) {
    this.p1Words = p1Words
    this.p2Words = p2Words
    this.sharedWords = sharedWords
  }

  start() {
    this.running = true
    this.lastTime = performance.now()
    this.lastSpawnTimeP1 = this.lastTime
    this.lastSpawnTimeP2 = this.lastTime
    this.lastSpawnTimeShared = this.lastTime
    this.loop(this.lastTime)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.animFrameId)
  }

  resize(width: number, height: number) {
    const dpr = window.devicePixelRatio || 1
    this.canvas.width = width * dpr
    this.canvas.height = height * dpr
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  /** 获取 P1 活跃气球文字 */
  getP1ActiveTexts(): string[] {
    return this.p1Balloons.filter((b) => b.state === 'rising').map((b) => b.text)
  }

  /** 获取 P2 活跃气球文字 */
  getP2ActiveTexts(): string[] {
    return this.p2Balloons.filter((b) => b.state === 'rising').map((b) => b.text)
  }

  /** 获取共享气球活跃文字 */
  getSharedActiveTexts(): string[] {
    return this.sharedBalloons.filter((b) => b.state === 'rising').map((b) => b.text)
  }

  /** 弹出指定玩家的气球（独立模式） */
  popBalloonForPlayer(text: string, playerId: PlayerId): BalloonData | null {
    const balloons = playerId === 'p1' ? this.p1Balloons : this.p2Balloons
    const balloon = balloons.find((b) => b.state === 'rising' && b.text === text)
    if (balloon) {
      balloon.state = 'popping'
      this.particles.push(...spawnParticles(balloon))
      this.callbacks.onBalloonPopped(balloon, playerId)
      return balloon
    }
    return null
  }

  /** 弹出共享气球（抢答模式），并短暂变色标记归属 */
  popSharedBalloon(text: string, playerId: PlayerId): BalloonData | null {
    const balloon = this.sharedBalloons.find((b) => b.state === 'rising' && b.text === text)
    if (balloon) {
      // 标记归属颜色
      const playerColor = playerId === 'p1' ? '#3B82F6' : '#F97316'
      this.popColorMap.set(balloon.id, { color: playerColor, time: performance.now() })

      balloon.state = 'popping'
      this.particles.push(...spawnParticles(balloon))
      this.callbacks.onBalloonPopped(balloon, 'shared')
      return balloon
    }
    return null
  }

  private getViewports(): { p1: Viewport; p2: Viewport; dividerX: number } | { full: Viewport } {
    const dpr = window.devicePixelRatio || 1
    const w = this.canvas.width / dpr
    const h = this.canvas.height / dpr

    if (this.battleMode === 'shared') {
      return { full: { x: 0, y: 0, width: w, height: h } }
    }

    // 独立模式：左右分屏
    const halfW = w / 2
    return {
      p1: { x: 0, y: 0, width: halfW, height: h },
      p2: { x: halfW, y: 0, width: halfW, height: h },
      dividerX: halfW,
    }
  }

  private spawnBalloon(words: string[], viewport: Viewport, now: number): BalloonData | null {
    if (words.length === 0) return null
    const text = words[Math.floor(Math.random() * words.length)]
    const speedVariation = 0.8 + Math.random() * 0.4
    let radius = this.difficulty.balloonRadius
    if (text.length >= 4) radius = Math.max(radius, 85)
    else if (text.length >= 2) radius = Math.max(radius, 70)

    // 在分屏模式下缩小气球
    if (this.battleMode === 'independent') {
      radius = Math.round(radius * 0.75)
    }

    const balloon = createBalloon(
      viewport.width,
      viewport.height,
      radius,
      text,
      this.difficulty.baseSpeed * speedVariation,
    )
    // 偏移到视区内
    balloon.x += viewport.x
    return balloon
  }

  private updateBalloons(
    balloons: BalloonData[],
    viewport: Viewport,
    dt: number,
    owner: PlayerId | 'shared',
  ): BalloonData[] {
    return balloons.filter((b) => {
      if (b.state === 'popping' || b.state === 'dead') return false
      // 更新时使用视区宽度
      const escaped = updateBalloon(b, dt, viewport.width, viewport.x)
      if (escaped) {
        this.callbacks.onBalloonEscaped(b, owner)
        return false
      }
      return true
    })
  }

  private loop = (now: number) => {
    if (!this.running) return
    this.animFrameId = requestAnimationFrame(this.loop)

    const dtMs = Math.min(now - this.lastTime, 50)
    const dt = dtMs / 1000
    this.lastTime = now

    const dpr = window.devicePixelRatio || 1
    const w = this.canvas.width / dpr
    const h = this.canvas.height / dpr

    this.ctx.clearRect(0, 0, w, h)

    if (this.battleMode === 'independent') {
      this.renderIndependent(now, dt, w, h)
    } else {
      this.renderShared(now, dt, w, h)
    }

    // 绘制粒子（全局层）
    drawParticles(this.ctx, this.particles)
    this.particles = updateParticles(this.particles, dtMs)
  }

  private renderIndependent(now: number, dt: number, w: number, h: number) {
    const halfW = w / 2
    const vpP1: Viewport = { x: 0, y: 0, width: halfW, height: h }
    const vpP2: Viewport = { x: halfW, y: 0, width: halfW, height: h }

    // P1 侧
    this.ctx.save()
    this.ctx.beginPath()
    this.ctx.rect(0, 0, halfW, h)
    this.ctx.clip()
    drawBackground(this.ctx, halfW, h, dt)

    // 生成 P1 气球
    if (
      now - this.lastSpawnTimeP1 > this.difficulty.spawnInterval &&
      this.p1Balloons.filter((b) => b.state === 'rising').length < Math.ceil(this.difficulty.maxBalloons / 2)
    ) {
      const b = this.spawnBalloon(this.p1Words, vpP1, now)
      if (b) this.p1Balloons.push(b)
      this.lastSpawnTimeP1 = now
    }

    this.p1Balloons = this.updateBalloons(this.p1Balloons, vpP1, dt, 'p1')
    for (const b of this.p1Balloons) drawBalloon(this.ctx, b)
    this.ctx.restore()

    // P2 侧
    this.ctx.save()
    this.ctx.beginPath()
    this.ctx.rect(halfW, 0, halfW, h)
    this.ctx.clip()

    this.ctx.save()
    this.ctx.translate(halfW, 0)
    drawBackground(this.ctx, halfW, h, dt)
    this.ctx.restore()

    // 生成 P2 气球
    if (
      now - this.lastSpawnTimeP2 > this.difficulty.spawnInterval &&
      this.p2Balloons.filter((b) => b.state === 'rising').length < Math.ceil(this.difficulty.maxBalloons / 2)
    ) {
      const b = this.spawnBalloon(this.p2Words, vpP2, now)
      if (b) this.p2Balloons.push(b)
      this.lastSpawnTimeP2 = now
    }

    this.p2Balloons = this.updateBalloons(this.p2Balloons, vpP2, dt, 'p2')
    for (const b of this.p2Balloons) drawBalloon(this.ctx, b)
    this.ctx.restore()

    // 分隔线
    this.ctx.save()
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'
    this.ctx.lineWidth = 2
    this.ctx.setLineDash([8, 4])
    this.ctx.beginPath()
    this.ctx.moveTo(halfW, 0)
    this.ctx.lineTo(halfW, h)
    this.ctx.stroke()
    this.ctx.setLineDash([])
    this.ctx.restore()
  }

  private renderShared(now: number, dt: number, w: number, h: number) {
    const vp: Viewport = { x: 0, y: 0, width: w, height: h }

    drawBackground(this.ctx, w, h, dt)

    // 生成共享气球
    if (
      now - this.lastSpawnTimeShared > this.difficulty.spawnInterval &&
      this.sharedBalloons.filter((b) => b.state === 'rising').length < this.difficulty.maxBalloons
    ) {
      const b = this.spawnBalloon(this.sharedWords, vp, now)
      if (b) this.sharedBalloons.push(b)
      this.lastSpawnTimeShared = now
    }

    this.sharedBalloons = this.updateBalloons(this.sharedBalloons, vp, dt, 'shared')
    for (const b of this.sharedBalloons) drawBalloon(this.ctx, b)
  }
}
