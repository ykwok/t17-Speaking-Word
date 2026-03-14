/**
 * 双人对战分数 HUD - 显示两名玩家的分数、连击、生命值
 */

import { useBattleStore } from '../../store/battleStore'
import type { PlayerId } from '../../speech/VoiceprintEngine'

interface PlayerHUDProps {
  playerId: PlayerId
  side: 'left' | 'right'
  currentSpeaker: PlayerId | 'unknown'
}

function PlayerHUD({ playerId, side, currentSpeaker }: PlayerHUDProps) {
  const player = useBattleStore((s) => s[playerId])
  const isP1 = playerId === 'p1'
  const isSpeaking = currentSpeaker === playerId

  const color = isP1 ? 'blue' : 'orange'
  const label = isP1 ? 'P1' : 'P2'

  return (
    <div
      className={`absolute top-0 ${side === 'left' ? 'left-0' : 'right-0'} p-3 pointer-events-none`}
      style={{ width: '50%' }}
    >
      <div className={`flex ${side === 'right' ? 'flex-row-reverse' : 'flex-row'} items-start gap-3`}>
        {/* 玩家标识 */}
        <div className={`flex flex-col items-center ${isSpeaking ? 'animate-pulse' : ''}`}>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg ${
            isP1 ? 'bg-blue-500' : 'bg-orange-500'
          }`}>
            {label}
          </div>
          {isSpeaking && (
            <div className={`text-[10px] mt-0.5 font-bold ${
              isP1 ? 'text-blue-500' : 'text-orange-500'
            }`}>
              说话中
            </div>
          )}
        </div>

        {/* 分数和连击 */}
        <div className={`${side === 'right' ? 'text-right' : 'text-left'}`}>
          <div className={`text-2xl font-bold drop-shadow ${
            isP1 ? 'text-blue-600' : 'text-orange-600'
          }`}>
            {player.score}
          </div>
          {player.combo > 1 && (
            <div className={`text-xs font-bold ${
              isP1 ? 'text-blue-400' : 'text-orange-400'
            }`}>
              {player.combo}x 连击
            </div>
          )}
        </div>

        {/* 生命值 */}
        <div className="flex gap-0.5 mt-1">
          {Array.from({ length: player.lives }, (_, i) => (
            <span key={i} className="text-sm">❤️</span>
          ))}
        </div>
      </div>
    </div>
  )
}

interface BattleScoreBoardProps {
  currentSpeaker: PlayerId | 'unknown'
}

export default function BattleScoreBoard({ currentSpeaker }: BattleScoreBoardProps) {
  const battleMode = useBattleStore((s) => s.battleMode)
  const timeLeft = useBattleStore((s) => s.timeLeft)
  const difficulty = useBattleStore((s) => s.difficulty)

  return (
    <>
      <PlayerHUD playerId="p1" side="left" currentSpeaker={currentSpeaker} />
      <PlayerHUD playerId="p2" side="right" currentSpeaker={currentSpeaker} />

      {/* 中间倒计时 */}
      {timeLeft > 0 && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className={`px-4 py-1.5 rounded-full text-white font-bold text-lg shadow-lg ${
            timeLeft <= 10 ? 'bg-red-500 animate-pulse' : 'bg-black/40'
          }`}>
            {Math.ceil(timeLeft)}s
          </div>
        </div>
      )}

      {/* 抢答模式标识 */}
      {battleMode === 'shared' && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="px-3 py-1 rounded-full bg-purple-500/80 text-white text-xs font-bold">
            ⚡ 抢答模式
          </div>
        </div>
      )}
    </>
  )
}
