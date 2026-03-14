import { useEffect, useRef, useCallback } from 'react'
import { GameEngine } from '../game/GameEngine'
import type { DifficultyParams } from '../config/difficultyConfig'
import type { GameCallbacks } from '../game/types'

/** Canvas 游戏循环管理 Hook */
export function useGameLoop(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  difficulty: DifficultyParams,
  words: string[],
  callbacks: GameCallbacks,
  infiniteMode = false,
) {
  const engineRef = useRef<GameEngine | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const engine = new GameEngine(canvas, difficulty, callbacks)
    engine.setWords(words)
    engine.setInfiniteMode(infiniteMode)
    engineRef.current = engine

    // 初始尺寸
    const resize = () => {
      engine.resize(window.innerWidth, window.innerHeight)
    }
    resize()
    window.addEventListener('resize', resize)

    engine.start()

    return () => {
      engine.stop()
      window.removeEventListener('resize', resize)
      engineRef.current = null
    }
  }, [canvasRef, difficulty, words, callbacks, infiniteMode])

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    engineRef.current?.handleClick(e.clientX, e.clientY)
  }, [])

  return { engineRef, handleClick }
}
