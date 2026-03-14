import { useState, useRef, useCallback } from 'react'
import { matchSpeech } from '../speech/SpeechMatcher'
import { useBaseASR } from './useBaseASR'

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
  getTargets: () => string[]
  onMatch: (text: string) => void
  autoStart?: boolean
}

const MATCH_COOLDOWN = 2000
let debugId = 0

export function useSpeech({ mode, getTargets, onMatch, autoStart = true }: UseSpeechOptions) {
  const [debugLog, setDebugLog] = useState<DebugRecognition[]>([])
  const recentMatches = useRef<Map<string, number>>(new Map())

  const handleResult = useCallback((result: { text: string; fullText: string }) => {
    const targets = getTargets()
    const now = Date.now()

    // 清理过期冷却
    for (const [key, ts] of recentMatches.current) {
      if (now - ts > MATCH_COOLDOWN) recentMatches.current.delete(key)
    }

    const availableTargets = targets.filter((t) => !recentMatches.current.has(t))

    // 增量 + 全文双重匹配
    const matched = matchSpeech(result.text, availableTargets, mode)
      ?? matchSpeech(result.fullText, availableTargets, mode)

    // 调试记录
    setDebugLog((prev) => [{
      id: debugId++,
      text: result.fullText || result.text,
      matched,
      targets: [...targets],
      timestamp: now,
    }, ...prev].slice(0, 8))

    if (matched) {
      recentMatches.current.set(matched, now)
      onMatch(matched)
    }
  }, [mode, getTargets, onMatch])

  const { asrState, startListening, stopListening } = useBaseASR({
    mode,
    onResult: handleResult,
    autoStart,
  })

  return { asrState, startListening, stopListening, debugLog }
}
