import { useState } from 'react'
import { useGameStore } from '../../store/gameStore'
import type { Difficulty } from '../../config/difficultyConfig'
import type { ContentType } from '../../data'

const DIFFICULTIES: { key: Difficulty; label: string; desc: string }[] = [
  { key: 'easy', label: '简单', desc: '慢速·5条命' },
  { key: 'medium', label: '中等', desc: '限时·连击加分' },
  { key: 'hard', label: '困难', desc: '高速·成语挑战' },
]

function optBtn(active: boolean): string {
  return `btn-bounce py-3 rounded-2xl text-lg font-bold transition-all ${
    active
      ? 'bg-[#FF8C42] text-white shadow-lg shadow-[#FF8C42]/25 scale-[1.02]'
      : 'bg-white/70 text-[#B08050] border-2 border-[#FF8C42]/10 hover:border-[#FF8C42]/30 hover:bg-white'
  }`
}

/** 自定义词库编辑弹窗 */
function CustomWordsModal({
  words,
  autoFill,
  onSave,
  onClose,
}: {
  words: string[]
  autoFill: boolean
  onSave: (words: string[], autoFill: boolean) => void
  onClose: () => void
}) {
  const [text, setText] = useState(words.join('\n'))
  const [fill, setFill] = useState(autoFill)

  const parsed = text.split('\n').map((s) => s.trim()).filter(Boolean)

  const handleSave = () => {
    onSave(parsed, fill)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full flex flex-col"
        style={{ maxWidth: '440px', padding: '28px 32px 24px', margin: '16px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          className="text-xl font-bold text-[#FF8C42] text-center"
          style={{ fontFamily: "'ZCOOL KuaiLe', cursive", marginBottom: '16px' }}
        >
          自定义词库
        </h3>

        <p className="text-xs text-[#8C7A6A]" style={{ marginBottom: '8px' }}>
          每行输入一个汉字、词语或英文单词：
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'apple\nschool\nteacher\n大\n小\n花朵'}
          className="w-full border-2 border-[#FF8C42]/20 rounded-xl text-base focus:outline-none focus:border-[#FF8C42]/50"
          style={{ padding: '12px 16px', minHeight: '160px', resize: 'vertical', fontFamily: "'Noto Sans SC', sans-serif" }}
        />

        <div className="flex items-center justify-between" style={{ marginTop: '12px' }}>
          <span className="text-xs text-[#8C7A6A]">
            已输入 <span className="font-bold text-[#FF8C42]">{parsed.length}</span> 个词
          </span>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={fill}
              onChange={(e) => setFill(e.target.checked)}
              className="accent-[#FF8C42]"
              style={{ width: '16px', height: '16px' }}
            />
            <span className="text-sm text-[#636E72]">自动补充同难度词</span>
          </label>
        </div>

        <div className="flex gap-3 justify-center" style={{ marginTop: '20px' }}>
          <button
            onClick={handleSave}
            className="btn-bounce bg-gradient-to-r from-[#FF8C42] to-[#FF6B35] text-white font-bold rounded-full shadow-md shadow-[#FF8C42]/30 transition-all hover:scale-105 active:scale-95"
            style={{ padding: '10px 36px', fontSize: '16px' }}
          >
            确定
          </button>
          <button
            onClick={onClose}
            className="btn-bounce bg-white border-2 border-gray-200 text-[#636E72] font-bold rounded-full shadow-md transition-all hover:scale-105 active:scale-95"
            style={{ padding: '10px 28px', fontSize: '16px' }}
          >
            取消
          </button>
        </div>
      </div>
    </div>
  )
}

export default function HomeScreen() {
  const {
    mode, difficulty, contentType, customWords, customAutoFill, infiniteMode, debugMode,
    setMode, setDifficulty, setContentType, setCustomWords, setCustomAutoFill, setInfiniteMode, setDebugMode, startGame,
  } = useGameStore()

  const [showCustomModal, setShowCustomModal] = useState(false)

  /** 内容选项（中文模式 3 个，英文模式仅 custom） */
  const contentOptions: { key: ContentType; label: string; icon: string }[] = mode === 'chinese'
    ? [
        { key: 'char', label: '汉字单字', icon: '字' },
        { key: 'phrase', label: '词语成语', icon: '词' },
        { key: 'custom', label: '自定义', icon: '✏️' },
      ]
    : [
        { key: 'custom', label: '自定义', icon: '✏️' },
      ]

  const handleContentClick = (key: ContentType) => {
    setContentType(key)
    // 选中自定义时如果词库为空，自动打开编辑弹窗
    if (key === 'custom' && customWords.length === 0) {
      setShowCustomModal(true)
    }
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#FFE8CC] via-[#FFF4E8] to-[#E3F0FA] overflow-auto" style={{ padding: '24px' }}>
      <div
        className="w-full bg-white/60 backdrop-blur-sm rounded-[32px] shadow-xl shadow-black/5 flex flex-col items-center"
        style={{ maxWidth: 'min(720px, 90vw)', padding: '40px 48px 56px' }}
      >

        {/* 标题 */}
        <div className="text-center mb-5">
          <div className="text-5xl mb-1">🎈</div>
          <h1
            className="text-4xl sm:text-5xl font-extrabold text-[#FF8C42] tracking-wider"
            style={{ fontFamily: "'ZCOOL KuaiLe', cursive" }}
          >
            气球识字
          </h1>
          <p className="text-sm text-[#8C7A6A] mt-2">大声读出气球上的字，看看你能得多少分！</p>
        </div>

        {/* 选项区 */}
        <div className="w-full space-y-4">
          {/* 语言 */}
          <div>
            <div className="text-[11px] font-bold text-[#CC7A3A] uppercase tracking-[0.2em] mb-2 ml-1">语言</div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setMode('chinese')} className={optBtn(mode === 'chinese')}>中文</button>
              <button onClick={() => setMode('english')} className={optBtn(mode === 'english')}>English</button>
            </div>
          </div>

          {/* 内容 */}
          <div>
            <div className="text-[11px] font-bold text-[#CC7A3A] uppercase tracking-[0.2em] mb-2 ml-1">内容</div>
            <div className={`grid gap-3 ${contentOptions.length === 3 ? 'grid-cols-3' : contentOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {contentOptions.map((t) => (
                <button
                  key={t.key}
                  onClick={() => handleContentClick(t.key)}
                  className={optBtn(contentType === t.key) + ' flex items-center justify-center gap-1.5'}
                >
                  <span className={`text-xs rounded-md font-black ${
                    contentType === t.key ? 'bg-white/30' : 'bg-[#F5EDE4]'
                  }`} style={{ padding: '2px 6px' }}>{t.icon}</span>
                  <span className="text-base">{t.label}</span>
                </button>
              ))}
            </div>

            {/* 自定义选中时显示词库摘要 + 编辑入口 */}
            {contentType === 'custom' && (
              <div
                className="flex items-center justify-between bg-[#FFF5EB] rounded-xl"
                style={{ marginTop: '8px', padding: '8px 14px' }}
              >
                <span className="text-xs text-[#8C7A6A]">
                  {customWords.length > 0
                    ? <>已有 <b className="text-[#FF8C42]">{customWords.length}</b> 个词 · {customWords.slice(0, 4).join('、')}{customWords.length > 4 ? '…' : ''}</>
                    : '还没有添加词汇'
                  }
                </span>
                <button
                  onClick={() => setShowCustomModal(true)}
                  className="text-xs font-bold text-[#FF8C42] hover:underline"
                >
                  编辑
                </button>
              </div>
            )}
          </div>

          {/* 难度 */}
          <div>
            <div className="text-[11px] font-bold text-[#CC7A3A] uppercase tracking-[0.2em] mb-2 ml-1">难度</div>
            <div className="grid grid-cols-3 gap-2.5">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.key}
                  onClick={() => setDifficulty(d.key)}
                  className={`btn-bounce py-3 rounded-2xl transition-all text-center ${
                    difficulty === d.key
                      ? 'bg-[#FF8C42] text-white shadow-lg shadow-[#FF8C42]/25 scale-[1.02]'
                      : 'bg-white/70 text-[#B08050] border-2 border-[#FF8C42]/10 hover:border-[#FF8C42]/30 hover:bg-white'
                  }`}
                >
                  <div className="text-base font-bold">{d.label}</div>
                  <div className={`text-[10px] mt-0.5 ${
                    difficulty === d.key ? 'text-white/70' : 'text-[#B08050]/50'
                  }`}>{d.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 无限循环模式 */}
          <label
            className="flex items-center gap-3 cursor-pointer select-none bg-[#FFF5EB] rounded-xl"
            style={{ padding: '10px 14px', marginTop: '4px' }}
          >
            <input
              type="checkbox"
              checked={infiniteMode}
              onChange={(e) => setInfiniteMode(e.target.checked)}
              className="accent-[#FF8C42]"
              style={{ width: '18px', height: '18px' }}
            />
            <div>
              <div className="text-sm font-bold text-[#B08050]">♾️ 无限循环模式</div>
              <div className="text-[10px] text-[#B08050]/60">不限生命，漏读的词会反复出现直到答对</div>
            </div>
          </label>
        </div>

        {/* 分隔线 */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-[#E8D5C0] to-transparent my-6" />

        {/* 操作按钮 */}
        <div className="w-full flex flex-col items-center gap-3">
          <button
            onClick={startGame}
            className="btn-bounce w-full max-w-xs py-4 bg-gradient-to-r from-[#FF8C42] to-[#FF6B35] hover:from-[#FF7A30] hover:to-[#FF5A28] text-white text-2xl font-bold rounded-full shadow-xl shadow-[#FF8C42]/30 transition-all hover:scale-105 active:scale-95"
            style={{ fontFamily: "'ZCOOL KuaiLe', cursive", letterSpacing: '0.15em' }}
          >
            开始游戏
          </button>
          <button
            onClick={() => useGameStore.getState().setScreen('battle-lobby')}
            className="btn-bounce w-full max-w-[220px] py-3 bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-base font-bold rounded-full shadow-lg shadow-[#7C3AED]/25 transition-all hover:scale-105 active:scale-95"
          >
            ⚔️ 双人对战
          </button>
        </div>

        {/* Debug 开关 */}
        <label
          className="flex items-center gap-2 cursor-pointer select-none"
          style={{ marginTop: '20px', opacity: 0.4 }}
        >
          <input
            type="checkbox"
            checked={debugMode}
            onChange={(e) => setDebugMode(e.target.checked)}
            className="accent-[#FF8C42]"
            style={{ width: '14px', height: '14px' }}
          />
          <span className="text-xs text-[#8C7A6A]">语音调试</span>
        </label>
      </div>

      {/* 自定义词库弹窗 */}
      {showCustomModal && (
        <CustomWordsModal
          words={customWords}
          autoFill={customAutoFill}
          onSave={(words, fill) => {
            setCustomWords(words)
            setCustomAutoFill(fill)
          }}
          onClose={() => setShowCustomModal(false)}
        />
      )}
    </div>
  )
}
