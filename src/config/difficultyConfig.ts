export type Difficulty = 'easy' | 'medium' | 'hard'

export interface DifficultyParams {
  /** 气球生成间隔（ms） */
  spawnInterval: number
  /** 上升速度（px/s） */
  baseSpeed: number
  /** 同屏最大气球数 */
  maxBalloons: number
  /** 气球半径 */
  balloonRadius: number
  /** 词库等级范围 */
  wordLevels: number[]
  /** 生命值 */
  lives: number
  /** 单次基础得分 */
  baseScore: number
  /** 连击倍率 */
  comboMultiplier: number
  /** 限时（秒），0 表示无限 */
  timeLimit: number
}

export const DIFFICULTY_MAP: Record<Difficulty, DifficultyParams> = {
  easy: {
    spawnInterval: 3000,
    baseSpeed: 30,
    maxBalloons: 4,
    balloonRadius: 70,
    wordLevels: [1],
    lives: 5,
    baseScore: 10,
    comboMultiplier: 1,
    timeLimit: 0,
  },
  medium: {
    spawnInterval: 2000,
    baseSpeed: 50,
    maxBalloons: 6,
    balloonRadius: 55,
    wordLevels: [1, 2],
    lives: 3,
    baseScore: 20,
    comboMultiplier: 1.5,
    timeLimit: 120,
  },
  hard: {
    spawnInterval: 1200,
    baseSpeed: 75,
    maxBalloons: 8,
    balloonRadius: 45,
    wordLevels: [1, 2, 3],
    lives: 3,
    baseScore: 30,
    comboMultiplier: 2,
    timeLimit: 90,
  },
}
