import type { ASRState } from '../../speech/types'

interface MicStatusProps {
  state: ASRState
}

const STATE_CONFIG: Record<ASRState, { label: string; color: string; pulse: boolean }> = {
  idle: { label: '语音准备中...', color: 'bg-gray-400', pulse: false },
  connecting: { label: '连接中...', color: 'bg-yellow-400', pulse: true },
  listening: { label: '正在听你说...', color: 'bg-red-500', pulse: true },
  error: { label: '语音重连中...', color: 'bg-orange-400', pulse: true },
}

/** 麦克风状态指示器（纯展示，无需点击） */
export default function MicStatus({ state }: MicStatusProps) {
  const config = STATE_CONFIG[state]

  return (
    <div className="absolute bottom-6 right-4 flex items-center gap-2 bg-black/30 backdrop-blur rounded-full px-3 py-2 shadow-md">
      <div className={`relative w-6 h-6 rounded-full ${config.color} flex items-center justify-center`}>
        {config.pulse && (
          <div className={`absolute inset-0 rounded-full ${config.color} animate-ping opacity-30`} />
        )}
        <svg
          className="w-3 h-3 text-white relative z-10"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5z" />
          <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
        </svg>
      </div>
      <span className="text-[11px] font-medium text-white/70">{config.label}</span>
    </div>
  )
}
