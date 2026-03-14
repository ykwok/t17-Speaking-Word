/**
 * 对战结算页面 - 并排对比两名玩家数据
 */

import { useMemo } from 'react'
import { useBattleStore } from '../../store/battleStore'
import { useGameStore } from '../../store/gameStore'
import type { PlayerState } from '../../store/battleStore'

function getWinnerText(winner: 'p1' | 'p2' | 'draw'): string {
  if (winner === 'p1') return '🏆 玩家 1 获胜！'
  if (winner === 'p2') return '🏆 玩家 2 获胜！'
  return '🤝 平局！旗鼓相当！'
}

function getEncouragement(winner: 'p1' | 'p2' | 'draw'): string {
  if (winner === 'draw') return '你们都很厉害，再来一局决胜负！'
  return '恭喜赢家！输了的也不要灰心哦！'
}

interface StatRowProps {
  label: string
  p1Value: string | number
  p2Value: string | number
  highlight?: 'higher' | 'lower' // higher = 越大越好，lower = 越小越好
}

function StatRow({ label, p1Value, p2Value, highlight = 'higher' }: StatRowProps) {
  const p1Num = typeof p1Value === 'number' ? p1Value : 0
  const p2Num = typeof p2Value === 'number' ? p2Value : 0

  let p1Win = false
  let p2Win = false
  if (highlight === 'higher') {
    p1Win = p1Num > p2Num
    p2Win = p2Num > p1Num
  } else {
    p1Win = p1Num < p2Num
    p2Win = p2Num < p1Num
  }

  return (
    <div className="flex items-center py-2">
      <div className={`flex-1 text-right text-lg font-bold ${p1Win ? 'text-blue-600' : 'text-gray-600'}`}>
        {p1Value} {p1Win && '👑'}
      </div>
      <div className="w-24 text-center text-sm text-gray-400 font-semibold">{label}</div>
      <div className={`flex-1 text-left text-lg font-bold ${p2Win ? 'text-orange-600' : 'text-gray-600'}`}>
        {p2Win && '👑'} {p2Value}
      </div>
    </div>
  )
}

export default function BattleResultScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const result = useBattleStore((s) => s.getBattleResult())
  const battleMode = useBattleStore((s) => s.battleMode)

  const p1Accuracy = result.p1.totalPopped + result.p1.totalEscaped > 0
    ? Math.round((result.p1.totalPopped / (result.p1.totalPopped + result.p1.totalEscaped)) * 100)
    : 0
  const p2Accuracy = result.p2.totalPopped + result.p2.totalEscaped > 0
    ? Math.round((result.p2.totalPopped / (result.p2.totalPopped + result.p2.totalEscaped)) * 100)
    : 0

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#EDE9FE] via-[#F5F3FF] to-[#FFF8F0] p-6">
      <div className="bg-white/85 backdrop-blur rounded-3xl p-8 shadow-xl max-w-lg w-full mx-4">
        {/* 标题 */}
        <h2 className="text-3xl font-bold text-center text-[#7C3AED] mb-2" style={{ fontFamily: "'ZCOOL KuaiLe', cursive" }}>
          ⚔️ 对战结果
        </h2>
        <p className="text-center text-lg font-bold text-gray-600 mb-1">
          {getWinnerText(result.winner)}
        </p>
        <p className="text-center text-sm text-gray-400 mb-6">
          {getEncouragement(result.winner)}
        </p>

        {/* 玩家头像区 */}
        <div className="flex justify-around mb-4">
          <div className="text-center">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg mx-auto ${
              result.winner === 'p1' ? 'bg-blue-500 ring-4 ring-yellow-400' : 'bg-blue-400'
            }`}>
              P1
            </div>
            <div className="text-3xl font-black text-blue-600 mt-2 font-['Nunito']">{result.p1.score}</div>
            <div className="text-xs text-gray-400">总分</div>
          </div>
          <div className="text-4xl text-gray-300 font-bold self-center">VS</div>
          <div className="text-center">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg mx-auto ${
              result.winner === 'p2' ? 'bg-orange-500 ring-4 ring-yellow-400' : 'bg-orange-400'
            }`}>
              P2
            </div>
            <div className="text-3xl font-black text-orange-600 mt-2 font-['Nunito']">{result.p2.score}</div>
            <div className="text-xs text-gray-400">总分</div>
          </div>
        </div>

        {/* 数据对比 */}
        <div className="border-t border-gray-100 pt-4 space-y-0">
          <StatRow label="答对" p1Value={result.p1.totalPopped} p2Value={result.p2.totalPopped} />
          <StatRow label="漏掉" p1Value={result.p1.totalEscaped} p2Value={result.p2.totalEscaped} highlight="lower" />
          <StatRow label="正确率" p1Value={`${p1Accuracy}%`} p2Value={`${p2Accuracy}%`} />
          <StatRow label="最高连击" p1Value={result.p1.maxCombo} p2Value={result.p2.maxCombo} />
          {battleMode === 'shared' && (
            <StatRow label="抢先" p1Value={result.p1.firstStrikes} p2Value={result.p2.firstStrikes} />
          )}
        </div>

        {/* 游戏时长 */}
        <div className="text-center text-xs text-gray-400 mt-4">
          游戏时长: {Math.round(result.duration)}秒
        </div>

        {/* 按钮 */}
        <div className="flex gap-4 justify-center mt-6">
          <button
            onClick={() => setScreen('voiceprint')}
            className="px-8 py-3 bg-gradient-to-r from-[#6BCB77] to-[#4CAF50] text-white text-lg font-bold rounded-full shadow-[#6BCB77]/40 shadow-md btn-bounce hover:scale-105 active:scale-95"
          >
            再来一局
          </button>
          <button
            onClick={() => setScreen('home')}
            className="px-8 py-3 bg-white border-2 border-gray-200 text-[#636E72] text-lg font-bold rounded-full shadow-md btn-bounce hover:scale-105 active:scale-95"
          >
            返回主页
          </button>
        </div>
      </div>
    </div>
  )
}
