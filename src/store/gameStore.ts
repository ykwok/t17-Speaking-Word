import { create } from 'zustand'
import type { Difficulty } from '../config/difficultyConfig'
import { DIFFICULTY_MAP } from '../config/difficultyConfig'
import type { ContentType } from '../data'

type GameMode = 'chinese' | 'english'
type Screen = 'home' | 'game' | 'result' | 'battle-lobby' | 'voiceprint' | 'battle' | 'battle-result'

interface GameState {
  // 导航
  screen: Screen
  setScreen: (screen: Screen) => void

  // 设置
  mode: GameMode
  difficulty: Difficulty
  contentType: ContentType
  customWords: string[]
  customAutoFill: boolean
  infiniteMode: boolean
  debugMode: boolean
  setMode: (mode: GameMode) => void
  setDifficulty: (d: Difficulty) => void
  setContentType: (t: ContentType) => void
  setCustomWords: (words: string[]) => void
  setCustomAutoFill: (v: boolean) => void
  setInfiniteMode: (v: boolean) => void
  setDebugMode: (v: boolean) => void

  // 游戏运行时
  score: number
  lives: number
  combo: number
  totalPopped: number
  totalEscaped: number
  timeLeft: number

  // 操作
  startGame: () => void
  addScore: () => void
  loseLife: () => void
  tickTime: (dt: number) => void
  isGameOver: () => boolean
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'home',
  setScreen: (screen) => set({ screen }),

  mode: 'chinese',
  difficulty: 'easy',
  contentType: 'char',
  customWords: (() => {
    try { return JSON.parse(localStorage.getItem('customWords') || '[]') } catch { return [] }
  })(),
  customAutoFill: (() => {
    const v = localStorage.getItem('customAutoFill')
    return v === null ? true : v === 'true'
  })(),
  infiniteMode: false,
  debugMode: false,
  setMode: (mode) => set({ mode }),
  setDifficulty: (d) => set({ difficulty: d }),
  setContentType: (t) => set({ contentType: t }),
  setCustomWords: (words) => {
    localStorage.setItem('customWords', JSON.stringify(words))
    set({ customWords: words })
  },
  setCustomAutoFill: (v) => {
    localStorage.setItem('customAutoFill', String(v))
    set({ customAutoFill: v })
  },
  setInfiniteMode: (v) => set({ infiniteMode: v }),
  setDebugMode: (v) => set({ debugMode: v }),

  score: 0,
  lives: 5,
  combo: 0,
  totalPopped: 0,
  totalEscaped: 0,
  timeLeft: 0,

  startGame: () => {
    const { difficulty, infiniteMode } = get()
    const diff = DIFFICULTY_MAP[difficulty]
    set({
      screen: 'game',
      score: 0,
      lives: infiniteMode ? 999 : diff.lives,
      combo: 0,
      totalPopped: 0,
      totalEscaped: 0,
      timeLeft: infiniteMode ? 0 : diff.timeLimit, // 无限模式无倒计时
    })
  },

  addScore: () => {
    const { combo, difficulty } = get()
    const diff = DIFFICULTY_MAP[difficulty]
    const newCombo = combo + 1
    const multiplier = diff.comboMultiplier > 1 ? 1 + (newCombo - 1) * (diff.comboMultiplier - 1) * 0.1 : 1
    const points = Math.round(diff.baseScore * multiplier)
    set((s) => ({
      score: s.score + points,
      combo: newCombo,
      totalPopped: s.totalPopped + 1,
    }))
  },

  loseLife: () => {
    const { infiniteMode } = get()
    set((s) => ({
      lives: infiniteMode ? s.lives : s.lives - 1, // 无限模式不扣血
      combo: 0,
      totalEscaped: s.totalEscaped + 1,
    }))
  },

  tickTime: (dt) => {
    const { timeLeft, difficulty } = get()
    if (DIFFICULTY_MAP[difficulty].timeLimit === 0) return
    set({ timeLeft: Math.max(0, timeLeft - dt) })
  },

  isGameOver: () => {
    const { lives, timeLeft, difficulty } = get()
    if (lives <= 0) return true
    if (DIFFICULTY_MAP[difficulty].timeLimit > 0 && timeLeft <= 0) return true
    return false
  },
}))
