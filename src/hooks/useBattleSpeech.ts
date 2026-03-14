/**
 * 对战语音识别 Hook
 * 基于 useBaseASR + 声纹分流
 */

import { useState, useRef, useCallback } from 'react'
import { matchSpeech } from '../speech/SpeechMatcher'
import { VoiceprintEngine, type PlayerId, type SpeakerResult } from '../speech/VoiceprintEngine'
import { useBaseASR } from './useBaseASR'

/** 声纹分类所需的最小 PCM 样本数（约 200ms @ 16kHz） */
const CLASSIFY_MIN_SAMPLES = 3200
const MATCH_COOLDOWN = 2000

export interface BattleSpeechMatch {
  text: string
  speaker: PlayerId
  confidence: number
  timestamp: number
}

interface UseBattleSpeechOptions {
  mode: 'chinese' | 'english'
  voiceprintEngine: VoiceprintEngine
  getP1Targets: () => string[]
  getP2Targets: () => string[]
  getSharedTargets: () => string[]
  onMatch: (match: BattleSpeechMatch) => void
  autoStart?: boolean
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
  const [currentSpeaker, setCurrentSpeaker] = useState<PlayerId | 'unknown'>('unknown')
  const recentMatches = useRef<Map<string, number>>(new Map())

  /** 声纹分类状态 */
  const classifyBuffer = useRef<Int16Array[]>([])
  const lastClassifyTime = useRef(0)
  const latestSpeaker = useRef<SpeakerResult>({ speaker: 'unknown', confidence: 0, similarities: { p1: 0, p2: 0 } })

  /** 已在当前 utterance 中消费过的词 */
  const consumedInUtterance = useRef<Set<string>>(new Set())

  /** ASR 识别结果处理 */
  const handleResult = useCallback((result: { text: string; fullText: string; isFinal: boolean }) => {
    const now = Date.now()

    for (const [key, ts] of recentMatches.current) {
      if (now - ts > MATCH_COOLDOWN) recentMatches.current.delete(key)
    }

    const speaker = latestSpeaker.current.speaker
    if (speaker === 'unknown') return

    const consumed = consumedInUtterance.current
    const p1Targets = getP1Targets().filter((t) => !recentMatches.current.has(`p1:${t}`) && !consumed.has(t))
    const p2Targets = getP2Targets().filter((t) => !recentMatches.current.has(`p2:${t}`) && !consumed.has(t))
    const sharedTargets = getSharedTargets().filter((t) => !recentMatches.current.has(`shared:${t}`) && !consumed.has(t))

    const allTargets = [...new Set([
      ...(speaker === 'p1' ? p1Targets : []),
      ...(speaker === 'p2' ? p2Targets : []),
      ...sharedTargets,
    ])]

    const matched = matchSpeech(result.text, allTargets, mode)
      ?? matchSpeech(result.fullText, allTargets, mode)

    if (matched) {
      const cooldownKey = sharedTargets.includes(matched) ? `shared:${matched}` : `${speaker}:${matched}`
      recentMatches.current.set(cooldownKey, now)
      consumed.add(matched)
      onMatch({
        text: matched,
        speaker,
        confidence: latestSpeaker.current.confidence,
        timestamp: performance.now(),
      })
    }

    if (result.isFinal) {
      consumed.clear()
    }
  }, [mode, getP1Targets, getP2Targets, getSharedTargets, onMatch])

  /** 音频帧处理：声纹分类 */
  const handleAudioData = useCallback((pcmData: ArrayBuffer) => {
    const pcm16 = new Int16Array(pcmData)
    classifyBuffer.current.push(pcm16)

    const now = performance.now()
    if (now - lastClassifyTime.current >= 200) {
      lastClassifyTime.current = now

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
  }, [voiceprintEngine])

  const { asrState, startListening, stopListening } = useBaseASR({
    mode,
    onResult: handleResult,
    onAudioData: handleAudioData,
    autoStart,
  })

  return { asrState, currentSpeaker, startListening, stopListening }
}
