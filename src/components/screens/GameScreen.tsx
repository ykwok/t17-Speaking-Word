import { useRef, useMemo, useEffect, useCallback, useState } from 'react'
import { useGameLoop } from '../../hooks/useGameLoop'
import { useSpeech } from '../../hooks/useSpeech'
import { useAudio } from '../../hooks/useAudio'
import { DIFFICULTY_MAP } from '../../config/difficultyConfig'
import { useGameStore } from '../../store/gameStore'
import { getWords, getCustomWords } from '../../data'
import type { GameCallbacks } from '../../game/types'
import ScoreBoard from '../hud/ScoreBoard'
import LivesDisplay from '../hud/LivesDisplay'
import Timer from '../hud/Timer'
import MicStatus from '../hud/MicStatus'

/** 得分飘字动画 */
interface FloatingText {
  id: number
  text: string
  x: number
  y: number
  combo: number
}

/** 根据连击数获取飘字样式 */
function getComboStyle(combo: number): string {
  if (combo >= 10) return 'text-4xl text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B6B] via-[#FFD93D] to-[#5CB8E4]'
  if (combo >= 6) return 'text-3xl text-[#FF8C42]'
  if (combo >= 3) return 'text-2xl text-[#FFD93D]'
  return 'text-2xl text-white'
}

let floatId = 0

export default function GameScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { mode, difficulty, contentType, customWords, customAutoFill, infiniteMode, debugMode, addScore, loseLife, tickTime, isGameOver, setScreen } = useGameStore()
  const diffParams = DIFFICULTY_MAP[difficulty]
  const { playPop, playCorrect, playMiss } = useAudio()
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([])

  const words = useMemo(
    () => contentType === 'custom'
      ? getCustomWords(customWords, customAutoFill, mode, diffParams.wordLevels, difficulty, contentType)
      : getWords(mode, diffParams.wordLevels, contentType),
    [mode, diffParams.wordLevels, contentType, customWords, customAutoFill, difficulty],
  )

  const callbacks: GameCallbacks = useMemo(
    () => ({
      onBalloonEscaped: () => {
        loseLife()
        playMiss()
      },
      onBalloonPopped: (balloon) => {
        addScore()
        playPop()
        playCorrect()
        // 飘字动画 — 连击视觉递增
        const id = floatId++
        const state = useGameStore.getState()
        const combo = state.combo
        const scoreText = combo >= 3
          ? `${combo}x +${DIFFICULTY_MAP[state.difficulty].baseScore}`
          : `+${DIFFICULTY_MAP[state.difficulty].baseScore}`
        setFloatingTexts((prev) => [
          ...prev,
          { id, text: scoreText, x: balloon.x, y: balloon.y, combo },
        ])
        setTimeout(() => {
          setFloatingTexts((prev) => prev.filter((t) => t.id !== id))
        }, 800)
      },
    }),
    [loseLife, addScore, playPop, playCorrect, playMiss],
  )

  const { engineRef, handleClick } = useGameLoop(canvasRef, diffParams, words, callbacks, infiniteMode)

  // 语音识别匹配成功后弹出气球
  const getTargets = useCallback(() => {
    return engineRef.current?.getActiveBalloons().map((b) => b.text) ?? []
  }, [engineRef])

  const onSpeechMatch = useCallback(
    (text: string) => {
      engineRef.current?.popBalloonByText(text)
    },
    [engineRef],
  )

  // 自动启动语音识别，全程监听
  const { asrState, debugLog } = useSpeech({
    mode,
    getTargets,
    onMatch: onSpeechMatch,
    autoStart: true,
  })

  // 倒计时 + 游戏结束检测
  const gameOverChecked = useRef(false)
  useEffect(() => {
    gameOverChecked.current = false
    let lastTime = performance.now()
    const tick = () => {
      const now = performance.now()
      const dt = (now - lastTime) / 1000
      lastTime = now
      tickTime(dt)
      if (isGameOver() && !gameOverChecked.current) {
        gameOverChecked.current = true
        setScreen('result')
        return
      }
      rafId = requestAnimationFrame(tick)
    }
    let rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [tickTime, isGameOver, setScreen])

  // 监听 lives 变化检测游戏结束
  const livesRef = useRef(useGameStore.getState().lives)
  useEffect(() => {
    const unsub = useGameStore.subscribe((s) => {
      if (s.lives !== livesRef.current) {
        livesRef.current = s.lives
        if (s.lives <= 0 && !gameOverChecked.current) {
          gameOverChecked.current = true
          setScreen('result')
        }
      }
    })
    return unsub
  }, [setScreen])

  return (
    <div className="w-full h-full relative overflow-hidden">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="block w-full h-full cursor-pointer"
      />
      <ScoreBoard />
      <LivesDisplay />
      <Timer />
      <MicStatus state={asrState} />

      {/* 得分飘字动画 */}
      {floatingTexts.map((ft) => (
        <div
          key={ft.id}
          className={`absolute pointer-events-none font-black drop-shadow-lg animate-float-up font-['Nunito'] ${getComboStyle(ft.combo)}`}
          style={{ left: ft.x, top: ft.y }}
        >
          {ft.text}
        </div>
      ))}

      {/* 调试浮层：显示语音识别结果（需在首页开启） */}
      {debugMode && <div className="absolute top-14 left-4 w-72 pointer-events-none">
        {debugLog.map((entry) => (
          <div
            key={entry.id}
            className={`mb-1 px-3 py-1.5 rounded-lg text-sm font-mono backdrop-blur ${
              entry.matched
                ? 'bg-green-500/80 text-white'
                : 'bg-black/50 text-white'
            }`}
          >
            <span className="font-bold text-base">"{entry.text}"</span>
            {entry.matched ? (
              <span className="ml-2 text-green-200">→ {entry.matched}</span>
            ) : (
              <span className="ml-2 text-red-300">✗ 未匹配</span>
            )}
            <div className="text-xs text-white/60 mt-0.5">
              目标: [{entry.targets.join(', ')}]
            </div>
          </div>
        ))}
      </div>}
    </div>
  )
}
