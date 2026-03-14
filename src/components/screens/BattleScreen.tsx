/**
 * 对战游戏主界面
 */

import { useRef, useMemo, useEffect, useCallback, useState } from 'react'
import { SplitScreenEngine } from '../../game/SplitScreenEngine'
import { BattleJudge, type JudgeResult } from '../../game/BattleJudge'
import { useBattleSpeech, type BattleSpeechMatch } from '../../hooks/useBattleSpeech'
import { useAudio } from '../../hooks/useAudio'
import { useBattleStore } from '../../store/battleStore'
import { useGameStore } from '../../store/gameStore'
import { DIFFICULTY_MAP } from '../../config/difficultyConfig'
import { getWords } from '../../data'
import { sharedVoiceprintEngine } from './VoiceprintScreen'
import BattleScoreBoard from '../hud/BattleScoreBoard'
import MicStatus from '../hud/MicStatus'
import type { PlayerId } from '../../speech/VoiceprintEngine'
import type { BattleEngineCallbacks } from '../../game/SplitScreenEngine'

/** 得分飘字 */
interface FloatingText {
  id: number
  text: string
  x: number
  y: number
  color: string
}

let floatId = 0

export default function BattleScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<SplitScreenEngine | null>(null)
  const judgeRef = useRef<BattleJudge | null>(null)
  const setScreen = useGameStore((s) => s.setScreen)
  const {
    battleMode, language, difficulty, contentType,
    addScore, loseLife, tickTime, isBattleOver, startBattle,
  } = useBattleStore()
  const diffParams = DIFFICULTY_MAP[difficulty]
  const { playPop, playCorrect, playMiss } = useAudio()
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([])

  // 词库准备
  const allWords = useMemo(
    () => getWords(language, diffParams.wordLevels, contentType),
    [language, diffParams.wordLevels, contentType],
  )

  // 独立模式下均分词库
  const { p1Words, p2Words, sharedWords } = useMemo(() => {
    if (battleMode === 'shared') {
      return { p1Words: [], p2Words: [], sharedWords: allWords }
    }
    // 随机打散后均分
    const shuffled = [...allWords].sort(() => Math.random() - 0.5)
    const mid = Math.ceil(shuffled.length / 2)
    return {
      p1Words: shuffled.slice(0, mid),
      p2Words: shuffled.slice(mid),
      sharedWords: [],
    }
  }, [allWords, battleMode])

  // 判定结果回调
  const handleJudgeResult = useCallback((result: JudgeResult) => {
    const isP1 = result.playerId === 'p1'
    const color = isP1 ? '#3B82F6' : '#F97316'

    if (battleMode === 'independent') {
      const balloon = engineRef.current?.popBalloonForPlayer(result.matchedText, result.playerId)
      if (balloon) {
        addScore(result.playerId, result.isFirstStrike)
        playPop()
        playCorrect()

        const id = floatId++
        const label = result.isFirstStrike ? `⚡+${diffParams.baseScore}` : `+${diffParams.baseScore}`
        setFloatingTexts((prev) => [...prev, { id, text: label, x: balloon.x, y: balloon.y, color }])
        setTimeout(() => setFloatingTexts((prev) => prev.filter((t) => t.id !== id)), 800)
      }
    } else {
      const balloon = engineRef.current?.popSharedBalloon(result.matchedText, result.playerId)
      if (balloon) {
        addScore(result.playerId, result.isFirstStrike)
        playPop()
        playCorrect()

        const id = floatId++
        const bonus = result.isFirstStrike ? '⚡' : ''
        const label = `${bonus}+${diffParams.baseScore}`
        setFloatingTexts((prev) => [...prev, { id, text: label, x: balloon.x, y: balloon.y, color }])
        setTimeout(() => setFloatingTexts((prev) => prev.filter((t) => t.id !== id)), 800)
      }
    }
  }, [battleMode, addScore, playPop, playCorrect, diffParams.baseScore])

  // 引擎回调
  const engineCallbacks: BattleEngineCallbacks = useMemo(() => ({
    onBalloonEscaped: (_balloon, owner) => {
      if (owner === 'p1') { loseLife('p1'); playMiss() }
      else if (owner === 'p2') { loseLife('p2'); playMiss() }
      else {
        // 共享模式：两人都扣命
        loseLife('p1')
        loseLife('p2')
        playMiss()
      }
    },
    onBalloonPopped: () => {
      // 由 handleJudgeResult 处理加分
    },
  }), [loseLife, playMiss])

  // 初始化引擎
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    startBattle()

    const engine = new SplitScreenEngine(canvas, diffParams, battleMode, engineCallbacks)
    engine.setWords(p1Words, p2Words, sharedWords)
    engineRef.current = engine

    const judge = new BattleJudge(battleMode, handleJudgeResult)
    judgeRef.current = judge

    const resize = () => engine.resize(window.innerWidth, window.innerHeight)
    resize()
    window.addEventListener('resize', resize)

    engine.start()

    return () => {
      engine.stop()
      window.removeEventListener('resize', resize)
      engineRef.current = null
      judgeRef.current = null
    }
  }, [diffParams, battleMode, p1Words, p2Words, sharedWords, engineCallbacks, handleJudgeResult, startBattle])

  // 语音匹配回调
  const onSpeechMatch = useCallback((match: BattleSpeechMatch) => {
    const engine = engineRef.current
    const judge = judgeRef.current
    if (!engine || !judge) return

    judge.submit(
      {
        playerId: match.speaker,
        text: match.text,
        timestamp: match.timestamp,
        confidence: match.confidence,
      },
      engine.getP1ActiveTexts(),
      engine.getP2ActiveTexts(),
      engine.getSharedActiveTexts(),
    )
  }, [])

  // 目标获取函数
  const getP1Targets = useCallback(() => engineRef.current?.getP1ActiveTexts() ?? [], [])
  const getP2Targets = useCallback(() => engineRef.current?.getP2ActiveTexts() ?? [], [])
  const getSharedTargets = useCallback(() => engineRef.current?.getSharedActiveTexts() ?? [], [])

  // 声纹语音识别
  const voiceprintEngine = sharedVoiceprintEngine
  const { asrState, currentSpeaker } = useBattleSpeech({
    mode: language,
    voiceprintEngine: voiceprintEngine!,
    getP1Targets,
    getP2Targets,
    getSharedTargets,
    onMatch: onSpeechMatch,
    autoStart: !!voiceprintEngine,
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
      if (isBattleOver() && !gameOverChecked.current) {
        gameOverChecked.current = true
        setScreen('battle-result')
        return
      }
      rafId = requestAnimationFrame(tick)
    }
    let rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [tickTime, isBattleOver, setScreen])

  // 监听 lives 变化
  useEffect(() => {
    const unsub = useBattleStore.subscribe((s) => {
      if ((s.p1.lives <= 0 || s.p2.lives <= 0) && !gameOverChecked.current) {
        gameOverChecked.current = true
        setScreen('battle-result')
      }
    })
    return unsub
  }, [setScreen])

  return (
    <div className="w-full h-full relative">
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
      />

      <BattleScoreBoard currentSpeaker={currentSpeaker} />
      <MicStatus state={asrState} />

      {/* 得分飘字 */}
      {floatingTexts.map((ft) => (
        <div
          key={ft.id}
          className="absolute pointer-events-none text-2xl font-bold drop-shadow-md animate-float-up"
          style={{ left: ft.x, top: ft.y, color: ft.color }}
        >
          {ft.text}
        </div>
      ))}
    </div>
  )
}
