/** 多层背景：远景云 + 近景云 + 底部草地 */

interface Cloud {
  x: number
  y: number
  width: number
  speed: number
  alpha: number
}

let farClouds: Cloud[] = []
let nearClouds: Cloud[] = []
let cloudsInitialized = false

function initClouds(canvasWidth: number, canvasHeight: number) {
  farClouds = []
  nearClouds = []

  // 远景云：小、淡、慢
  for (let i = 0; i < 4; i++) {
    farClouds.push({
      x: Math.random() * canvasWidth,
      y: 20 + Math.random() * (canvasHeight * 0.2),
      width: 50 + Math.random() * 60,
      speed: 5 + Math.random() * 8,
      alpha: 0.3 + Math.random() * 0.15,
    })
  }

  // 近景云：大、实、快
  for (let i = 0; i < 3; i++) {
    nearClouds.push({
      x: Math.random() * canvasWidth,
      y: 60 + Math.random() * (canvasHeight * 0.25),
      width: 80 + Math.random() * 100,
      speed: 10 + Math.random() * 18,
      alpha: 0.6 + Math.random() * 0.2,
    })
  }

  cloudsInitialized = true
}

function drawCloud(ctx: CanvasRenderingContext2D, cloud: Cloud) {
  const { x, y, width, alpha } = cloud
  const h = width * 0.35

  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
  ctx.beginPath()
  // 4-5 个圆组成更自然的云朵
  ctx.arc(x, y, h * 0.5, 0, Math.PI * 2)
  ctx.arc(x + width * 0.22, y - h * 0.22, h * 0.6, 0, Math.PI * 2)
  ctx.arc(x + width * 0.42, y - h * 0.08, h * 0.55, 0, Math.PI * 2)
  ctx.arc(x + width * 0.6, y + h * 0.05, h * 0.42, 0, Math.PI * 2)
  ctx.fill()
}

function drawGrass(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // 主草地
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h - 45)
  ctx.quadraticCurveTo(w * 0.15, h - 65, w * 0.3, h - 50)
  ctx.quadraticCurveTo(w * 0.5, h - 38, w * 0.7, h - 52)
  ctx.quadraticCurveTo(w * 0.85, h - 62, w, h - 42)
  ctx.lineTo(w, h)
  ctx.closePath()

  const grassGrad = ctx.createLinearGradient(0, h - 65, 0, h)
  grassGrad.addColorStop(0, '#7ED957')
  grassGrad.addColorStop(1, '#5CAF3C')
  ctx.fillStyle = grassGrad
  ctx.fill()

  // 草地高光条纹
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h - 35)
  ctx.quadraticCurveTo(w * 0.2, h - 48, w * 0.4, h - 38)
  ctx.quadraticCurveTo(w * 0.6, h - 30, w * 0.8, h - 36)
  ctx.lineTo(w, h - 32)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
  ctx.fill()
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dt: number,
) {
  // 天空渐变
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, '#5CB8E4')    // 天蓝（辅助色）
  gradient.addColorStop(0.5, '#87CEEB')
  gradient.addColorStop(0.85, '#B8E4F0')
  gradient.addColorStop(1, '#E8F8FF')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  // 初始化云朵
  if (!cloudsInitialized) initClouds(width, height)

  // 远景云
  for (const cloud of farClouds) {
    cloud.x += cloud.speed * dt
    if (cloud.x - cloud.width > width) {
      cloud.x = -cloud.width
      cloud.y = 20 + Math.random() * (height * 0.2)
    }
    drawCloud(ctx, cloud)
  }

  // 近景云
  for (const cloud of nearClouds) {
    cloud.x += cloud.speed * dt
    if (cloud.x - cloud.width > width) {
      cloud.x = -cloud.width
      cloud.y = 60 + Math.random() * (height * 0.25)
    }
    drawCloud(ctx, cloud)
  }

  // 底部草地
  drawGrass(ctx, width, height)
}
