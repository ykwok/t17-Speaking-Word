/**
 * 对战判定器 - 合并声纹分类结果和 ASR 识别结果，判定得分
 */

import type { PlayerId, SpeakerId } from '../speech/VoiceprintEngine'
import type { BattleMode } from '../store/battleStore'

export interface AnswerEvent {
  playerId: SpeakerId
  text: string
  timestamp: number // performance.now()
  confidence: number
}

export interface JudgeResult {
  playerId: PlayerId
  matchedText: string
  isFirstStrike: boolean
  timestamp: number
}

/** 抢答模式下的判定窗口（ms） */
const FIRST_STRIKE_WINDOW = 300

export class BattleJudge {
  private mode: BattleMode
  /** 抢答模式下，已被答对的气球文字 → 时间戳 */
  private answeredTexts: Map<string, { playerId: PlayerId; timestamp: number }> = new Map()
  /** 结果回调 */
  private onJudge: (result: JudgeResult) => void

  constructor(mode: BattleMode, onJudge: (result: JudgeResult) => void) {
    this.mode = mode
    this.onJudge = onJudge
  }

  /**
   * 提交一次回答事件
   * @param event 包含说话人、识别文字、时间戳
   * @param p1Texts P1 的活跃气球文字列表（独立模式）
   * @param p2Texts P2 的活跃气球文字列表（独立模式）
   * @param sharedTexts 共享气球文字列表（抢答模式）
   */
  submit(
    event: AnswerEvent,
    p1Texts: string[],
    p2Texts: string[],
    sharedTexts: string[],
  ) {
    if (event.playerId === 'unknown') return

    // 经过上面的检查，playerId 已被收窄为 PlayerId ('p1' | 'p2')
    const confirmedEvent = event as AnswerEvent & { playerId: PlayerId }

    if (this.mode === 'independent') {
      this.judgeIndependent(confirmedEvent, confirmedEvent.playerId === 'p1' ? p1Texts : p2Texts)
    } else {
      this.judgeShared(confirmedEvent, sharedTexts)
    }
  }

  /** 独立模式判定：玩家只能答自己的气球 */
  private judgeIndependent(event: AnswerEvent & { playerId: PlayerId }, playerTexts: string[]) {
    if (playerTexts.includes(event.text)) {
      this.onJudge({
        playerId: event.playerId,
        matchedText: event.text,
        isFirstStrike: false,
        timestamp: event.timestamp,
      })
    }
  }

  /** 抢答模式判定：先到者得分，窗口内第二人也得分但非先手 */
  private judgeShared(event: AnswerEvent & { playerId: PlayerId }, sharedTexts: string[]) {
    if (!sharedTexts.includes(event.text)) return

    const existing = this.answeredTexts.get(event.text)

    if (!existing) {
      // 第一个答对：先手得分
      this.answeredTexts.set(event.text, {
        playerId: event.playerId,
        timestamp: event.timestamp,
      })
      this.onJudge({
        playerId: event.playerId,
        matchedText: event.text,
        isFirstStrike: true,
        timestamp: event.timestamp,
      })
    } else if (
      existing.playerId !== event.playerId &&
      event.timestamp - existing.timestamp <= FIRST_STRIKE_WINDOW
    ) {
      // 窗口内第二人也答对：得分但非先手
      this.onJudge({
        playerId: event.playerId,
        matchedText: event.text,
        isFirstStrike: false,
        timestamp: event.timestamp,
      })
    }
    // 超出窗口的回答不再计分
  }

  /** 清除已答记录（气球被移除时调用） */
  clearText(text: string) {
    this.answeredTexts.delete(text)
  }

  /** 重置 */
  reset() {
    this.answeredTexts.clear()
  }
}
