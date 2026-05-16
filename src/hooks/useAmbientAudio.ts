import { useState, useRef, useCallback, useEffect } from 'react'
import { type TimeOfDay } from '../types/timeOfDay'

/**
 * Lo-fi beat generator with mood per time-of-day.
 *   sunrise → chill lo-fi
 *   day     → energetic lo-fi
 *   sunset  → mellow chill
 *   night   → calm ambient
 */

// ── Mood configs ───────────────────────────────────────────────────
interface MoodConfig {
  bpm: number
  kickVol: number
  snareVol: number
  hhVol: number
  bassVol: number
  chordVol: number
  chordFilter: number  // lowpass cutoff for chords
  warmthFilter: number // master lowpass
  masterVol: number
  chordType: OscillatorType
}

const MOODS: Record<TimeOfDay, MoodConfig> = {
  sunrise: {
    bpm: 68, kickVol: 0.5, snareVol: 0.1, hhVol: 0.06,
    bassVol: 0.3, chordVol: 0.035, chordFilter: 600,
    warmthFilter: 4500, masterVol: 0.55, chordType: 'triangle',
  },
  day: {
    bpm: 82, kickVol: 0.7, snareVol: 0.16, hhVol: 0.1,
    bassVol: 0.4, chordVol: 0.045, chordFilter: 900,
    warmthFilter: 6000, masterVol: 0.65, chordType: 'sawtooth',
  },
  sunset: {
    bpm: 65, kickVol: 0.45, snareVol: 0.09, hhVol: 0.05,
    bassVol: 0.3, chordVol: 0.03, chordFilter: 500,
    warmthFilter: 4000, masterVol: 0.5, chordType: 'triangle',
  },
  night: {
    bpm: 58, kickVol: 0.3, snareVol: 0.06, hhVol: 0.03,
    bassVol: 0.25, chordVol: 0.025, chordFilter: 400,
    warmthFilter: 3000, masterVol: 0.45, chordType: 'sine',
  },
}

const LOOKAHEAD = 0.12

// ── Chord progressions ─────────────────────────────────────────────
const PROGRESSIONS = [
  [
    { bass: 87.31, chord: [174.61, 220.0, 261.63, 329.63] },
    { bass: 82.41, chord: [164.81, 196.0, 246.94, 293.66] },
    { bass: 110.0, chord: [220.0, 261.63, 329.63, 392.0] },
    { bass: 73.42, chord: [146.83, 174.61, 220.0, 261.63] },
  ],
  [
    { bass: 65.41, chord: [130.81, 164.81, 196.0, 246.94] },
    { bass: 110.0, chord: [220.0, 261.63, 329.63, 392.0] },
    { bass: 87.31, chord: [174.61, 220.0, 261.63, 329.63] },
    { bass: 98.0, chord: [196.0, 246.94, 293.66, 349.23] },
  ],
  [
    { bass: 73.42, chord: [146.83, 174.61, 220.0, 261.63] },
    { bass: 98.0, chord: [196.0, 246.94, 293.66, 349.23] },
    { bass: 65.41, chord: [130.81, 164.81, 196.0, 246.94] },
    { bass: 110.0, chord: [220.0, 261.63, 329.63, 392.0] },
  ],
]

// ── Sound generators ───────────────────────────────────────────────

function createNoiseBuffer(ctx: AudioContext, duration: number) {
  const len = Math.floor(ctx.sampleRate * duration)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  return buf
}

function playKick(ctx: AudioContext, time: number, dest: AudioNode, vol: number) {
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(120, time)
  osc.frequency.exponentialRampToValueAtTime(40, time + 0.1)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(vol, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35)
  osc.connect(gain).connect(dest)
  osc.start(time)
  osc.stop(time + 0.4)
}

function playSnare(ctx: AudioContext, time: number, dest: AudioNode, noiseBuf: AudioBuffer, vol: number) {
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuf
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 3000
  filter.Q.value = 0.8
  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(vol, time)
  noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1)
  noise.connect(filter).connect(noiseGain).connect(dest)
  noise.start(time)
  noise.stop(time + 0.15)

  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.value = 185
  const oscGain = ctx.createGain()
  oscGain.gain.setValueAtTime(vol, time)
  oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08)
  osc.connect(oscGain).connect(dest)
  osc.start(time)
  osc.stop(time + 0.1)
}

function playHiHat(ctx: AudioContext, time: number, dest: AudioNode, noiseBuf: AudioBuffer, vol: number) {
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuf
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 8000
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(vol, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04)
  noise.connect(filter).connect(gain).connect(dest)
  noise.start(time)
  noise.stop(time + 0.06)
}

function playBass(ctx: AudioContext, time: number, freq: number, dur: number, dest: AudioNode, vol: number) {
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.value = freq
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 300
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, time)
  gain.gain.linearRampToValueAtTime(vol, time + 0.05)
  gain.gain.setValueAtTime(vol, time + dur * 0.8)
  gain.gain.linearRampToValueAtTime(0, time + dur)
  osc.connect(filter).connect(gain).connect(dest)
  osc.start(time)
  osc.stop(time + dur + 0.05)
}

function playChord(ctx: AudioContext, time: number, freqs: number[], dur: number, dest: AudioNode, mood: MoodConfig) {
  freqs.forEach((freq: number, i: number) => {
    const osc = ctx.createOscillator()
    osc.type = mood.chordType
    osc.frequency.value = freq + (i - 1.5) * 0.5
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = mood.chordFilter
    filter.Q.value = 0.3
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(mood.chordVol, time + 0.3)
    gain.gain.setValueAtTime(mood.chordVol, time + dur * 0.7)
    gain.gain.linearRampToValueAtTime(0, time + dur)
    osc.connect(filter).connect(gain).connect(dest)
    osc.start(time)
    osc.stop(time + dur + 0.1)
  })
}

// ── Engine ──────────────────────────────────────────────────────────

interface LofiEngine {
  ctx: AudioContext
  masterGain: GainNode
  warmth: BiquadFilterNode
  stop: () => void
  setMood: (mood: MoodConfig) => void
}

function buildLofiEngine(initialMood: MoodConfig): LofiEngine {
  const ctx = new window.AudioContext()
  let currentMood = initialMood

  const masterGain = ctx.createGain()
  masterGain.gain.setValueAtTime(0, ctx.currentTime)
  masterGain.gain.linearRampToValueAtTime(currentMood.masterVol, ctx.currentTime + 2)

  const warmth = ctx.createBiquadFilter()
  warmth.type = 'lowpass'
  warmth.frequency.value = currentMood.warmthFilter
  warmth.Q.value = 0.2

  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -20
  comp.knee.value = 15
  comp.ratio.value = 3
  comp.attack.value = 0.01
  comp.release.value = 0.25

  masterGain.connect(warmth).connect(comp).connect(ctx.destination)

  const noiseBuf = createNoiseBuffer(ctx, 0.2)

  let eighth = 60 / currentMood.bpm / 2
  let bar = eighth * 8
  let nextStepTime = ctx.currentTime + 0.1
  let currentStep = 0
  let progIndex = 0
  const TOTAL_STEPS = 32

  function scheduleStep(time: number, step: number) {
    const prog = PROGRESSIONS[progIndex % PROGRESSIONS.length]
    const barIdx = Math.floor(step / 8)
    const stepInBar = step % 8
    const chordData = prog[barIdx]

    if (stepInBar === 0 || stepInBar === 4) {
      playKick(ctx, time, masterGain, currentMood.kickVol)
    }
    if (stepInBar === 2 || stepInBar === 6) {
      playSnare(ctx, time, masterGain, noiseBuf, currentMood.snareVol)
    }
    if (stepInBar === 7 && barIdx % 2 === 1) {
      playSnare(ctx, time, masterGain, noiseBuf, currentMood.snareVol * 0.5)
    }

    const hhVel = stepInBar % 2 === 0 ? currentMood.hhVol : currentMood.hhVol * 0.5
    playHiHat(ctx, time, masterGain, noiseBuf, hhVel)

    if (stepInBar === 0) {
      playBass(ctx, time, chordData.bass, bar * 0.85, masterGain, currentMood.bassVol)
      playChord(ctx, time, chordData.chord, bar * 0.9, masterGain, currentMood)
    }
  }

  function tick() {
    while (nextStepTime < ctx.currentTime + LOOKAHEAD) {
      scheduleStep(nextStepTime, currentStep)
      nextStepTime += eighth
      currentStep++
      if (currentStep >= TOTAL_STEPS) {
        currentStep = 0
        progIndex++
      }
    }
  }

  const intervalId = setInterval(tick, 40)

  function stop() {
    clearInterval(intervalId)
    const now = ctx.currentTime
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setValueAtTime(masterGain.gain.value, now)
    masterGain.gain.linearRampToValueAtTime(0, now + 1.5)
    setTimeout(() => ctx.close(), 1600)
  }

  function setMood(mood: MoodConfig) {
    currentMood = mood
    eighth = 60 / mood.bpm / 2
    bar = eighth * 8
    const now = ctx.currentTime
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setValueAtTime(masterGain.gain.value, now)
    masterGain.gain.linearRampToValueAtTime(mood.masterVol, now + 3)
    warmth.frequency.cancelScheduledValues(now)
    warmth.frequency.setValueAtTime(warmth.frequency.value, now)
    warmth.frequency.linearRampToValueAtTime(mood.warmthFilter, now + 3)
  }

  return { ctx, masterGain, warmth, stop, setMood }
}

// ── React hook ─────────────────────────────────────────────────────

export function useAmbientAudio(autoStart = false, timeOfDay: TimeOfDay = 'sunrise') {
  const [isPlaying, setIsPlaying] = useState(false)
  const engineRef = useRef<LofiEngine | null>(null)

  const start = useCallback(async () => {
    if (engineRef.current) return
    const engine = buildLofiEngine(MOODS[timeOfDay])
    if (engine.ctx.state === 'suspended') await engine.ctx.resume()
    engineRef.current = engine
    setIsPlaying(true)
  }, [timeOfDay])

  const stop = useCallback(() => {
    if (!engineRef.current) return
    engineRef.current.stop()
    engineRef.current = null
    setIsPlaying(false)
  }, [])

  const toggle = useCallback(() => {
    if (isPlaying) stop()
    else start()
  }, [isPlaying, start, stop])

  // Mood transitions when timeOfDay changes
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setMood(MOODS[timeOfDay])
    }
  }, [timeOfDay])

  // Auto-start on first user gesture
  useEffect(() => {
    if (!autoStart) return
    const handler = () => {
      start()
      document.removeEventListener('click', handler)
      document.removeEventListener('keydown', handler)
      document.removeEventListener('touchstart', handler)
    }
    document.addEventListener('click', handler)
    document.addEventListener('keydown', handler)
    document.addEventListener('touchstart', handler)
    return () => {
      document.removeEventListener('click', handler)
      document.removeEventListener('keydown', handler)
      document.removeEventListener('touchstart', handler)
    }
  }, [autoStart, start])

  useEffect(() => {
    return () => {
      engineRef.current?.stop()
      engineRef.current = null
    }
  }, [])

  return { isPlaying, start, stop, toggle }
}
