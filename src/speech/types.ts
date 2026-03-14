/** ASR 连接状态 */
export type ASRState = 'idle' | 'connecting' | 'listening' | 'error'

/** 识别结果 */
export interface RecognitionResult {
  /** 识别文本（增量部分） */
  text: string
  /** 当前 utterance 的完整累积文本 */
  fullText: string
  /** 是否为最终结果（非中间结果） */
  isFinal: boolean
  /** 置信度 0-1 */
  confidence: number
}

/** ASR 配置 */
export interface ASRConfig {
  /** 火山引擎 App ID */
  appId: string
  /** Access Token */
  accessToken: string
  /** 语言：中文/英文 */
  language: 'zh-CN' | 'en-US'
  /** 采样率 */
  sampleRate: 16000
  /** 编码格式 */
  format: 'pcm'
}

/** 语音识别回调 */
export interface SpeechCallbacks {
  onResult: (result: RecognitionResult) => void
  onStateChange: (state: ASRState) => void
  onError: (error: string) => void
}
