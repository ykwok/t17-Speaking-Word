/**
 * ASR 基础 Hook — useSpeech 和 useBattleSpeech 的公共逻辑
 *
 * 负责：WebSocket 连接管理、麦克风录音、重连、生命周期清理
 * 不负责：识别结果的匹配逻辑（由上层 Hook 通过回调处理）
 */

import { useState, useRef, useCallback, useEffect } from 'react'
import { AudioRecorder } from '../speech/AudioRecorder'
import { DoubaoASR } from '../speech/DoubaoASR'
import type { ASRState, ASRConfig, RecognitionResult } from '../speech/types'

/** ASR 凭证配置（从环境变量读取） */
const BASE_ASR_CONFIG: ASRConfig = {
  appId: import.meta.env.VITE_VOLCENGINE_APP_ID || '',
  accessToken: import.meta.env.VITE_VOLCENGINE_ACCESS_TOKEN || '',
  language: 'zh-CN',
  sampleRate: 16000,
  format: 'pcm',
}

const RECONNECT_DELAY = 1500

export interface UseBaseASROptions {
  /** 语言模式 */
  mode: 'chinese' | 'english'
  /** 识别结果回调 */
  onResult: (result: RecognitionResult) => void
  /** 音频帧回调（声纹分类等额外处理） */
  onAudioData?: (pcmData: ArrayBuffer) => void
  /** 是否自动启动 */
  autoStart?: boolean
}

export interface UseBaseASRReturn {
  asrState: ASRState
  startListening: () => Promise<void>
  stopListening: () => void
}

export function useBaseASR({
  mode,
  onResult,
  onAudioData,
  autoStart = true,
}: UseBaseASROptions): UseBaseASRReturn {
  const [asrState, setASRState] = useState<ASRState>('idle')
  const recorderRef = useRef<AudioRecorder | null>(null)
  const asrRef = useRef<DoubaoASR | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const shouldBeListening = useRef(false)
  const isStartingRef = useRef(false)

  // 用 ref 持有最新的回调，避免闭包陈旧问题
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult
  const onAudioDataRef = useRef(onAudioData)
  onAudioDataRef.current = onAudioData

  const cleanupConnection = useCallback(() => {
    asrRef.current?.disconnect()
    asrRef.current = null
    recorderRef.current?.stop()
    recorderRef.current = null
  }, [])

  const startListening = useCallback(async () => {
    if (asrRef.current || recorderRef.current) return
    if (isStartingRef.current) return
    isStartingRef.current = true

    if (!BASE_ASR_CONFIG.appId || !BASE_ASR_CONFIG.accessToken) {
      console.warn('未配置豆包 ASR 凭证，语音识别不可用')
      setASRState('error')
      isStartingRef.current = false
      return
    }

    shouldBeListening.current = true
    setASRState('connecting')

    try {
      const config = {
        ...BASE_ASR_CONFIG,
        language: mode === 'chinese' ? 'zh-CN' as const : 'en-US' as const,
      }

      const asr = new DoubaoASR(config, {
        onResult: (result) => onResultRef.current(result),
        onError: (error) => {
          console.error('ASR 错误:', error)
          setASRState('error')
          cleanupConnection()
          scheduleReconnect()
        },
        onOpen: () => setASRState('listening'),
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
        asr.sendAudio(pcmData)
        onAudioDataRef.current?.(pcmData)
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
  }, [mode, cleanupConnection])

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
  }, []) // 仅挂载/卸载

  return { asrState, startListening, stopListening }
}
