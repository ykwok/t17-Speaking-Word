/**
 * 对战语音识别 Hook
 * 单麦克风 + 声纹分流 + ASR 识别 → BattleJudge 判定
 */

import { useState, useRef, useCallback, useEffect } from 'react'
import { AudioRecorder } from '../speech/AudioRecorder'
import { DoubaoASR } from '../speech/DoubaoASR'
import { matchSpeech } from '../speech/SpeechMatcher'
import { VoiceprintEngine, type PlayerId, type SpeakerId, type SpeakerResult } from '../speech/VoiceprintEngine'
import type { ASRState, ASRConfig } from '../speech/types'

const TARGET_SAMPLE_RATE = 16000
const RECONNECT_DELAY = 1500
const MATCH_COOLDOWN = 2000

/** 声纹分类所需的最小 PCM 样本数（约 200ms @ 16kHz） */
const CLASSIFY_MIN_SAMPLES = 3200

export interface BattleSpeechMatch {
  text: string
  speaker: PlayerId
  confidence: number
  timestamp: number
}

interface UseBattleSpeechOptions {
  mode: 'chinese' | 'english'
  voiceprintEngine: VoiceprintEngine
  /** 获取 P1 活跃气球文字 */
  getP1Targets: () => string[]
  /** 获取 P2 活跃气球文字 */
  getP2Targets: () => string[]
  /** 获取共享气球文字（抢答模式） */
  getSharedTargets: () => string[]
  /** 匹配成功回调 */
  onMatch: (match: BattleSpeechMatch) => void
  autoStart?: boolean
}

const ASR_CONFIG: ASRConfig = {
  appId: import.meta.env.VITE_VOLCENGINE_APP_ID || '',
  accessToken: import.meta.env.VITE_VOLCENGINE_ACCESS_TOKEN || '',
  language: 'zh-CN',
  sampleRate: 16000,
  format: 'pcm',
}

export function useBattleSpeech({
  mode,
  voiceprintEngine,
  getP1Targets,
  getP2Targets,
  getSharedTargets,
  onMatch,
  autoStart = true,
}: UseBattleSpeechOptions) {
  const [asrState, setASRState] = useState<ASRState>('idle')
  const [currentSpeaker, setCurrentSpeaker] = useState<PlayerId | 'unknown'>('unknown')
  const recorderRef = useRef<AudioRecorder | null>(null)
  const asrRef = useRef<DoubaoASR | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const shouldBeListening = useRef(false)
  const recentMatches = useRef<Map<string, number>>(new Map())

  /** 声纹分类用的 PCM 缓冲区 */
  const classifyBuffer = useRef<Int16Array[]>([])
  const lastClassifyTime = useRef(0)
  /** 最新的声纹分类结果 */
  const latestSpeaker = useRef<SpeakerResult>({ speaker: 'unknown', confidence: 0, similarities: { p1: 0, p2: 0 } })

  const startListening = useCallback(async () => {
    if (asrRef.current || recorderRef.current) return
    if (!ASR_CONFIG.appId || !ASR_CONFIG.accessToken) {
      console.warn('未配置豆包 ASR 凭证')
      setASRState('error')
      return
    }

    shouldBeListening.current = true
    setASRState('connecting')

    try {
      const config = { ...ASR_CONFIG, language: mode === 'chinese' ? 'zh-CN' as const : 'en-US' as const }

      const asr = new DoubaoASR(config, {
        onResult: (result) => {
          const now = Date.now()

          // 清理冷却记录
          for (const [key, ts] of recentMatches.current) {
            if (now - ts > MATCH_COOLDOWN) recentMatches.current.delete(key)
          }

          // 获取当前声纹判定结果
          const speaker = latestSpeaker.current.speaker
          if (speaker === 'unknown') return // 无法判定说话人，忽略

          // 根据说话人获取其目标文字
          const p1Targets = getP1Targets().filter((t) => !recentMatches.current.has(`p1:${t}`))
          const p2Targets = getP2Targets().filter((t) => !recentMatches.current.has(`p2:${t}`))
          const sharedTargets = getSharedTargets().filter((t) => !recentMatches.current.has(`shared:${t}`))

          // 合并所有可匹配的目标
          const allTargets = [...new Set([
            ...(speaker === 'p1' ? p1Targets : []),
            ...(speaker === 'p2' ? p2Targets : []),
            ...sharedTargets,
          ])]

          const matched = matchSpeech(result.text, allTargets, mode)
            ?? matchSpeech(result.fullText, allTargets, mode)

          if (matched) {
            const cooldownKey = sharedTargets.includes(matched)
              ? `shared:${matched}`
              : `${speaker}:${matched}`
            recentMatches.current.set(cooldownKey, now)

            onMatch({
              text: matched,
              speaker,
              confidence: latestSpeaker.current.confidence,
              timestamp: performance.now(),
            })
          }
        },
        onError: (error) => {
          console.error('ASR 错误:', error)
          setASRState('error')
          cleanupConnection()
          scheduleReconnect()
        },
        onOpen: () => {
          setASRState('listening')
        },
        onClose: () => {
          cleanupConnection()
          if (shouldBeListening.current) {
            scheduleReconnect()
          } else {
            setASRState('idle')
          }
        },
      })

      asr.connect()
      asrRef.current = asr

      const recorder = new AudioRecorder()
      await recorder.start((pcmData) => {
        // 发送给 ASR
        asr.sendAudio(pcmData)

        // 同时做声纹分类
        const pcm16 = new Int16Array(pcmData)
        classifyBuffer.current.push(pcm16)

        // 每 ~200ms 做一次声纹分类
        const now = performance.now()
        if (now - lastClassifyTime.current >= 200) {
          lastClassifyTime.current = now

          // 合并缓冲区
          let totalLen = 0
          for (const buf of classifyBuffer.current) totalLen += buf.length

          if (totalLen >= CLASSIFY_MIN_SAMPLES) {
            const merged = new Int16Array(totalLen)
            let offset = 0
            for (const buf of classifyBuffer.current) {
              merged.set(buf, offset)
              offset += buf.length
            }
            classifyBuffer.current = []

            const result = voiceprintEngine.classify(merged)
            latestSpeaker.current = result
            if (result.speaker !== 'unknown') {
              setCurrentSpeaker(result.speaker)
            }
          }
        }
      })
      recorderRef.current = recorder
    } catch (err) {
      console.error('启动对战语音识别失败:', err)
      setASRState('error')
      cleanupConnection()
      scheduleReconnect()
    }
  }, [mode, voiceprintEngine, getP1Targets, getP2Targets, getSharedTargets, onMatch])

  const cleanupConnection = useCallback(() => {
    asrRef.current?.disconnect()
    asrRef.current = null
    recorderRef.current?.stop()
    recorderRef.current = null
    classifyBuffer.current = []
  }, [])

  const scheduleReconnect = useCallback(() => {
    if (!shouldBeListening.current) return
    if (reconnectTimer.current) return
    reconnectTimer.current = setTimeout(() => {
      reconnectTimer.current = null
      if (shouldBeListening.current) startListening()
    }, RECONNECT_DELAY)
  }, [startListening])

  const stopListening = useCallback(() => {
    shouldBeListening.current = false
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current)
      reconnectTimer.current = null
    }
    asrRef.current?.sendFinish()
    cleanupConnection()
    setASRState('idle')
  }, [cleanupConnection])

  useEffect(() => {
    if (autoStart) startListening()
    return () => {
      shouldBeListening.current = false
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current)
        reconnectTimer.current = null
      }
      cleanupConnection()
    }
  }, [])

  return { asrState, currentSpeaker, startListening, stopListening }
}
