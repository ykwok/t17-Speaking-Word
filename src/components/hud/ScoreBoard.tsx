import { useGameStore } from '../../store/gameStore'

export default function ScoreBoard() {
  const { score, combo } = useGameStore()

  return (
    <div className="absolute top-4 left-4 bg-black/30 backdrop-blur rounded-2xl px-5 py-3 shadow-lg min-w-[80px]">
      <div className="text-3xl font-black text-[#FFD93D] font-['Nunito'] leading-tight">{score}</div>
      {combo > 1 && (
        <div className="text-sm font-bold text-white/80">
          {combo}x 连击!
        </div>
      )}
    </div>
  )
}
