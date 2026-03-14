/** 豆包 ASR 配置 */
export const ASR_CONFIG = {
  /** 流式大模型 ASR WebSocket 地址 */
  wsUrl: 'wss://openspeech.bytedance.com/api/v3/sauc/bigmodel',
  /** 集群名称 */
  cluster: 'volcengine_streaming_common',
  /** 采样率 */
  sampleRate: 16000,
  /** 单次语音最大时长 (ms) */
  maxSpeechDuration: 60000,
  /** 静音检测时长 (ms) */
  silenceDuration: 500,
} as const
