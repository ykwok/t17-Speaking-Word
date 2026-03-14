import { useGameStore } from '../../store/gameStore'

function getEncouragement(accuracy: number): string {
  if (accuracy >= 90) return '太棒了！你是识字小天才！🏆'
  if (accuracy >= 70) return '很不错！继续加油哦！⭐'
  if (accuracy >= 50) return '还可以，多练练会更好！💪'
  return '没关系，下次一定行！🌈'
}

function getStarRating(accuracy: number): { filled: number; total: number } {
  if (accuracy >= 80) return { filled: 3, total: 3 }
  if (accuracy >= 50) return { filled: 2, total: 3 }
  return { filled: 1, total: 3 }
}

export default function ResultScreen() {
  const { score, totalPopped, totalEscaped, startGame, setScreen } = useGameStore()
  const total = totalPopped + totalEscaped
  const accuracy = total > 0 ? Math.round((totalPopped / total) * 100) : 0
  const stars = getStarRating(accuracy)

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#FFF0DD] to-[#FFF8F0]">
      <div className="bg-white/80 backdrop-blur rounded-3xl p-10 shadow-xl max-w-md w-full mx-4 text-center">
        <h2 className="text-3xl font-bold text-[#FF8C42] mb-6" style={{ fontFamily: "'ZCOOL KuaiLe', cursive" }}>游戏结束</h2>

        {/* 星级评价 */}
        <div className="text-4xl mb-4 flex justify-center gap-2">
          {Array.from({ length: stars.total }, (_, i) => (
            <span key={i} className={i < stars.filled ? '' : 'opacity-30'}>⭐</span>
          ))}
        </div>

        {/* 分数 */}
        <div className="text-6xl font-black text-[#FF8C42] font-['Nunito'] mb-2">{score}</div>
        <div className="text-gray-400 mb-6">总得分</div>

        {/* 统计 */}
        <div className="flex justify-around mb-6 text-center">
          <div>
            <div className="text-2xl font-bold text-[#6BCB77] font-['Nunito']">{totalPopped}</div>
            <div className="text-sm text-gray-400">答对</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-[#FF6B6B] font-['Nunito']">{totalEscaped}</div>
            <div className="text-sm text-gray-400">漏掉</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-[#5CB8E4] font-['Nunito']">{accuracy}%</div>
            <div className="text-sm text-gray-400">正确率</div>
          </div>
        </div>

        {/* 鼓励语 */}
        <p className="text-lg text-[#636E72] mb-8">{getEncouragement(accuracy)}</p>

        {/* 按钮 */}
        <div className="flex gap-4 justify-center flex-wrap">
          <button
            onClick={startGame}
            className="btn-bounce px-10 py-3.5 bg-gradient-to-r from-[#6BCB77] to-[#4CAF50] text-white text-lg font-bold rounded-full shadow-md shadow-[#6BCB77]/40 transition-all hover:scale-105 active:scale-95"
          >
            再来一局
          </button>
          <button
            onClick={() => setScreen('home')}
            className="btn-bounce px-10 py-3.5 bg-white border-2 border-gray-200 text-[#636E72] text-lg font-bold rounded-full shadow-md transition-all hover:scale-105 active:scale-95"
          >
            返回主页
          </button>
        </div>
      </div>
    </div>
  )
}
