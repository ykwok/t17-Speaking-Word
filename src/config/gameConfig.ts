// ====== 设计 Token ======
/** 品牌配色 */
export const BRAND_COLORS = {
  orange: '#FF8C42',      // 品牌主色
  skyBlue: '#5CB8E4',     // 辅助色
  sunYellow: '#FFD93D',   // 强调色（得分/奖励）
  mintGreen: '#6BCB77',   // 成功色
  coralRed: '#FF6B6B',    // 警告色
} as const

/** 字体 */
export const FONTS = {
  title: "'ZCOOL KuaiLe', cursive",              // 标题/中文气球文字
  english: "'Nunito', sans-serif",               // 英文气球文字（清晰易读）
  body: "'Noto Sans SC', system-ui, sans-serif", // 正文
  number: "'Nunito', sans-serif",                // 数字/分数
} as const

/** 气球颜色池 */
export const BALLOON_COLORS = [
  '#FF6B6B', // 红
  '#4ECDC4', // 蓝绿
  '#FFD93D', // 金黄（升级自 #FFE66D）
  '#A78BFA', // 紫
  '#6BCB77', // 绿
  '#FF8FA3', // 粉
  '#FF8C42', // 橙（品牌色）
] as const

/** 气球基础配置 */
export const BALLOON_CONFIG = {
  minRadius: 40,
  maxRadius: 70,
  fontSize: 36,
  fontFamily: "'ZCOOL KuaiLe', cursive",
  /** 线绳长度 */
  stringLength: 30,
  /** 摇摆角度范围（度） */
  swingAngle: 5,
  /** 摇摆速度 */
  swingSpeed: 0.002,
} as const

/** 粒子爆炸特效配置 */
export const PARTICLE_CONFIG = {
  count: 25,
  minSpeed: 2,
  maxSpeed: 8,
  gravity: 0.15,
  lifetime: 800,
  minSize: 3,
  maxSize: 8,
  fadeOut: true,
  scaleDown: true,
} as const

/** 游戏通用配置 */
export const GAME_CONFIG = {
  /** 设计宽度（逻辑像素） */
  designWidth: 400,
  /** 设计高度（逻辑像素） */
  designHeight: 700,
  /** 气球生成时的 Y 轴偏移（从屏幕底部下方生成） */
  spawnOffsetY: 80,
  /** 气球出屏判定 Y 轴偏移 */
  despawnOffsetY: 80,
} as const
