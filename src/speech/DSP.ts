/**
 * 底层 DSP 工具 - 用于声纹特征提取
 * 包含 FFT、Mel 滤波器组、DCT、Hamming 窗、MFCC 提取
 */

/** Hamming 窗函数 */
export function hammingWindow(size: number): Float32Array {
  const window = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    window[i] = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (size - 1))
  }
  return window
}

/** 应用窗函数到信号帧 */
export function applyWindow(frame: Float32Array, window: Float32Array): Float32Array {
  const result = new Float32Array(frame.length)
  for (let i = 0; i < frame.length; i++) {
    result[i] = frame[i] * window[i]
  }
  return result
}

/**
 * 实数 FFT（Cooley-Tukey 基-2 算法）
 * 输入长度必须是 2 的幂
 * 返回 [实部[], 虚部[]]
 */
export function fft(signal: Float32Array): [Float32Array, Float32Array] {
  const N = signal.length
  const real = new Float32Array(N)
  const imag = new Float32Array(N)

  // 位反转排列
  for (let i = 0; i < N; i++) {
    real[bitReverse(i, Math.log2(N))] = signal[i]
  }

  // 蝶形运算
  for (let size = 2; size <= N; size *= 2) {
    const halfSize = size / 2
    const angle = (-2 * Math.PI) / size
    for (let i = 0; i < N; i += size) {
      for (let j = 0; j < halfSize; j++) {
        const theta = angle * j
        const tpRe = Math.cos(theta) * real[i + j + halfSize] - Math.sin(theta) * imag[i + j + halfSize]
        const tpIm = Math.cos(theta) * imag[i + j + halfSize] + Math.sin(theta) * real[i + j + halfSize]
        real[i + j + halfSize] = real[i + j] - tpRe
        imag[i + j + halfSize] = imag[i + j] - tpIm
        real[i + j] += tpRe
        imag[i + j] += tpIm
      }
    }
  }

  return [real, imag]
}

function bitReverse(x: number, bits: number): number {
  let result = 0
  for (let i = 0; i < bits; i++) {
    result = (result << 1) | (x & 1)
    x >>= 1
  }
  return result
}

/** 计算功率谱 |X(k)|^2，只返回前 N/2+1 个点 */
export function powerSpectrum(real: Float32Array, imag: Float32Array): Float32Array {
  const N = real.length
  const half = N / 2 + 1
  const power = new Float32Array(half)
  for (let i = 0; i < half; i++) {
    power[i] = real[i] * real[i] + imag[i] * imag[i]
  }
  return power
}

/**
 * 创建 Mel 三角滤波器组
 * @param numFilters 滤波器数量（默认 26）
 * @param fftSize FFT 点数
 * @param sampleRate 采样率
 * @param lowFreq 最低频率（默认 0）
 * @param highFreq 最高频率（默认 sampleRate/2）
 */
export function createMelFilterbank(
  numFilters: number,
  fftSize: number,
  sampleRate: number,
  lowFreq = 0,
  highFreq = sampleRate / 2,
): Float32Array[] {
  const lowMel = hzToMel(lowFreq)
  const highMel = hzToMel(highFreq)

  // numFilters + 2 个均匀分布的 Mel 刻度点
  const melPoints = new Float32Array(numFilters + 2)
  for (let i = 0; i < numFilters + 2; i++) {
    melPoints[i] = lowMel + ((highMel - lowMel) * i) / (numFilters + 1)
  }

  // 转换回 Hz 并映射到 FFT bin
  const binPoints = new Float32Array(numFilters + 2)
  const nfft = fftSize / 2 + 1
  for (let i = 0; i < numFilters + 2; i++) {
    const hz = melToHz(melPoints[i])
    binPoints[i] = Math.floor(((fftSize + 1) * hz) / sampleRate)
  }

  // 构建三角滤波器
  const filterbank: Float32Array[] = []
  for (let m = 0; m < numFilters; m++) {
    const filter = new Float32Array(nfft)
    const start = binPoints[m]
    const center = binPoints[m + 1]
    const end = binPoints[m + 2]

    // 上升沿
    for (let k = start; k < center; k++) {
      if (center > start) {
        filter[k] = (k - start) / (center - start)
      }
    }
    // 下降沿
    for (let k = center; k <= end; k++) {
      if (end > center) {
        filter[k] = (end - k) / (end - center)
      }
    }
    filterbank.push(filter)
  }

  return filterbank
}

/** Hz → Mel */
function hzToMel(hz: number): number {
  return 2595 * Math.log10(1 + hz / 700)
}

/** Mel → Hz */
function melToHz(mel: number): number {
  return 700 * (Math.pow(10, mel / 2595) - 1)
}

/**
 * 离散余弦变换 (DCT-II)
 * 从 Mel 滤波器能量中提取倒谱系数
 */
export function dct(input: Float32Array, numCoeffs: number): Float32Array {
  const N = input.length
  const result = new Float32Array(numCoeffs)
  for (let k = 0; k < numCoeffs; k++) {
    let sum = 0
    for (let n = 0; n < N; n++) {
      sum += input[n] * Math.cos((Math.PI * k * (n + 0.5)) / N)
    }
    result[k] = sum
  }
  return result
}

/**
 * 提取单帧 MFCC 特征
 * @param frame PCM float32 音频帧（长度必须是 2 的幂）
 * @param sampleRate 采样率
 * @param numCoeffs MFCC 系数数量（默认 13）
 * @param numFilters Mel 滤波器数量（默认 26）
 */
export function extractMFCC(
  frame: Float32Array,
  sampleRate: number,
  numCoeffs = 13,
  numFilters = 26,
): Float32Array {
  // 1. 加 Hamming 窗
  const window = hammingWindow(frame.length)
  const windowed = applyWindow(frame, window)

  // 2. FFT
  const [real, imag] = fft(windowed)

  // 3. 功率谱
  const power = powerSpectrum(real, imag)

  // 4. Mel 滤波
  const filterbank = createMelFilterbank(numFilters, frame.length, sampleRate)
  const melEnergies = new Float32Array(numFilters)
  for (let m = 0; m < numFilters; m++) {
    let sum = 0
    for (let k = 0; k < power.length; k++) {
      sum += power[k] * filterbank[m][k]
    }
    // 取对数（加小量避免 log(0)）
    melEnergies[m] = Math.log(sum + 1e-10)
  }

  // 5. DCT → MFCC
  return dct(melEnergies, numCoeffs)
}

/** 向量归一化（L2 范数） */
export function normalizeVector(v: Float32Array): Float32Array {
  let norm = 0
  for (let i = 0; i < v.length; i++) norm += v[i] * v[i]
  norm = Math.sqrt(norm)
  if (norm < 1e-10) return v
  const result = new Float32Array(v.length)
  for (let i = 0; i < v.length; i++) result[i] = v[i] / norm
  return result
}

/** 余弦相似度 */
export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0, normA = 0, normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  if (denom < 1e-10) return 0
  return dot / denom
}

/**
 * 将 PCM Int16 数据段切成多个帧并提取 MFCC
 * @param pcm16 PCM 16-bit 数据
 * @param sampleRate 采样率
 * @param frameSize 帧长度（样本数，必须是 2 的幂，默认 512）
 * @param hopSize 帧移（样本数，默认 256）
 */
export function extractMFCCFromPCM(
  pcm16: Int16Array,
  sampleRate: number,
  frameSize = 512,
  hopSize = 256,
  numCoeffs = 13,
): Float32Array[] {
  const frames: Float32Array[] = []
  const totalSamples = pcm16.length

  for (let offset = 0; offset + frameSize <= totalSamples; offset += hopSize) {
    // Int16 → Float32 [-1, 1]
    const frame = new Float32Array(frameSize)
    for (let i = 0; i < frameSize; i++) {
      frame[i] = pcm16[offset + i] / 32768
    }

    // 检查是否为静音帧（能量低于阈值则跳过）
    let energy = 0
    for (let i = 0; i < frameSize; i++) {
      energy += frame[i] * frame[i]
    }
    energy /= frameSize
    if (energy < 0.0001) continue // 跳过静音帧

    frames.push(extractMFCC(frame, sampleRate, numCoeffs))
  }

  return frames
}

/** 计算多帧 MFCC 的均值向量 */
export function averageMFCC(mfccFrames: Float32Array[]): Float32Array {
  if (mfccFrames.length === 0) return new Float32Array(13)
  const numCoeffs = mfccFrames[0].length
  const avg = new Float32Array(numCoeffs)
  for (const frame of mfccFrames) {
    for (let i = 0; i < numCoeffs; i++) {
      avg[i] += frame[i]
    }
  }
  for (let i = 0; i < numCoeffs; i++) {
    avg[i] /= mfccFrames.length
  }
  return avg
}
