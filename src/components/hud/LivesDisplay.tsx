import { useGameStore } from '../../store/gameStore'

export default function LivesDisplay() {
  const { lives, infiniteMode } = useGameStore()

  return (
    <div className="absolute top-4 right-4 bg-black/30 backdrop-blur rounded-2xl shadow-lg" style={{ padding: '8px 16px' }}>
      {infiniteMode ? (
        <div className="text-2xl text-white/80">♾️</div>
      ) : (
        <div className="text-2xl flex gap-0.5">
          {Array.from({ length: lives }, (_, i) => (
            <span key={i}>❤️</span>
          ))}
        </div>
      )}
    </div>
  )
}
