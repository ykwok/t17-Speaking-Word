import type { BalloonData } from './types'
import { BALLOON_CONFIG, FONTS } from '../config/gameConfig'

/** 颜色工具：将 hex 加深 */
function darkenHex(hex: string, amount: number): string {
  const r = Math.max(0, parseInt(hex.slice(1, 3), 16) - amount)
  const g = Math.max(0, parseInt(hex.slice(3, 5), 16) - amount)
  const b = Math.max(0, parseInt(hex.slice(5, 7), 16) - amount)
  return `rgba(${r},${g},${b},0.45)`
}

/** 绘制单个气球（立体版） */
export function drawBalloon(ctx: CanvasRenderingContext2D, balloon: BalloonData) {
  const { x, y, radius, color, text, swingAngle } = balloon

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(swingAngle)

  // 1. 气球主体（椭圆）
  ctx.beginPath()
  ctx.ellipse(0, 0, radius * 0.85, radius, 0, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.closePath()

  // 2. 暗部渐变（底部加深，营造球体感）
  const darkGrad = ctx.createRadialGradient(0, radius * 0.3, radius * 0.1, 0, 0, radius)
  darkGrad.addColorStop(0, 'rgba(0,0,0,0)')
  darkGrad.addColorStop(0.7, 'rgba(0,0,0,0)')
  darkGrad.addColorStop(1, 'rgba(0,0,0,0.18)')
  ctx.beginPath()
  ctx.ellipse(0, 0, radius * 0.85, radius, 0, 0, Math.PI * 2)
  ctx.fillStyle = darkGrad
  ctx.fill()
  ctx.closePath()

  // 3. 边缘细描边（同色系暗色）
  ctx.beginPath()
  ctx.ellipse(0, 0, radius * 0.85, radius, 0, 0, Math.PI * 2)
  ctx.strokeStyle = darkenHex(color, 50)
  ctx.lineWidth = 1
  ctx.globalAlpha = 0.3
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.closePath()

  // 4. 主高光（左上白色半透明弧形）
  ctx.beginPath()
  ctx.ellipse(
    -radius * 0.22,
    -radius * 0.28,
    radius * 0.28,
    radius * 0.38,
    -0.3,
    0,
    Math.PI * 2,
  )
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'
  ctx.fill()
  ctx.closePath()

  // 5. 强反光点（小圆，更亮）
  ctx.beginPath()
  ctx.arc(-radius * 0.18, -radius * 0.52, radius * 0.09, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
  ctx.fill()
  ctx.closePath()

  // 6. 底部三角（气球嘴，用深色）
  ctx.beginPath()
  ctx.moveTo(-5, radius - 2)
  ctx.lineTo(5, radius - 2)
  ctx.lineTo(0, radius + 8)
  ctx.fillStyle = darkenHex(color, 25).replace('0.45', '1')
  ctx.fill()
  ctx.closePath()

  // 7. 线绳（曲线，更自然）
  ctx.beginPath()
  ctx.moveTo(0, radius + 8)
  ctx.quadraticCurveTo(
    4 * Math.sin(swingAngle * 3),
    radius + 8 + BALLOON_CONFIG.stringLength / 2,
    -1,
    radius + 8 + BALLOON_CONFIG.stringLength,
  )
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // 8. 文字 — 根据字数自适应字号，英文用 Nunito 提高可读性
  const isEnglish = /^[a-zA-Z\s'-]+$/.test(text)
  const fontFamily = isEnglish ? FONTS.english : BALLOON_CONFIG.fontFamily
  const fontWeight = isEnglish ? '800' : 'bold'
  const maxWidth = radius * 1.5
  let fontSize = Math.min(BALLOON_CONFIG.fontSize, radius * 0.85)
  if (text.length > 1) {
    fontSize = Math.min(fontSize, radius * 1.4 / text.length)
    fontSize = Math.max(fontSize, 12)
  }
  // 英文字母比汉字窄，适当放大字号提升可读性
  if (isEnglish && text.length <= 5) {
    fontSize = Math.min(fontSize * 1.15, radius * 0.9)
  }
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // 同色系深色描边（替代黑色描边，更协调）
  const strokeColor = darkenHex(color, 80)

  // 多字文本如果太长则换行绘制
  const measured = ctx.measureText(text)
  if (text.length > 2 && measured.width > maxWidth) {
    const mid = Math.ceil(text.length / 2)
    const line1 = text.slice(0, mid)
    const line2 = text.slice(mid)
    const lineHeight = fontSize * 1.2

    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 2.5
    ctx.strokeText(line1, 0, -lineHeight / 2)
    ctx.strokeText(line2, 0, lineHeight / 2)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(line1, 0, -lineHeight / 2)
    ctx.fillText(line2, 0, lineHeight / 2)
  } else {
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 3
    ctx.strokeText(text, 0, 0)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(text, 0, 0)
  }

  ctx.restore()
}
