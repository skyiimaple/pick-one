import Taro from '@tarojs/taro'

interface WebAudioParamLike {
  value: number
  setValueAtTime?: (value: number, startTime: number) => void
  exponentialRampToValueAtTime?: (value: number, endTime: number) => void
}

interface WebAudioGainNodeLike {
  gain: WebAudioParamLike
  connect: (destination: unknown) => void
}

interface WebAudioBiquadFilterLike {
  type: string
  frequency: WebAudioParamLike
  Q?: WebAudioParamLike
  connect: (destination: unknown) => void
}

interface WebAudioBufferLike {
  getChannelData: (channel: number) => Float32Array
}

interface WebAudioBufferSourceLike {
  buffer: WebAudioBufferLike | null
  loop: boolean
  connect: (destination: unknown) => void
  start: (when?: number) => void
  stop: () => void
  disconnect?: () => void
}

interface WebAudioContextLike {
  sampleRate?: number
  currentTime?: number
  state?: string
  destination: unknown
  createBuffer: (channels: number, length: number, sampleRate: number) => WebAudioBufferLike
  createBufferSource: () => WebAudioBufferSourceLike
  createBiquadFilter?: () => WebAudioBiquadFilterLike
  createGain: () => WebAudioGainNodeLike
  resume?: () => Promise<void> | void
  close?: () => Promise<void> | void
}

export interface HearthAudioController {
  isSupported: () => boolean
  start: () => boolean
  stop: () => void
  setIntensity: (intensity: number) => void
  triggerStoke: () => void
  dispose: () => void
}

function getWebAudioFactory(): (() => WebAudioContextLike) | null {
  try {
    const taroAny = Taro as unknown as {
      createWebAudioContext?: () => WebAudioContextLike
    }
    if (typeof taroAny.createWebAudioContext === 'function') {
      return () => taroAny.createWebAudioContext!()
    }
    const g = globalThis as unknown as {
      wx?: { createWebAudioContext?: () => WebAudioContextLike }
    }
    if (typeof g.wx?.createWebAudioContext === 'function') {
      return () => g.wx!.createWebAudioContext!()
    }
  } catch {
    return null
  }
  return null
}

function fillFireBedBuffer(buffer: WebAudioBufferLike, sampleRate: number) {
  const data = buffer.getChannelData(0)
  let lastBrown = 0
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1
    // Warm brown-noise bed
    lastBrown = (lastBrown + 0.032 * white) / 1.032
    let sample = lastBrown * 2.1

    // Occasional soft micro-crackle directly embedded in the loop
    if (Math.random() < 0.0018) {
      sample += (Math.random() * 2 - 1) * 0.45
    }
    // Gentle fade at loop boundaries so looping never clicks
    const edgeSamples = Math.min(480, Math.floor(sampleRate * 0.02))
    let env = 1
    if (i < edgeSamples) env = i / edgeSamples
    else if (i > data.length - edgeSamples) env = (data.length - i) / edgeSamples
    data[i] = Math.max(-0.95, Math.min(0.95, sample * env))
  }
}

function createPopBuffer(ctx: WebAudioContextLike, durationSec: number): WebAudioBufferLike {
  const sr = ctx.sampleRate || 22050
  const len = Math.max(256, Math.floor(sr * durationSec))
  const buffer = ctx.createBuffer(1, len, sr)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < len; i += 1) {
    const t = i / len
    const decay = Math.exp(-t * 14)
    data[i] = (Math.random() * 2 - 1) * decay * 0.9
  }
  return buffer
}

export function createHearthAudio(): HearthAudioController {
  let ctx: WebAudioContextLike | null = null
  let bedSource: WebAudioBufferSourceLike | null = null
  let masterGain: WebAudioGainNodeLike | null = null
  let popTimer: ReturnType<typeof setTimeout> | null = null
  let running = false
  let intensity = 1.0

  function clearPopTimer() {
    if (popTimer !== null) {
      clearTimeout(popTimer)
      popTimer = null
    }
  }

  function playPopBurst(gainScale = 0.22) {
    if (!ctx || !masterGain || !running) return
    try {
      const popSrc = ctx.createBufferSource()
      popSrc.buffer = createPopBuffer(ctx, 0.045 + Math.random() * 0.035)
      popSrc.loop = false
      const popGain = ctx.createGain()
      popGain.gain.value = gainScale * (0.65 + Math.random() * 0.55)
      if (typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = 1400 + Math.random() * 2200
        popSrc.connect(filter)
        filter.connect(popGain)
      } else {
        popSrc.connect(popGain)
      }
      popGain.connect(masterGain)
      popSrc.start(0)
    } catch {
      // Ignore individual pop errors on constrained devices.
    }
  }

  function scheduleNextPop() {
    clearPopTimer()
    if (!running) return
    const delayMs = 340 + Math.random() * 1400
    popTimer = setTimeout(() => {
      playPopBurst(0.18 + Math.min(0.24, intensity * 0.1))
      scheduleNextPop()
    }, delayMs)
  }

  function applyVolume() {
    if (!masterGain) return
    try {
      masterGain.gain.value = Math.max(0.08, Math.min(0.65, 0.28 * intensity))
    } catch {
      // Ignore gain update failure.
    }
  }

  function stop() {
    running = false
    clearPopTimer()
    if (bedSource) {
      try {
        bedSource.stop()
        bedSource.disconnect?.()
      } catch {
        // Already stopped.
      }
      bedSource = null
    }
  }

  return {
    isSupported: () => getWebAudioFactory() !== null,

    start: () => {
      if (running) return true
      const factory = getWebAudioFactory()
      if (!factory) return false
      try {
        if (!ctx) {
          ctx = factory()
        }
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          void Promise.resolve(ctx.resume()).catch(() => {})
        }
        const sr = ctx.sampleRate || 22050
        const bedLen = Math.floor(sr * 2.5)
        const bedBuffer = ctx.createBuffer(1, bedLen, sr)
        fillFireBedBuffer(bedBuffer, sr)

        const gain = ctx.createGain()
        masterGain = gain
        applyVolume()
        gain.connect(ctx.destination)

        const src = ctx.createBufferSource()
        src.buffer = bedBuffer
        src.loop = true
        if (typeof ctx.createBiquadFilter === 'function') {
          const lowpass = ctx.createBiquadFilter()
          lowpass.type = 'lowpass'
          lowpass.frequency.value = 540
          src.connect(lowpass)
          lowpass.connect(gain)
        } else {
          src.connect(gain)
        }
        src.start(0)
        bedSource = src
        running = true
        scheduleNextPop()
        return true
      } catch {
        stop()
        return false
      }
    },

    stop,

    setIntensity: (next: number) => {
      intensity = Math.max(0.35, Math.min(1.5, Number.isFinite(next) ? next : 1.0))
      applyVolume()
    },

    triggerStoke: () => {
      if (!running) return
      playPopBurst(0.36)
      setTimeout(() => playPopBurst(0.28), 95)
    },

    dispose: () => {
      stop()
      if (ctx) {
        try {
          if (typeof ctx.close === 'function') {
            void Promise.resolve(ctx.close()).catch(() => {})
          }
        } catch {
          // Ignore close failure.
        }
        ctx = null
      }
      masterGain = null
    },
  }
}
