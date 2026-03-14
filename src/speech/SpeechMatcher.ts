/**
 * 语音识别结果匹配器
 * 支持：精确匹配、拼音模糊匹配（同音字容错）、英文相似度匹配
 */
import { pinyin } from 'pinyin-pro'

/** 阿拉伯数字 → 汉字数字映射（ASR 开启 ITN 后会把汉字数字转为阿拉伯数字） */
const DIGIT_TO_CHINESE: Record<string, string> = {
  '0': '零', '1': '一', '2': '二', '3': '三', '4': '四',
  '5': '五', '6': '六', '7': '七', '8': '八', '9': '九',
  '10': '十', '100': '百', '1000': '千', '10000': '万',
}

/** 将识别文本中的阿拉伯数字还原为汉字数字 */
function normalizeDigits(text: string): string {
  // 先替换多位数（10, 100 等），再替换单位数
  return text
    .replace(/10000/g, '万')
    .replace(/1000/g, '千')
    .replace(/100/g, '百')
    .replace(/10/g, '十')
    .replace(/[0-9]/g, (d) => DIGIT_TO_CHINESE[d] || d)
}

/**
 * 中文匹配策略：
 * 1. 精确字符匹配（含数字还原）
 * 2. 拼音匹配（处理同音字，如"大"和"达"）
 * 3. 识别文本可能包含多个字，逐字匹配
 */
function matchChinese(recognized: string, target: string): boolean {
  // 清理标点和空格（保留数字用于数字还原）
  const cleanRaw = recognized.replace(/[\s.,，。！？!?、；;：:""''「」【】()（）]/g, '')
  if (!cleanRaw) return false

  // 数字还原后再去掉残留数字
  const clean = normalizeDigits(cleanRaw).replace(/\d/g, '')
  if (!clean) return false

  // 1. 精确包含
  if (clean.includes(target)) return true

  // 2. 拼音匹配（不带声调）
  const targetPinyin = pinyin(target, { toneType: 'none', type: 'array' })

  // 对识别文本的每个字取拼音，看是否有匹配
  for (let i = 0; i < clean.length; i++) {
    const charPinyin = pinyin(clean[i], { toneType: 'none', type: 'array' })
    // 单字目标：只要拼音一致就算匹配
    if (target.length === 1 && targetPinyin.length === 1) {
      if (charPinyin[0] === targetPinyin[0]) return true
    }
  }

  // 3. 多字目标：连续拼音匹配
  if (target.length > 1) {
    const cleanPinyinArr = pinyin(clean, { toneType: 'none', type: 'array' })
    const targetPinyinStr = targetPinyin.join('')
    // 滑动窗口匹配
    for (let i = 0; i <= cleanPinyinArr.length - targetPinyin.length; i++) {
      const window = cleanPinyinArr.slice(i, i + targetPinyin.length).join('')
      if (window === targetPinyinStr) return true
    }
  }

  return false
}

/** 英文匹配：忽略大小写 + Levenshtein 相似度 + 整词包含匹配 */
function matchEnglish(recognized: string, target: string): boolean {
  const clean = recognized.toLowerCase().trim()
  const b = target.toLowerCase().trim()

  // 忽略过短的识别文本（ASR 中间状态的单字母碎片）
  if (clean.length < 2) return false

  // 按空格拆词，逐词匹配
  const words = clean.split(/\s+/)

  for (const word of words) {
    // 精确匹配（忽略大小写）
    if (word === b) return true
  }

  // 整词包含匹配：目标词必须作为独立单词出现（前后是边界或空格）
  // 防止 "bed" 被 "embed" 命中、"at" 被 "cat" 命中
  const wordBoundary = new RegExp(`\\b${escapeRegex(b)}\\b`)
  if (wordBoundary.test(clean)) return true

  // 相似度匹配：阈值根据词长调整
  // 3 字母: 0.6 (允许 1 编辑)，4 字母: 0.65，5+ 字母: 0.7
  const threshold = b.length <= 3 ? 0.6 : b.length <= 4 ? 0.65 : 0.7

  for (const word of words) {
    // 识别词和目标词长度差太大时跳过（避免 "a" 模糊匹配 "apple"）
    if (Math.abs(word.length - b.length) > 2) continue
    const similarity = 1 - levenshtein(word, b) / Math.max(word.length, b.length)
    if (similarity >= threshold) return true
  }
  return false
}

/** 转义正则特殊字符 */
function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Levenshtein 编辑距离 */
function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    }
  }
  return dp[m][n]
}

/** 匹配入口：根据模式选择匹配策略，返回匹配到的目标文字 */
export function matchSpeech(
  recognized: string,
  targets: string[],
  mode: 'chinese' | 'english',
): string | null {
  for (const target of targets) {
    const matched =
      mode === 'chinese'
        ? matchChinese(recognized, target)
        : matchEnglish(recognized, target)
    if (matched) return target
  }
  return null
}
