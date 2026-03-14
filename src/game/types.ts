/** 气球状态 */
export type BalloonState = 'rising' | 'popping' | 'dead'

/** 气球实体数据 */
export interface BalloonData {
  id: number
  x: number
  y: number
  radius: number
  color: string
  text: string
  speed: number
  /** 水平漂移相位 */
  driftPhase: number
  /** 水平漂移幅度 */
  driftAmplitude: number
  /** 当前摇摆角度（弧度） */
  swingAngle: number
  state: BalloonState
  /** 创建时间戳 */
  createdAt: number
}

/** 粒子数据 */
export interface ParticleData {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  alpha: number
  life: number
  maxLife: number
}

/** 游戏引擎对外回调 */
export interface GameCallbacks {
  onBalloonEscaped: (balloon: BalloonData) => void
  onBalloonPopped: (balloon: BalloonData) => void
}
