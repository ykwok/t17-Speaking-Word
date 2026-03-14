/**
 * 声纹引擎 - 注册声纹 + 实时分类说话人
 * 基于 MFCC 特征 + 余弦相似度
 */

import {
  extractMFCCFromPCM,
  averageMFCC,
  cosineSimilarity,
} from './DSP'

export type PlayerId = 'p1' | 'p2'
/** 声纹识别结果可能无法区分说话人 */
export type SpeakerId = PlayerId | 'unknown'

export interface VoiceprintProfile {
  playerId: PlayerId
  /** 多段采样的 MFCC 均值模板 */
  mfccTemplate: Float32Array
  /** 所有采样帧的 MFCC（用于更精确的比较） */
  allFrames: Float32Array[]
}

export interface SpeakerResult {
  speaker: PlayerId | 'unknown'
  /** 置信度 0-1 */
  confidence: number
  /** 与各玩家的相似度 */
  similarities: { p1: number; p2: number }
}

/** 声纹注册状态 */
export type RegistrationState = 'idle' | 'recording' | 'processing' | 'done' | 'error'

/** 分类结果缓冲区大小（用于平滑判定） */
const CLASSIFY_BUFFER_SIZE = 3
/** 两人相似度差值最小阈值，低于此值判定为 unknown */
const MIN_SIMILARITY_GAP = 0.08
/** 与自身模板的最低相似度，低于此值可能是噪声 */
const MIN_ABSOLUTE_SIMILARITY = 0.3

export class VoiceprintEngine {
  private profiles: Map<PlayerId, VoiceprintProfile> = new Map()
  /** 最近几次分类结果缓冲（用于平滑） */
  private classifyBuffer: SpeakerResult[] = []
  private sampleRate: number

  constructor(sampleRate = 16000) {
    this.sampleRate = sampleRate
  }

  /** 是否两个玩家都已注册 */
  isReady(): boolean {
    return this.profiles.has('p1') && this.profiles.has('p2')
  }

  /** 获取已注册的玩家 */
  getRegisteredPlayers(): PlayerId[] {
    return Array.from(this.profiles.keys())
  }

  /**
   * 注册声纹 - 从录音的 PCM 数据中提取特征模板
   * @param playerId 玩家ID
   * @param pcmSegments 多段 PCM Int16 录音数据
   * @returns 注册是否成功（提取到足够特征帧）
   */
  register(playerId: PlayerId, pcmSegments: Int16Array[]): boolean {
    const allFrames: Float32Array[] = []

    for (const segment of pcmSegments) {
      const frames = extractMFCCFromPCM(segment, this.sampleRate)
      allFrames.push(...frames)
    }

    if (allFrames.length < 5) {
      console.warn(`[VoiceprintEngine] ${playerId} 声纹采集帧数不足: ${allFrames.length}`)
      return false
    }

    const template = averageMFCC(allFrames)

    this.profiles.set(playerId, {
      playerId,
      mfccTemplate: template,
      allFrames,
    })

    console.log(`[VoiceprintEngine] ${playerId} 声纹注册成功，特征帧数: ${allFrames.length}`)
    return true
  }

  /**
   * 检测两个已注册声纹的区分度
   * @returns 区分度分数 0-1，越高越好；-1 表示未就绪
   */
  getDistinguishability(): number {
    const p1 = this.profiles.get('p1')
    const p2 = this.profiles.get('p2')
    if (!p1 || !p2) return -1

    return 1 - cosineSimilarity(p1.mfccTemplate, p2.mfccTemplate)
  }

  /**
   * 实时分类 - 判断一段音频属于哪个说话人
   * @param pcmData PCM Int16 音频帧
   * @returns 分类结果
   */
  classify(pcmData: Int16Array): SpeakerResult {
    const p1 = this.profiles.get('p1')
    const p2 = this.profiles.get('p2')

    if (!p1 || !p2) {
      return { speaker: 'unknown', confidence: 0, similarities: { p1: 0, p2: 0 } }
    }

    // 提取输入音频的 MFCC
    const inputFrames = extractMFCCFromPCM(pcmData, this.sampleRate)

    if (inputFrames.length === 0) {
      // 静音或噪声
      return { speaker: 'unknown', confidence: 0, similarities: { p1: 0, p2: 0 } }
    }

    const inputTemplate = averageMFCC(inputFrames)

    // 与两个模板的余弦相似度
    const simP1 = cosineSimilarity(inputTemplate, p1.mfccTemplate)
    const simP2 = cosineSimilarity(inputTemplate, p2.mfccTemplate)

    const similarities = { p1: simP1, p2: simP2 }

    // 判定逻辑
    const gap = Math.abs(simP1 - simP2)
    const maxSim = Math.max(simP1, simP2)

    // 最低相似度检查：都太低说明可能是噪声
    if (maxSim < MIN_ABSOLUTE_SIMILARITY) {
      return { speaker: 'unknown', confidence: 0, similarities }
    }

    // 差距太小无法区分
    if (gap < MIN_SIMILARITY_GAP) {
      return { speaker: 'unknown', confidence: gap, similarities }
    }

    const speaker: PlayerId = simP1 > simP2 ? 'p1' : 'p2'
    const confidence = gap // 差距越大越确定

    const result: SpeakerResult = { speaker, confidence, similarities }

    // 加入缓冲区做平滑
    this.classifyBuffer.push(result)
    if (this.classifyBuffer.length > CLASSIFY_BUFFER_SIZE) {
      this.classifyBuffer.shift()
    }

    return this.getSmoothedResult()
  }

  /** 平滑后的分类结果（多数投票） */
  private getSmoothedResult(): SpeakerResult {
    if (this.classifyBuffer.length === 0) {
      return { speaker: 'unknown', confidence: 0, similarities: { p1: 0, p2: 0 } }
    }

    // 最近 N 次的投票
    let p1Count = 0
    let p2Count = 0
    let totalConfidence = 0
    const lastSimilarities = this.classifyBuffer[this.classifyBuffer.length - 1].similarities

    for (const r of this.classifyBuffer) {
      if (r.speaker === 'p1') p1Count++
      else if (r.speaker === 'p2') p2Count++
      totalConfidence += r.confidence
    }

    const avgConfidence = totalConfidence / this.classifyBuffer.length

    if (p1Count > p2Count) {
      return { speaker: 'p1', confidence: avgConfidence, similarities: lastSimilarities }
    } else if (p2Count > p1Count) {
      return { speaker: 'p2', confidence: avgConfidence, similarities: lastSimilarities }
    }

    return { speaker: 'unknown', confidence: avgConfidence, similarities: lastSimilarities }
  }

  /** 清空分类缓冲（例如新一轮开始时） */
  resetBuffer() {
    this.classifyBuffer = []
  }

  /** 清空所有注册数据 */
  reset() {
    this.profiles.clear()
    this.classifyBuffer = []
  }
}
