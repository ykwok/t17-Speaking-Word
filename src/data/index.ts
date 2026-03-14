import { chineseLevel1 } from './chinese/level1'
import { chineseLevel2 } from './chinese/level2'
import { chineseLevel3 } from './chinese/level3'
import { chinesePhrases1 } from './chinese/phrases1'
import { chinesePhrases2 } from './chinese/phrases2'
import { chinesePhrases3 } from './chinese/phrases3'
import { englishLevel1 } from './english/level1'
import { englishLevel2 } from './english/level2'
import { englishLevel3 } from './english/level3'

const chineseCharLevels: Record<number, string[]> = {
  1: chineseLevel1,
  2: chineseLevel2,
  3: chineseLevel3,
}

const chinesePhraseLevels: Record<number, string[]> = {
  1: chinesePhrases1,
  2: chinesePhrases2,
  3: chinesePhrases3,
}

const englishLevels: Record<number, string[]> = {
  1: englishLevel1,
  2: englishLevel2,
  3: englishLevel3,
}

export type ContentType = 'char' | 'phrase' | 'custom'

/** 自动填充的目标词数（按难度） */
const AUTO_FILL_TARGET: Record<string, number> = {
  easy: 15,
  medium: 20,
  hard: 25,
}

/** 根据模式、内容类型和难度等级获取词库 */
export function getWords(
  mode: 'chinese' | 'english',
  levels: number[],
  contentType: ContentType = 'char',
): string[] {
  let pool: Record<number, string[]>
  if (mode === 'english') {
    pool = englishLevels
  } else {
    pool = contentType === 'phrase' ? chinesePhraseLevels : chineseCharLevels
  }
  const words: string[] = []
  for (const lv of levels) {
    if (pool[lv]) words.push(...pool[lv])
  }
  return words
}

/**
 * 获取自定义词库的最终词列表
 * @param customWords 用户输入的自定义词
 * @param autoFill 是否自动补充同难度词
 * @param mode 语言模式
 * @param levels 当前难度对应的 level 列表
 * @param difficulty 当前难度 key
 * @param contentType 内容类型（用于中文模式选择字/词库）
 */
export function getCustomWords(
  customWords: string[],
  autoFill: boolean,
  mode: 'chinese' | 'english',
  levels: number[],
  difficulty: string,
  contentType: ContentType,
): string[] {
  if (customWords.length === 0) return []

  if (!autoFill) return customWords

  const target = AUTO_FILL_TARGET[difficulty] || 15
  if (customWords.length >= target) return customWords

  // 从同难度词库中补充
  const builtinWords = getWords(mode, levels, contentType === 'custom' ? 'char' : contentType)
  const customSet = new Set(customWords.map((w) => w.toLowerCase()))
  const candidates = builtinWords.filter((w) => !customSet.has(w.toLowerCase()))

  // 随机抽取补充词
  const fillCount = target - customWords.length
  const shuffled = candidates.sort(() => Math.random() - 0.5)
  const fillers = shuffled.slice(0, fillCount)

  // 自定义词权重 ×3：重复放入列表，让它们更高频出现
  const weighted = [...customWords, ...customWords, ...customWords, ...fillers]
  return weighted
}
