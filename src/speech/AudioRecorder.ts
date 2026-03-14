/**
 * 麦克风录音器 - 采集 PCM 16-bit 音频数据
 * 使用系统默认采样率录音，软件降采样到 16000Hz 后发送
 */
const TARGET_SAMPLE_RATE = 16000

export class AudioRecorder {
  private stream: MediaStream | null = null
  private audioContext: AudioContext | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private processor: ScriptProcessorNode | null = null
  private onData: ((pcmData: ArrayBuffer) => void) | null = null
  private frameCount = 0

  /** 请求麦克风权限并开始录音 */
  async start(onData: (pcmData: ArrayBuffer) => void): Promise<void> {
    this.onData = onData

    // 优先选择真实麦克风（而非虚拟音频设备）
    let preferredDeviceId: string | undefined
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      const realMic = devices.find(
        (d) => d.kind === 'audioinput' && d.deviceId === 'default',
      ) || devices.find(
        (d) => d.kind === 'audioinput' && /built-in|microphone/i.test(d.label) && !/virtual/i.test(d.label),
      )
      if (realMic) {
        preferredDeviceId = realMic.deviceId
        console.log(`[AudioRecorder] 选择麦克风: ${realMic.label}`)
      }
    } catch { /* ignore */ }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: preferredDeviceId ? { exact: preferredDeviceId } : undefined,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    })

    // 使用系统默认采样率，避免某些平台强制 16000 导致全零数据
    this.audioContext = new AudioContext()
    const nativeSampleRate = this.audioContext.sampleRate
    console.log(`[AudioRecorder] 系统采样率: ${nativeSampleRate}, 目标: ${TARGET_SAMPLE_RATE}`)

    this.source = this.audioContext.createMediaStreamSource(this.stream)

    // bufferSize=4096, 输入1声道, 输出1声道
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1)
    this.frameCount = 0
    this.processor.onaudioprocess = (e) => {
      const float32 = e.inputBuffer.getChannelData(0)

      // 每50帧打印一次音量
      this.frameCount++
      if (this.frameCount % 50 === 1) {
        let maxVal = 0
        for (let i = 0; i < float32.length; i++) {
          const abs = Math.abs(float32[i])
          if (abs > maxVal) maxVal = abs
        }
        console.log(`[AudioRecorder] 帧#${this.frameCount} 峰值音量: ${maxVal.toFixed(4)}, 样本数: ${float32.length}`)
      }

      // 降采样到 16000Hz
      const resampled = this.downsample(float32, nativeSampleRate, TARGET_SAMPLE_RATE)
      const pcm16 = this.float32ToPCM16(resampled)
      this.onData?.(pcm16.buffer as ArrayBuffer)
    }

    this.source.connect(this.processor)
    this.processor.connect(this.audioContext.destination)
  }

  /** 停止录音 */
  stop() {
    this.processor?.disconnect()
    this.source?.disconnect()
    this.audioContext?.close()
    this.stream?.getTracks().forEach((t) => t.stop())

    this.processor = null
    this.source = null
    this.audioContext = null
    this.stream = null
    this.onData = null
  }

  /** 线性插值降采样 */
  private downsample(buffer: Float32Array, fromRate: number, toRate: number): Float32Array {
    if (fromRate === toRate) return buffer
    const ratio = fromRate / toRate
    const newLength = Math.round(buffer.length / ratio)
    const result = new Float32Array(newLength)
    for (let i = 0; i < newLength; i++) {
      const srcIndex = i * ratio
      const low = Math.floor(srcIndex)
      const high = Math.min(low + 1, buffer.length - 1)
      const frac = srcIndex - low
      result[i] = buffer[low] * (1 - frac) + buffer[high] * frac
    }
    return result
  }

  /** Float32 [-1, 1] 转 PCM 16-bit */
  private float32ToPCM16(float32: Float32Array): Int16Array {
    const pcm16 = new Int16Array(float32.length)
    for (let i = 0; i < float32.length; i++) {
      const s = Math.max(-1, Math.min(1, float32[i]))
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
    }
    return pcm16
  }
}
