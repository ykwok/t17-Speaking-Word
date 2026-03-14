import { useGameStore } from '../../store/gameStore'
import { DIFFICULTY_MAP } from '../../config/difficultyConfig'

export default function Timer() {
  const { timeLeft, difficulty } = useGameStore()
  const hasTimer = DIFFICULTY_MAP[difficulty].timeLimit > 0

  if (!hasTimer) return null

  const minutes = Math.floor(timeLeft / 60)
  const seconds = Math.floor(timeLeft % 60)
  const isUrgent = timeLeft <= 10

  return (
    <div className={`absolute top-4 left-1/2 -translate-x-1/2 backdrop-blur rounded-2xl px-5 py-2 shadow-md font-black text-xl font-['Nunito'] ${
      isUrgent ? 'bg-[#FF6B6B]/80 text-white animate-pulse' : 'bg-black/30 text-white'
    }`}>
      {minutes}:{seconds.toString().padStart(2, '0')}
    </div>
  )
}
