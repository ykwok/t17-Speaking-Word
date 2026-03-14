/**
 * Vite 插件 — ASR WebSocket 代理
 *
 * 在 Vite dev server 上挂载 /asr-proxy WebSocket 端点，
 * 代理浏览器请求到火山引擎 ASR 大模型（添加鉴权 header）。
 *
 * 这样只需 `npm run dev` 一个命令，前后端同端口启动。
 */

import { type Plugin, loadEnv } from 'vite'
import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID } from 'crypto'
import type { IncomingMessage } from 'http'
import type { Duplex } from 'stream'

const VOLCENGINE_ASR_URL = 'wss://openspeech.bytedance.com/api/v3/sauc/bigmodel'

export function asrProxyPlugin(): Plugin {
  return {
    name: 'asr-proxy',
    configureServer(server) {
      // 用 Vite 的 loadEnv 读取 .env 文件中的 VITE_ 前缀变量
      const env = loadEnv('development', process.cwd(), 'VITE_')
      const APP_ID = env.VITE_VOLCENGINE_APP_ID || ''
      const ACCESS_TOKEN = env.VITE_VOLCENGINE_ACCESS_TOKEN || ''

      console.log(`[ASR 代理插件] App ID: ${APP_ID ? '已配置' : '⚠️ 未配置'}`)
      console.log(`[ASR 代理插件] Token: ${ACCESS_TOKEN ? '已配置' : '⚠️ 未配置'}`)

      // 创建 WebSocket Server（noServer 模式，手动处理 upgrade）
      const wss = new WebSocketServer({ noServer: true })

      // 拦截 /asr-proxy 路径的 WebSocket upgrade 请求
      server.httpServer?.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
        if (req.url === '/asr-proxy') {
          wss.handleUpgrade(req, socket, head, (ws) => {
            wss.emit('connection', ws, req)
          })
        }
        // 其他路径交给 Vite 的 HMR WebSocket 处理
      })

      wss.on('connection', (clientWs) => {
        const connectId = randomUUID()
        console.log(`[ASR 代理] 浏览器客户端已连接 (${connectId})`)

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
          console.log('[ASR 代理] 已连接火山引擎 ASR (v3 bigmodel)')
          upstreamReady = true
          for (const msg of pendingMessages) {
            upstreamWs.send(msg)
          }
          pendingMessages.length = 0
        })

        upstreamWs.on('message', (data) => {
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(data as ArrayBuffer)
          }
        })

        upstreamWs.on('error', (err) => {
          console.error('[ASR 代理] 上游连接错误:', err.message)
          clientWs.close()
        })

        upstreamWs.on('close', (code, reason) => {
          console.log(`[ASR 代理] 上游连接关闭: code=${code}, reason=${reason.toString()}`)
          clientWs.close()
        })

        clientWs.on('message', (data) => {
          if (upstreamReady) {
            upstreamWs.send(data as Buffer)
          } else {
            pendingMessages.push(data as Buffer)
          }
        })

        clientWs.on('close', () => {
          console.log('[ASR 代理] 浏览器客户端断开')
          upstreamWs.close()
        })

        clientWs.on('error', (err) => {
          console.error('[ASR 代理] 客户端错误:', err.message)
          upstreamWs.close()
        })
      })
    },
  }
}
