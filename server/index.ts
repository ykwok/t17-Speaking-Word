import express from 'express'
import { createServer } from 'http'
import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID } from 'crypto'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const server = createServer(app)
const wss = new WebSocketServer({ server, path: '/asr-proxy' })

const PORT = 3001
// 豆包语音大模型流式识别端点（v3 双向流式）
const VOLCENGINE_ASR_URL = 'wss://openspeech.bytedance.com/api/v3/sauc/bigmodel'
const APP_ID = process.env.VITE_VOLCENGINE_APP_ID || ''
const ACCESS_TOKEN = process.env.VITE_VOLCENGINE_ACCESS_TOKEN || ''

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', hasCredentials: !!(APP_ID && ACCESS_TOKEN) })
})

/**
 * WebSocket 代理：
 * 浏览器 → 本地 ws://localhost:3001/asr-proxy → 火山引擎 wss://openspeech.bytedance.com
 *
 * 代理负责添加鉴权 header（浏览器 WebSocket 无法设置自定义 header）
 * v3 大模型使用 X-Api-App-Key / X-Api-Access-Key / X-Api-Resource-Id 鉴权
 */
wss.on('connection', (clientWs) => {
  const connectId = randomUUID()
  console.log(`[代理] 浏览器客户端已连接 (${connectId})`)

  // 连接火山引擎 ASR，带上 v3 鉴权 header
  const upstreamWs = new WebSocket(VOLCENGINE_ASR_URL, {
    headers: {
      'X-Api-App-Key': APP_ID,
      'X-Api-Access-Key': ACCESS_TOKEN,
      'X-Api-Resource-Id': 'volc.bigasr.sauc.duration',
      'X-Api-Connect-Id': connectId,
    },
  })
  upstreamWs.binaryType = 'arraybuffer'

  let upstreamReady = false
  const pendingMessages: Buffer[] = []

  upstreamWs.on('open', () => {
    console.log('[代理] 已连接火山引擎 ASR (v3 bigmodel)')
    upstreamReady = true
    // 发送缓存的消息
    for (const msg of pendingMessages) {
      upstreamWs.send(msg)
    }
    pendingMessages.length = 0
  })

  upstreamWs.on('message', (data) => {
    // 转发服务端响应给浏览器
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(data as ArrayBuffer)
    }
  })

  upstreamWs.on('error', (err) => {
    console.error('[代理] 上游连接错误:', err.message)
    clientWs.close()
  })

  upstreamWs.on('close', (code, reason) => {
    console.log(`[代理] 上游连接关闭: code=${code}, reason=${reason.toString()}`)
    clientWs.close()
  })

  // 转发浏览器消息到火山引擎
  clientWs.on('message', (data) => {
    if (upstreamReady) {
      upstreamWs.send(data as Buffer)
    } else {
      // 上游还没连好，先缓存
      pendingMessages.push(data as Buffer)
    }
  })

  clientWs.on('close', () => {
    console.log('[代理] 浏览器客户端断开')
    upstreamWs.close()
  })

  clientWs.on('error', (err) => {
    console.error('[代理] 客户端错误:', err.message)
    upstreamWs.close()
  })
})

server.listen(PORT, () => {
  console.log(`[ASR 代理] 运行在 http://localhost:${PORT}`)
  console.log(`[ASR 代理] WebSocket: ws://localhost:${PORT}/asr-proxy`)
  console.log(`[ASR 代理] App ID: ${APP_ID ? '已配置' : '未配置'}`)
  console.log(`[ASR 代理] Token: ${ACCESS_TOKEN ? '已配置' : '未配置'}`)
})
