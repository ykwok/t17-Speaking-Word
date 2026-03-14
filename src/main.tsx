import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// 游戏场景有大量副作用（Canvas、WebSocket、AudioContext），
// StrictMode 的 double-mount 会导致这些资源被错误关闭，故不使用

// 确保 Canvas 所需的字体加载完毕后再渲染应用
// （避免气球文字用 fallback 字体绘制）
async function init() {
  try {
    await document.fonts.ready
    // 额外确认 ZCOOL KuaiLe 可用（最多等 3 秒）
    await Promise.race([
      document.fonts.load("bold 36px 'ZCOOL KuaiLe'"),
      new Promise((r) => setTimeout(r, 3000)),
    ])
  } catch {
    // 字体加载失败不阻塞启动
  }
  createRoot(document.getElementById('root')!).render(<App />)
}

init()
