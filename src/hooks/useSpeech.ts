import { useState, useRef, useCallback, useEffect } from 'react'
import { AudioRecorder } from '../speech/AudioRecorder'
import { DoubaoASR } from '../speech/DoubaoASR'
import { matchSpeech } from '../speech/SpeechMatcher'
import type { ASRState, ASRConfig } from '../speech/types'

/** 调试用识别记录 */
export interface DebugRecognition {
  id: number
  text: string
  matched: string | null
  targets: string[]
  timestamp: number
}

interface UseSpeechOptions {
  mode: 'chinese' | 'english'
  /** 当前屏幕上的目标文字列表（实时更新） */
  getTargets: () => string[]
  /** 匹配成功回调 */
  onMatch: (text: string) => void
  /** 是否自动启动（默认 true） */
  autoStart?: boolean
}

const ASR_CONFIG: ASRConfig = {
  appId: import.meta.env.VITE_VOLCENGINE_APP_ID || '',
  accessToken: import.meta.env.VITE_VOLCENGINE_ACCESS_TOKEN || '',
  language: 'zh-CN',
  sampleRate: 16000,
  format: 'pcm',
}

/** 重连延迟（ms） */
const RECONNECT_DELAY = 1500

let debugId = 0

export function useSpeech({ mode, getTargets, onMatch, autoStart = true }: UseSpeechOptions) {
  const [asrState, setASRState] = useState<ASRState>('idle')
  const [debugLog, setDebugLog] = useState<DebugRecognition[]>([])
  const recorderRef = useRef<AudioRecorder | null>(null)
  const asrRef = useRef<DoubaoASR | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const shouldBeListening = useRef(false)
  /** 防止 startListening 重入（异步初始化期间的并发调用） */
  const isStartingRef = useRef(false)
  /** 最近已匹配的文字 + 时间戳，防止短时间内重复匹配同一个字 */
  const recentMatches = useRef<Map<string, number>>(new Map())
  const MATCH_COOLDOWN = 2000 // 同一个字 2 秒内不重复匹配

  const startListening = useCallback(async () => {
    // 防止重复启动：检查已有实例 + 异步初始化重入锁
    if (asrRef.current || recorderRef.current) return
    if (isStartingRef.current) return
    isStartingRef.current = true

    if (!ASR_CONFIG.appId || !ASR_CONFIG.accessToken) {
      console.warn('未配置豆包 ASR 凭证，语音识别不可用')
      setASRState('error')
      isStartingRef.current = false
      return
    }

    shouldBeListening.current = true
    setASRState('connecting')

    try {
      const config = { ...ASR_CONFIG, language: mode === 'chinese' ? 'zh-CN' as const : 'en-US' as const }

      const asr = new DoubaoASR(config, {
        onResult: (result) => {
          const targets = getTargets()
          const now = Date.now()

          // 清理过期的冷却记录
          for (const [key, ts] of recentMatches.current) {
            if (now - ts > MATCH_COOLDOWN) recentMatches.current.delete(key)
          }

          // 过滤掉冷却中的目标（刚被匹配过的字不参与再次匹配）
          const availableTargets = targets.filter(
            (t) => !recentMatches.current.has(t),
          )

          // 先用增量文本匹配，匹配不到再用完整文本
          const matched = matchSpeech(result.text, availableTargets, mode)
            ?? matchSpeech(result.fullText, availableTargets, mode)

          // 调试记录
          const entry: DebugRecognition = {
            id: debugId++,
            text: result.fullText || result.text,
            matched,
            targets: [...targets],
            timestamp: now,
          }
          setDebugLog((prev) => [entry, ...prev].slice(0, 8))

          if (matched) {
            // 记录冷却，防止同一个字被重复消费
            recentMatches.current.set(matched, now)
            onMatch(matched)
          }
        },
        onError: (error) => {
          console.error('ASR 错误:', error)
          setASRState('error')
          // 清理当前连接
          cleanupConnection()
          // 自动重连
          scheduleReconnect()
        },
        onOpen: () => {
          setASRState('listening')
        },
        onClose: () => {
          // 连接关闭后自动重连（如果应该继续监听）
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
        asr.sendAudio(pcmData)
      })
      recorderRef.current = recorder
    } catch (err) {
      console.error('启动语音识别失败:', err)
      setASRState('error')
      cleanupConnection()
      scheduleReconnect()
    } finally {
      isStartingRef.current = false
    }
  }, [mode, getTargets, onMatch])

  const cleanupConnection = useCallback(() => {
    asrRef.current?.disconnect()
    asrRef.current = null
    recorderRef.current?.stop()
    recorderRef.current = null
  }, [])

  const scheduleReconnect = useCallback(() => {
    if (!shouldBeListening.current) return
    if (reconnectTimer.current) return
    reconnectTimer.current = setTimeout(() => {
      reconnectTimer.current = null
      if (shouldBeListening.current) {
        startListening()
      }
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

  // 自动启动：组件挂载时开始监听
  useEffect(() => {
    if (autoStart) {
      startListening()
    }
    return () => {
      shouldBeListening.current = false
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current)
        reconnectTimer.current = null
      }
      cleanupConnection()
    }
  }, []) // 仅挂载/卸载时

  return { asrState, startListening, stopListening, debugLog }
}
