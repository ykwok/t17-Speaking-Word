import type { BalloonData, ParticleData, GameCallbacks } from './types'
import { createBalloon, updateBalloon } from './Balloon'
import { drawBalloon } from './BalloonRenderer'
import {
  spawnParticles, updateParticles, drawParticles,
  spawnRing, spawnFlash, updateRing, updateFlash, drawRing, drawFlash,
  type RingEffect, type FlashEffect,
} from './ParticleSystem'
import { drawBackground } from './Background'
import type { DifficultyParams } from '../config/difficultyConfig'

/** 游戏主引擎 - 管理 Canvas 渲染循环 */
export class GameEngine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private balloons: BalloonData[] = []
  private particles: ParticleData[] = []
  private rings: RingEffect[] = []
  private flashes: FlashEffect[] = []
  private animFrameId = 0
  private lastTime = 0
  private lastSpawnTime = 0
  private running = false
  private difficulty: DifficultyParams
  private callbacks: GameCallbacks
  private words: string[] = []
  /** 无限模式：逃逸的气球文字会重新入队 */
  private infiniteMode = false
  private requeuedWords: string[] = []

  constructor(
    canvas: HTMLCanvasElement,
    difficulty: DifficultyParams,
    callbacks: GameCallbacks,
  ) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.difficulty = difficulty
    this.callbacks = callbacks
  }

  /** 设置词库 */
  setWords(words: string[]) {
    this.words = words
  }

  /** 设置无限模式 */
  setInfiniteMode(enabled: boolean) {
    this.infiniteMode = enabled
  }

  /** 启动游戏循环 */
  start() {
    this.running = true
    this.lastTime = performance.now()
    this.lastSpawnTime = this.lastTime
    this.loop(this.lastTime)
  }

  /** 停止游戏循环 */
  stop() {
    this.running = false
    cancelAnimationFrame(this.animFrameId)
  }

  /** 适配 Canvas 尺寸（含 DPI） */
  resize(width: number, height: number) {
    const dpr = window.devicePixelRatio || 1
    this.canvas.width = width * dpr
    this.canvas.height = height * dpr
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  /** 根据文字弹出气球（语音识别匹配成功时调用） */
  popBalloonByText(text: string): BalloonData | null {
    const h = this.canvas.height / (window.devicePixelRatio || 1)
    const balloon = this.balloons.find(
      (b) => b.state === 'rising' && b.text === text && b.y < h, // 必须已进入可见区域
    )
    if (balloon) {
      balloon.state = 'popping'
      this.particles.push(...spawnParticles(balloon))
      this.rings.push(spawnRing(balloon))
      this.flashes.push(spawnFlash(balloon))
      this.callbacks.onBalloonPopped(balloon)
      return balloon
    }
    return null
  }

  /** 点击坐标命中检测（临时调试用） */
  handleClick(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top

    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const b = this.balloons[i]
      if (b.state !== 'rising') continue
      const dx = x - b.x
      const dy = y - b.y
      if (dx * dx + dy * dy < b.radius * b.radius) {
        b.state = 'popping'
        this.particles.push(...spawnParticles(b))
        this.rings.push(spawnRing(b))
        this.flashes.push(spawnFlash(b))
        this.callbacks.onBalloonPopped(b)
        return
      }
    }
  }

  /** 获取当前可见的活跃气球列表（供语音匹配读取） */
  getActiveBalloons(): BalloonData[] {
    const h = this.canvas.height / (window.devicePixelRatio || 1)
    return this.balloons.filter((b) => b.state === 'rising' && b.y < h)
  }

  private loop = (now: number) => {
    if (!this.running) return
    this.animFrameId = requestAnimationFrame(this.loop)

    const dtMs = Math.min(now - this.lastTime, 50) // 限制最大帧间隔
    const dt = dtMs / 1000
    this.lastTime = now

    const w = this.canvas.width / (window.devicePixelRatio || 1)
    const h = this.canvas.height / (window.devicePixelRatio || 1)

    // 生成新气球
    if (
      now - this.lastSpawnTime > this.difficulty.spawnInterval &&
      this.balloons.filter((b) => b.state === 'rising').length < this.difficulty.maxBalloons &&
      (this.words.length > 0 || this.requeuedWords.length > 0)
    ) {
      // 无限模式：优先从重入队列取词（逃逸过的词）
      let text: string
      if (this.requeuedWords.length > 0) {
        text = this.requeuedWords.shift()!
      } else {
        text = this.words[Math.floor(Math.random() * this.words.length)]
      }
      const speedVariation = 0.8 + Math.random() * 0.4
      // 词语/成语模式自动加大气球半径
      let radius = this.difficulty.balloonRadius
      if (text.length >= 4) radius = Math.max(radius, 85)
      else if (text.length >= 2) radius = Math.max(radius, 70)
      const balloon = createBalloon(
        w,
        h,
        radius,
        text,
        this.difficulty.baseSpeed * speedVariation,
      )
      this.balloons.push(balloon)
      this.lastSpawnTime = now
    }

    // 更新气球
    this.balloons = this.balloons.filter((b) => {
      if (b.state === 'popping' || b.state === 'dead') return false
      const escaped = updateBalloon(b, dt, w)
      if (escaped) {
        // 无限模式：逃逸的词重新入队，等待再次出现
        if (this.infiniteMode) {
          this.requeuedWords.push(b.text)
        }
        this.callbacks.onBalloonEscaped(b)
        return false
      }
      return true
    })

    // 更新粒子
    this.particles = updateParticles(this.particles, dtMs)
    // 更新光环和闪光
    this.rings = this.rings.filter((r) => updateRing(r))
    this.flashes = this.flashes.filter((f) => updateFlash(f))

    // 绘制
    this.ctx.clearRect(0, 0, w, h)
    drawBackground(this.ctx, w, h, dt)
    for (const b of this.balloons) {
      drawBalloon(this.ctx, b)
    }
    // 先画闪光和光环（在粒子下层），再画粒子
    for (const f of this.flashes) drawFlash(this.ctx, f)
    for (const r of this.rings) drawRing(this.ctx, r)
    drawParticles(this.ctx, this.particles)
  }
}
