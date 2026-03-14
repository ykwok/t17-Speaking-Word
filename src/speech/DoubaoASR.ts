import type { ASRConfig, RecognitionResult } from './types'

/**
 * 豆包 ASR WebSocket 流式客户端
 * 协议文档：https://www.volcengine.com/docs/6561/80818
 *
 * 二进制帧格式：4字节header + 4字节payload_size + payload
 * - byte0: protocol_version(4bit) | header_size(4bit)
 * - byte1: message_type(4bit) | message_type_specific(4bit)
 * - byte2: serialization(4bit) | compression(4bit)
 * - byte3: reserved
 */
export class DoubaoASR {
  private ws: WebSocket | null = null
  private config: ASRConfig
  private onResult: (result: RecognitionResult) => void
  private onError: (error: string) => void
  private onOpen: () => void
  private onClose: () => void
  private reqId: string
  /** 追踪已处理的文本，用于提取增量 */
  private lastText = ''

  constructor(
    config: ASRConfig,
    callbacks: {
      onResult: (result: RecognitionResult) => void
      onError: (error: string) => void
      onOpen: () => void
      onClose: () => void
    },
  ) {
    this.config = config
    this.onResult = callbacks.onResult
    this.onError = callbacks.onError
    this.onOpen = callbacks.onOpen
    this.onClose = callbacks.onClose
    this.reqId = this.generateReqId()
  }

  /** 建立 WebSocket 连接 */
  connect() {
    // 浏览器 WebSocket 无法设置自定义 header
    // 通过 Vite dev server 同端口的代理连接火山引擎 ASR
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const proxyUrl = `${protocol}//${location.host}/asr-proxy`

    this.ws = new WebSocket(proxyUrl)
    this.ws.binaryType = 'arraybuffer'

    this.ws.onopen = () => {
      console.log('[ASR] WebSocket 已连接，发送 full_client_request')
      this.sendFullClientRequest()
      this.onOpen()
    }

    this.ws.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        console.log(`[ASR] 收到二进制消息, ${event.data.byteLength} bytes`)
        this.handleMessage(event.data)
      } else {
        console.log('[ASR] 收到文本消息:', event.data)
      }
    }

    this.ws.onerror = (e) => {
      console.error('[ASR] WebSocket 错误:', e)
      this.onError('WebSocket 连接错误')
    }

    this.ws.onclose = (e) => {
      console.log(`[ASR] WebSocket 关闭: code=${e.code}, reason=${e.reason}`)
      this.onClose()
    }
  }

  /** 发送 PCM 音频数据帧 */
  private audioFrameCount = 0
  sendAudio(pcmData: ArrayBuffer) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return
    const frame = this.buildAudioFrame(pcmData, false)
    this.ws.send(frame)
    this.audioFrameCount++
    if (this.audioFrameCount % 50 === 1) {
      console.log(`[ASR] 已发送 ${this.audioFrameCount} 帧音频, 本帧 ${pcmData.byteLength} bytes`)
    }
  }

  /** 发送结束信号（最后一帧音频） */
  sendFinish() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return
    const frame = this.buildAudioFrame(new ArrayBuffer(0), true)
    this.ws.send(frame)
  }

  /** 断开连接 */
  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }

  /**
   * 发送 full_client_request（连接后的第一帧）
   * message_type = 0b0001 (full_client_request)
   * serialization = 0b0001 (JSON)
   */
  private sendFullClientRequest() {
    const request = {
      user: {
        uid: 'balloon-literacy-user',
      },
      audio: {
        format: 'pcm',
        codec: 'raw',
        rate: this.config.sampleRate,
        bits: 16,
        channel: 1,
        language: this.config.language,
      },
      request: {
        model_name: 'bigmodel',
        enable_itn: true,
        enable_punc: true,
        show_utterances: true,
        result_type: 'full',
      },
    }

    const frame = this.buildJsonFrame(request)
    this.ws?.send(frame)
  }

  /**
   * 构造 JSON 协议帧（full_client_request）
   * header: version=1, header_size=1, msg_type=0x1(full_client), serial=0x1(JSON), compress=0x0(none)
   */
  private buildJsonFrame(data: unknown): ArrayBuffer {
    const jsonStr = JSON.stringify(data)
    const encoder = new TextEncoder()
    const jsonBytes = encoder.encode(jsonStr)

    const header = new Uint8Array(4)
    header[0] = 0x11 // version=1, header_size=1 (4 bytes)
    header[1] = 0x10 // msg_type=0b0001(full_client_request), specific=0b0000
    header[2] = 0x10 // serialization=0b0001(JSON), compression=0b0000(none)
    header[3] = 0x00 // reserved

    const sizeBytes = new ArrayBuffer(4)
    new DataView(sizeBytes).setUint32(0, jsonBytes.length, false) // big-endian

    const frame = new Uint8Array(4 + 4 + jsonBytes.length)
    frame.set(header, 0)
    frame.set(new Uint8Array(sizeBytes), 4)
    frame.set(jsonBytes, 8)
    return frame.buffer
  }

  /**
   * 构造音频数据帧（audio_only_request）
   * header: msg_type=0x2(audio_only), serial=0x0(none), compress=0x0(none)
   * msg_type_specific: 0x0=normal, 0x2=last
   */
  private buildAudioFrame(pcmData: ArrayBuffer, isLast: boolean): ArrayBuffer {
    const header = new Uint8Array(4)
    header[0] = 0x11 // version=1, header_size=1
    header[1] = isLast ? 0x22 : 0x20 // msg_type=0b0010(audio), specific: 0x2=last / 0x0=normal
    header[2] = 0x00 // no serialization, no compression
    header[3] = 0x00

    const sizeBytes = new ArrayBuffer(4)
    new DataView(sizeBytes).setUint32(0, pcmData.byteLength, false)

    const frame = new Uint8Array(4 + 4 + pcmData.byteLength)
    frame.set(header, 0)
    frame.set(new Uint8Array(sizeBytes), 4)
    frame.set(new Uint8Array(pcmData), 8)
    return frame.buffer
  }

  /** 解析服务端返回的二进制消息 */
  private async handleMessage(data: ArrayBuffer) {
    try {
      const view = new DataView(data)
      if (data.byteLength < 4) return

      const byte0 = view.getUint8(0)
      const byte1 = view.getUint8(1)
      const byte2 = view.getUint8(2)
      const headerSize = (byte0 & 0x0f) * 4
      const messageType = (byte1 >> 4) & 0x0f
      const serialization = (byte2 >> 4) & 0x0f
      const compression = byte2 & 0x0f

      // hex dump 前16字节
      const hexBytes = Array.from(new Uint8Array(data, 0, Math.min(16, data.byteLength)))
        .map(b => b.toString(16).padStart(2, '0')).join(' ')
      console.log(`[ASR] 帧头: headerSize=${headerSize}, msgType=0x${messageType.toString(16)}, serial=${serialization}, compress=${compression}, totalLen=${data.byteLength}, hex=[${hexBytes}]`)

      // msg_type=0x0f 表示错误
      if (messageType === 0x0f) {
        const code = view.getUint32(headerSize + 4, false)
        let errMsg = ''
        try {
          const payloadSize = view.getUint32(headerSize + 8, false)
          const payloadBytes = new Uint8Array(data, headerSize + 12, payloadSize)
          errMsg = new TextDecoder().decode(payloadBytes)
        } catch { /* ignore */ }
        console.error(`ASR 错误详情: code=${code}, msg=${errMsg}`)
        this.onError(`ASR 服务错误: code=${code}`)
        this.disconnect()
        return
      }

      // msg_type=0x09 表示服务端响应
      // v3 格式: 4字节header + 4字节sequence + 4字节payloadSize + payload
      if (messageType === 0x09) {
        if (serialization === 0x01) {
          const payloadSize = view.getUint32(headerSize + 4, false)
          let payloadBytes = new Uint8Array(data, headerSize + 8, payloadSize)

          // Gzip 解压
          if (compression === 0x01) {
            payloadBytes = await this.decompressGzipAsync(payloadBytes)
          }

          const jsonStr = new TextDecoder().decode(payloadBytes)
          console.log('[ASR] JSON:', jsonStr.substring(0, 200))
          const result = JSON.parse(jsonStr)
          this.parseResult(result)
        }
      }
    } catch (e) {
      console.error('解析 ASR 消息失败:', e)
      this.onError(`ASR 协议错误: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  /** 异步 Gzip 解压 */
  private async decompressGzipAsync(data: Uint8Array): Promise<Uint8Array> {
    let ds: DecompressionStream
    try {
      ds = new DecompressionStream('gzip')
    } catch (e) {
      throw new Error(`浏览器不支持 DecompressionStream: ${e}`)
    }

    const writer = ds.writable.getWriter()
    try {
      await writer.write(data)
      await writer.close()
    } catch (e) {
      throw new Error(`Gzip 解压写入失败: ${e}`)
    }

    const reader = ds.readable.getReader()
    const chunks: Uint8Array[] = []
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) chunks.push(value)
    }

    const totalLength = chunks.reduce((sum, c) => sum + c.length, 0)
    const result = new Uint8Array(totalLength)
    let offset = 0
    for (const chunk of chunks) {
      result.set(chunk, offset)
      offset += chunk.length
    }
    return result
  }

  /** 解析识别结果 JSON（v3 大模型格式） */
  private parseResult(resp: Record<string, unknown>) {
    // v3 大模型响应格式: { result: { text, utterances: [...] }, audio_info: {...} }
    const result = resp.result as Record<string, unknown> | undefined
    if (!result) return

    const fullText = (result.text as string) || ''

    // 检查 utterances 判断是否为最终结果
    const utterances = result.utterances as Array<Record<string, unknown>> | undefined
    const isFinal = utterances ? utterances.some((u) => u.definite === true) : false

    // 提取增量文本：只取本次新增的部分
    // result_type:"full" 每次返回累积全文，需要差分
    const newText = fullText.startsWith(this.lastText)
      ? fullText.slice(this.lastText.length).trim()
      : fullText.trim() // 文本被重置（如新 utterance），取全部

    if (newText) {
      this.onResult({ text: newText, fullText, isFinal, confidence: 1 })
    }

    // utterance 最终确认后，更新基线
    if (isFinal) {
      this.lastText = ''  // 下一个 utterance 从头开始
    } else {
      this.lastText = fullText
    }
  }

  private generateReqId(): string {
    // UUID v4 格式
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0
      const v = c === 'x' ? r : (r & 0x3) | 0x8
      return v.toString(16)
    })
  }
}
