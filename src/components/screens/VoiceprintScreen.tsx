/**
 * 声纹注册页面 - 两名玩家依次录制声纹
 */

import { useGameStore } from '../../store/gameStore'
import { useVoiceprint } from '../../hooks/useVoiceprint'
import type { PlayerId, RegistrationState } from '../../speech/VoiceprintEngine'

/** 全局声纹引擎实例（跨页面共享） */
import { VoiceprintEngine } from '../../speech/VoiceprintEngine'
export let sharedVoiceprintEngine: VoiceprintEngine | null = null

const SAMPLE_TEXTS = ['大 小 人 口 天', '山 水 火 木 土', '日 月 风 雨 雪']

function getStateLabel(state: RegistrationState): string {
  switch (state) {
    case 'idle': return '等待录音'
    case 'recording': return '录音中...'
    case 'processing': return '分析声纹...'
    case 'done': return '注册成功'
    case 'error': return '录音失败，请重试'
  }
}

function getStateColor(state: RegistrationState): string {
  switch (state) {
    case 'idle': return 'text-gray-400'
    case 'recording': return 'text-red-500'
    case 'processing': return 'text-amber-500'
    case 'done': return 'text-green-500'
    case 'error': return 'text-red-500'
  }
}

interface PlayerCardProps {
  playerId: PlayerId
  label: string
  color: string
  bgColor: string
  state: RegistrationState
  progress: number
  onStart: () => void
}

function PlayerCard({ playerId, label, color, bgColor, state, progress, onStart }: PlayerCardProps) {
  const isRecording = state === 'recording'
  const isDone = state === 'done'
  const canRecord = state === 'idle' || state === 'error'

  return (
    <div className={`rounded-3xl p-6 ${bgColor} shadow-lg`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-xl font-bold ${color}`}>{label}</h3>
        <span className={`text-sm font-semibold ${getStateColor(state)}`}>
          {getStateLabel(state)}
        </span>
      </div>

      {/* 朗读提示 */}
      <div className="bg-white/60 rounded-xl p-4 mb-4">
        <p className="text-xs text-gray-500 mb-2">请大声朗读以下内容：</p>
        <p className="text-xl font-bold text-gray-700 tracking-widest text-center">
          {SAMPLE_TEXTS[playerId === 'p1' ? 0 : 1]}
        </p>
      </div>

      {/* 录音进度条 */}
      {isRecording && (
        <div className="mb-4">
          <div className="w-full bg-white/40 rounded-full h-3">
            <div
              className="bg-red-400 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-xs text-gray-500">录音进度</span>
            <span className="text-xs text-gray-500">{progress}%</span>
          </div>
        </div>
      )}

      {/* 录音按钮 */}
      {canRecord && (
        <button
          onClick={onStart}
          className={`w-full py-3 rounded-2xl text-white text-lg font-bold transition-all hover:scale-105 active:scale-95 shadow-md ${
            playerId === 'p1'
              ? 'bg-blue-500 hover:bg-blue-600 shadow-blue-200'
              : 'bg-orange-500 hover:bg-orange-600 shadow-orange-200'
          }`}
        >
          {state === 'error' ? '重新录音' : '开始录音'}
        </button>
      )}

      {/* 完成标记 */}
      {isDone && (
        <div className="text-center py-3">
          <span className="text-3xl">✅</span>
        </div>
      )}

      {/* 脉冲动画 */}
      {isRecording && (
        <div className="flex justify-center mt-3 gap-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-2 bg-red-400 rounded-full animate-pulse"
              style={{
                height: `${12 + Math.random() * 20}px`,
                animationDelay: `${i * 0.15}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function VoiceprintScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const {
    engine, p1State, p2State,
    recordProgress, distinguishability,
    startRecording, isReady, reset,
  } = useVoiceprint()

  const handleStartBattle = () => {
    // 将声纹引擎实例共享给对战页面
    sharedVoiceprintEngine = engine
    setScreen('battle')
  }

  const lowDistinguishability = isReady && distinguishability < 0.15

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#EDE9FE] via-[#F5F3FF] to-[#FFF8F0] p-6 overflow-y-auto">
      {/* 标题 */}
      <div className="mb-6 text-center">
        <div className="text-4xl mb-2">🎤</div>
        <h1 className="text-2xl font-extrabold text-[#7C3AED]" style={{ fontFamily: "'ZCOOL KuaiLe', cursive" }}>声纹注册</h1>
        <p className="text-sm text-[#636E72] mt-1">每位玩家朗读一段文字，系统记住你的声音</p>
      </div>

      {/* 两个玩家卡片 */}
      <div className="w-full max-w-md space-y-4">
        <PlayerCard
          playerId="p1"
          label="玩家 1 (蓝)"
          color="text-blue-600"
          bgColor="bg-blue-50/80"
          state={p1State}
          progress={p1State === 'recording' ? recordProgress : 0}
          onStart={() => startRecording('p1')}
        />

        <PlayerCard
          playerId="p2"
          label="玩家 2 (橙)"
          color="text-orange-600"
          bgColor="bg-orange-50/80"
          state={p2State}
          progress={p2State === 'recording' ? recordProgress : 0}
          onStart={() => startRecording('p2')}
        />
      </div>

      {/* 区分度提示 */}
      {isReady && (
        <div className={`mt-4 px-6 py-3 rounded-2xl text-center ${
          lowDistinguishability ? 'bg-amber-100' : 'bg-green-100'
        }`}>
          <p className={`text-sm font-semibold ${
            lowDistinguishability ? 'text-amber-700' : 'text-green-700'
          }`}>
            {lowDistinguishability
              ? `⚠️ 两人声纹相似度较高（区分度 ${(distinguishability * 100).toFixed(0)}%），识别可能不太准确`
              : `✅ 声纹区分度良好（${(distinguishability * 100).toFixed(0)}%）`
            }
          </p>
        </div>
      )}

      {/* 按钮区 */}
      <div className="flex gap-4 mt-6">
        <button
          onClick={() => { reset(); setScreen('battle-lobby') }}
          className="btn-bounce px-8 py-3 bg-white border-2 border-gray-200 text-[#636E72] font-bold rounded-full shadow-md transition-all hover:scale-105 active:scale-95"
        >
          返回
        </button>

        {isReady && (
          <button
            onClick={handleStartBattle}
            className="btn-bounce px-12 py-3 bg-gradient-to-r from-[#6BCB77] to-[#4CAF50] hover:from-[#5BB868] hover:to-[#43A047] text-white text-lg font-bold rounded-full shadow-lg shadow-[#6BCB77]/40 hover:shadow-xl transition-all hover:scale-105 active:scale-95"
          >
            开始对战！
          </button>
        )}

        {isReady && (
          <button
            onClick={reset}
            className="btn-bounce px-6 py-3 bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#7C3AED] font-bold rounded-full shadow-md transition-all hover:scale-105 active:scale-95"
          >
            重录
          </button>
        )}
      </div>
    </div>
  )
}
