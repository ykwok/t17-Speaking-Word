/**
 * 对战模式状态管理
 */

import { create } from 'zustand'
import type { Difficulty } from '../config/difficultyConfig'
import { DIFFICULTY_MAP } from '../config/difficultyConfig'
import type { ContentType } from '../data'
import type { PlayerId } from '../speech/VoiceprintEngine'

/** 对战子模式 */
export type BattleMode = 'independent' | 'shared'

/** 对战页面路由 */
export type BattleScreen =
  | 'battle-lobby'    // 对战大厅（模式选择）
  | 'voiceprint'      // 声纹注册
  | 'battle'          // 对战进行中
  | 'battle-result'   // 对战结算

/** 单个玩家的运行时数据 */
export interface PlayerState {
  score: number
  lives: number
  combo: number
  maxCombo: number
  totalPopped: number
  totalEscaped: number
  /** 抢答模式下的先手次数 */
  firstStrikes: number
}

/** 对战结果 */
export interface BattleResult {
  winner: PlayerId | 'draw'
  p1: PlayerState
  p2: PlayerState
  duration: number // 游戏持续秒数
}

interface BattleState {
  // 设置
  battleMode: BattleMode
  language: 'chinese' | 'english'
  difficulty: Difficulty
  contentType: ContentType

  setBattleMode: (mode: BattleMode) => void
  setLanguage: (lang: 'chinese' | 'english') => void
  setDifficulty: (d: Difficulty) => void
  setContentType: (t: ContentType) => void

  // 玩家状态
  p1: PlayerState
  p2: PlayerState

  // 游戏运行时
  timeLeft: number
  gameStartTime: number

  // 操作
  startBattle: () => void
  addScore: (playerId: PlayerId, isFirstStrike?: boolean) => void
  loseLife: (playerId: PlayerId) => void
  tickTime: (dt: number) => void
  isBattleOver: () => boolean
  getBattleResult: () => BattleResult
}

function createInitialPlayerState(lives: number): PlayerState {
  return {
    score: 0,
    lives,
    combo: 0,
    maxCombo: 0,
    totalPopped: 0,
    totalEscaped: 0,
    firstStrikes: 0,
  }
}

export const useBattleStore = create<BattleState>((set, get) => ({
  // 设置默认值
  battleMode: 'independent',
  language: 'chinese',
  difficulty: 'easy',
  contentType: 'char',

  setBattleMode: (mode) => set({ battleMode: mode }),
  setLanguage: (lang) => set({ language: lang }),
  setDifficulty: (d) => set({ difficulty: d }),
  setContentType: (t) => set({ contentType: t }),

  // 玩家初始状态
  p1: createInitialPlayerState(5),
  p2: createInitialPlayerState(5),

  timeLeft: 0,
  gameStartTime: 0,

  startBattle: () => {
    const diff = DIFFICULTY_MAP[get().difficulty]
    set({
      p1: createInitialPlayerState(diff.lives),
      p2: createInitialPlayerState(diff.lives),
      timeLeft: diff.timeLimit,
      gameStartTime: performance.now(),
    })
  },

  addScore: (playerId, isFirstStrike = false) => {
    const { difficulty } = get()
    const diff = DIFFICULTY_MAP[difficulty]

    set((s) => {
      const player = { ...s[playerId] }
      player.combo += 1
      if (player.combo > player.maxCombo) player.maxCombo = player.combo
      player.totalPopped += 1
      if (isFirstStrike) player.firstStrikes += 1

      // 计算得分
      const multiplier = diff.comboMultiplier > 1
        ? 1 + (player.combo - 1) * (diff.comboMultiplier - 1) * 0.1
        : 1
      let points = Math.round(diff.baseScore * multiplier)
      if (isFirstStrike) points = Math.round(points * 1.5)
      player.score += points

      return { [playerId]: player } as Partial<BattleState>
    })
  },

  loseLife: (playerId) => {
    set((s) => {
      const player = { ...s[playerId] }
      player.lives = Math.max(0, player.lives - 1)
      player.combo = 0
      player.totalEscaped += 1
      return { [playerId]: player } as Partial<BattleState>
    })
  },

  tickTime: (dt) => {
    const { timeLeft, difficulty } = get()
    if (DIFFICULTY_MAP[difficulty].timeLimit === 0) return
    set({ timeLeft: Math.max(0, timeLeft - dt) })
  },

  isBattleOver: () => {
    const { p1, p2, timeLeft, difficulty } = get()
    if (p1.lives <= 0 || p2.lives <= 0) return true
    if (DIFFICULTY_MAP[difficulty].timeLimit > 0 && timeLeft <= 0) return true
    return false
  },

  getBattleResult: () => {
    const { p1, p2, gameStartTime } = get()
    const duration = (performance.now() - gameStartTime) / 1000
    let winner: PlayerId | 'draw' = 'draw'
    if (p1.score > p2.score) winner = 'p1'
    else if (p2.score > p1.score) winner = 'p2'

    return { winner, p1: { ...p1 }, p2: { ...p2 }, duration }
  },
}))
