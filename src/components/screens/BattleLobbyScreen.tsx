/**
 * 对战大厅 - 选择对战模式、语言、难度
 */

import { useGameStore } from '../../store/gameStore'
import { useBattleStore, type BattleMode } from '../../store/battleStore'
import type { Difficulty } from '../../config/difficultyConfig'
import type { ContentType } from '../../data'

const BATTLE_MODES: { key: BattleMode; label: string; icon: string; desc: string }[] = [
  { key: 'independent', label: '独立模式', icon: '🎈', desc: '各自打各自的气球，比总分' },
  { key: 'shared', label: '抢答模式', icon: '⚡', desc: '同一组气球，谁先读对谁得分' },
]

const DIFFICULTIES: { key: Difficulty; label: string; desc: string }[] = [
  { key: 'easy', label: '简单', desc: '慢速·5条命' },
  { key: 'medium', label: '中等', desc: '限时·连击加分' },
  { key: 'hard', label: '困难', desc: '高速·成语挑战' },
]

/** 紫色系选项按钮 */
function purpleBtn(active: boolean): string {
  return `btn-bounce rounded-2xl transition-all text-center ${
    active
      ? 'bg-[#7C3AED] text-white shadow-lg shadow-[#7C3AED]/25 scale-[1.02]'
      : 'bg-white/70 text-[#7C3AED]/60 border-2 border-[#7C3AED]/12 hover:border-[#7C3AED]/30 hover:bg-white'
  }`
}

/** 橙色系选项按钮 */
function orangeBtn(active: boolean): string {
  return `btn-bounce rounded-2xl text-lg font-bold transition-all ${
    active
      ? 'bg-[#FF8C42] text-white shadow-lg shadow-[#FF8C42]/25 scale-[1.02]'
      : 'bg-white/70 text-[#B08050] border-2 border-[#FF8C42]/10 hover:border-[#FF8C42]/30 hover:bg-white'
  }`
}

export default function BattleLobbyScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const {
    battleMode, language, difficulty, contentType,
    setBattleMode, setLanguage, setDifficulty, setContentType,
  } = useBattleStore()

  return (
    <div
      className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#EDE9FE] via-[#F5F3FF] to-[#FFF8F0] overflow-auto"
      style={{ padding: '24px' }}
    >
      <div
        className="w-full bg-white/60 backdrop-blur-sm rounded-[32px] shadow-xl shadow-black/5 flex flex-col items-center"
        style={{ maxWidth: 'min(720px, 90vw)', padding: '28px 44px 40px' }}
      >
        {/* 标题 */}
        <div className="text-center" style={{ marginBottom: '14px' }}>
          <div className="text-4xl mb-1">⚔️</div>
          <h1
            className="text-3xl font-extrabold text-[#7C3AED] tracking-wider"
            style={{ fontFamily: "'ZCOOL KuaiLe', cursive" }}
          >
            双人对战
          </h1>
          <p className="text-sm text-[#8C7A6A]" style={{ marginTop: '8px' }}>
            两人同屏比拼，谁的发音更准更快！
          </p>
        </div>

        {/* 选项区 */}
        <div className="w-full" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* 对战模式 */}
          <div>
            <div className="text-[11px] font-bold text-[#7C3AED]/70 uppercase" style={{ letterSpacing: '0.2em', marginBottom: '8px', marginLeft: '4px' }}>
              对战模式
            </div>
            <div className="grid grid-cols-2 gap-3">
              {BATTLE_MODES.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setBattleMode(m.key)}
                  className={purpleBtn(battleMode === m.key)}
                  style={{ padding: '10px 12px' }}
                >
                  <div className="text-lg mb-0.5">{m.icon}</div>
                  <div className="text-base font-bold">{m.label}</div>
                  <div className={`text-[10px] mt-1 ${
                    battleMode === m.key ? 'text-white/70' : 'text-[#7C3AED]/40'
                  }`}>{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 语言 */}
          <div>
            <div className="text-[11px] font-bold text-[#7C3AED]/70 uppercase" style={{ letterSpacing: '0.2em', marginBottom: '8px', marginLeft: '4px' }}>
              语言
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setLanguage('chinese')} className={orangeBtn(language === 'chinese')} style={{ padding: '12px' }}>
                中文
              </button>
              <button onClick={() => setLanguage('english')} className={orangeBtn(language === 'english')} style={{ padding: '12px' }}>
                English
              </button>
            </div>
          </div>

          {/* 内容 */}
          {language === 'chinese' && (
            <div>
              <div className="text-[11px] font-bold text-[#7C3AED]/70 uppercase" style={{ letterSpacing: '0.2em', marginBottom: '8px', marginLeft: '4px' }}>
                内容
              </div>
              <div className="grid grid-cols-2 gap-3">
                {([
                  { key: 'char' as ContentType, label: '汉字单字', icon: '字' },
                  { key: 'phrase' as ContentType, label: '词语成语', icon: '词' },
                ] as const).map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setContentType(t.key)}
                    className={orangeBtn(contentType === t.key) + ' flex items-center justify-center gap-2'}
                    style={{ padding: '12px' }}
                  >
                    <span className={`text-xs rounded-md font-black ${
                      contentType === t.key ? 'bg-white/30' : 'bg-[#F5EDE4]'
                    }`} style={{ padding: '2px 8px' }}>{t.icon}</span>
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 难度 */}
          <div>
            <div className="text-[11px] font-bold text-[#7C3AED]/70 uppercase" style={{ letterSpacing: '0.2em', marginBottom: '8px', marginLeft: '4px' }}>
              难度
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.key}
                  onClick={() => setDifficulty(d.key)}
                  className={purpleBtn(difficulty === d.key)}
                  style={{ padding: '12px 8px' }}
                >
                  <div className="text-base font-bold">{d.label}</div>
                  <div className={`text-[10px] ${
                    difficulty === d.key ? 'text-white/70' : 'text-[#7C3AED]/40'
                  }`} style={{ marginTop: '2px' }}>{d.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 分隔线 */}
        <div className="w-full bg-gradient-to-r from-transparent via-[#D8D0E8] to-transparent" style={{ height: '1px', margin: '18px 0' }} />

        {/* 操作按钮 */}
        <div className="w-full flex flex-col items-center" style={{ gap: '12px' }}>
          <button
            onClick={() => setScreen('voiceprint')}
            className="btn-bounce w-full text-white text-lg font-bold rounded-full shadow-xl shadow-[#7C3AED]/25 transition-all hover:scale-105 active:scale-95 bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6]"
            style={{ maxWidth: '300px', padding: '14px', fontFamily: "'ZCOOL KuaiLe', cursive", letterSpacing: '0.1em' }}
          >
            下一步：声纹注册
          </button>
          <button
            onClick={() => setScreen('home')}
            className="btn-bounce bg-white border-2 border-gray-200 text-[#636E72] text-base font-bold rounded-full shadow-md transition-all hover:scale-105 active:scale-95"
            style={{ maxWidth: '200px', width: '100%', padding: '12px' }}
          >
            返回
          </button>
        </div>
      </div>
    </div>
  )
}
