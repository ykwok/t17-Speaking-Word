/**
 * 声纹注册 Hook - 管理声纹录音和注册流程
 */

import { useState, useRef, useCallback } from 'react'
import { VoiceprintEngine, type PlayerId, type RegistrationState } from '../speech/VoiceprintEngine'

const TARGET_SAMPLE_RATE = 16000
/** 每次录音时长（ms） */
const RECORD_DURATION = 4000

export interface VoiceprintHookResult {
  /** 声纹引擎实例（供对战使用） */
  engine: VoiceprintEngine
  /** P1 注册状态 */
  p1State: RegistrationState
  /** P2 注册状态 */
  p2State: RegistrationState
  /** 当前录音进度 0-100 */
  recordProgress: number
  /** 两人声纹区分度 0-1，越高越好 */
  distinguishability: number
  /** 开始为某个玩家录制声纹 */
  startRecording: (playerId: PlayerId) => Promise<void>
  /** 停止当前录音 */
  stopRecording: () => void
  /** 是否两人都已注册完成 */
  isReady: boolean
  /** 重置所有 */
  reset: () => void
}

export function useVoiceprint(): VoiceprintHookResult {
  const engineRef = useRef(new VoiceprintEngine(TARGET_SAMPLE_RATE))
  const [p1State, setP1State] = useState<RegistrationState>('idle')
  const [p2State, setP2State] = useState<RegistrationState>('idle')
  const [recordProgress, setRecordProgress] = useState(0)
  const [distinguishability, setDistinguishability] = useState(0)
  const [isReady, setIsReady] = useState(false)

  const streamRef = useRef<MediaStream | null>(null)
  const contextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const recordingRef = useRef(false)

  const stopRecording = useCallback(() => {
    recordingRef.current = false
    processorRef.current?.disconnect()
    sourceRef.current?.disconnect()
    contextRef.current?.close()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    processorRef.current = null
    sourceRef.current = null
    contextRef.current = null
    streamRef.current = null
  }, [])

  const startRecording = useCallback(async (playerId: PlayerId) => {
    const setState = playerId === 'p1' ? setP1State : setP2State

    try {
      setState('recording')
      setRecordProgress(0)

      // 获取麦克风
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      })
      streamRef.current = stream

      const audioContext = new AudioContext()
      contextRef.current = audioContext
      const nativeSampleRate = audioContext.sampleRate

      const source = audioContext.createMediaStreamSource(stream)
      sourceRef.current = source

      const processor = audioContext.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      // 收集 PCM 数据
      const pcmBuffers: Int16Array[] = []
      const startTime = Date.now()
      recordingRef.current = true

      processor.onaudioprocess = (e) => {
        if (!recordingRef.current) return

        const float32 = e.inputBuffer.getChannelData(0)

        // 降采样到 16000Hz
        const ratio = nativeSampleRate / TARGET_SAMPLE_RATE
        const newLength = Math.round(float32.length / ratio)
        const resampled = new Float32Array(newLength)
        for (let i = 0; i < newLength; i++) {
          const srcIdx = i * ratio
          const low = Math.floor(srcIdx)
          const high = Math.min(low + 1, float32.length - 1)
          const frac = srcIdx - low
          resampled[i] = float32[low] * (1 - frac) + float32[high] * frac
        }

        // Float32 → Int16
        const pcm16 = new Int16Array(resampled.length)
        for (let i = 0; i < resampled.length; i++) {
          const s = Math.max(-1, Math.min(1, resampled[i]))
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
        }
        pcmBuffers.push(pcm16)

        // 更新进度
        const elapsed = Date.now() - startTime
        const progress = Math.min(100, (elapsed / RECORD_DURATION) * 100)
        setRecordProgress(Math.round(progress))

        // 录够时长自动停止
        if (elapsed >= RECORD_DURATION) {
          recordingRef.current = false
          stopRecording()

          // 处理声纹
          setState('processing')

          const success = engineRef.current.register(playerId, pcmBuffers)
          if (success) {
            setState('done')

            // 检查是否两人都完成了
            if (engineRef.current.isReady()) {
              const dist = engineRef.current.getDistinguishability()
              setDistinguishability(dist)
              setIsReady(true)
            }
          } else {
            setState('error')
          }
        }
      }

      source.connect(processor)
      processor.connect(audioContext.destination)
    } catch (err) {
      console.error('声纹录音失败:', err)
      setState('error')
      stopRecording()
    }
  }, [stopRecording])

  const reset = useCallback(() => {
    stopRecording()
    engineRef.current.reset()
    setP1State('idle')
    setP2State('idle')
    setRecordProgress(0)
    setDistinguishability(0)
    setIsReady(false)
  }, [stopRecording])

  return {
    engine: engineRef.current,
    p1State,
    p2State,
    recordProgress,
    distinguishability,
    startRecording,
    stopRecording,
    isReady,
    reset,
  }
}
