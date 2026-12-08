// Música ambiente xerada no navegador (Web Audio). Sen ficheiros nin dereitos de autor:
// cada ambiente é unha receita (escala, acordes, timbres, tempo) que se toca ao chou, sen fin.

import { tx } from '../i18n'

export const MOODS = [
  { id: 'taberna', label: tx("Taberna"), emoji: '🍺', hint: tx("fantasía, aventuras") },
  { id: 'bosque',  label: tx("Bosque"),  emoji: '🌲', hint: tx("natureza, familia") },
  { id: 'lounge',  label: tx("Lounge"),  emoji: '🎷', hint: tx("cartas, conversa") },
  { id: 'espazo',  label: tx("Espazo"),  emoji: '🌌', hint: tx("ciencia ficción") },
  { id: 'tension', label: tx("Tensión"), emoji: '🕯️', hint: tx("misterio, roles ocultos") },
]

const R = {
  taberna: { tempo: 92, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], chords: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-2, 2, 5]], bars: 2,
    pad: { type: 'triangle', gain: 0.05, cutoff: 1400 }, lead: { type: 'triangle', gain: 0.09, decay: 0.45, prob: 0.55, oct: 12 },
    bass: { gain: 0.10 }, perc: 'tavern', noise: null },
  bosque: { tempo: 70, root: 55, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bars: 2,
    pad: { type: 'sine', gain: 0.06, cutoff: 1800 }, lead: { type: 'sine', gain: 0.10, decay: 0.9, prob: 0.4, oct: 12 },
    bass: { gain: 0.06 }, perc: null, noise: 'wind' },
  lounge: { tempo: 76, root: 53, scale: [0, 2, 3, 5, 7, 9, 10], chords: [[0, 3, 7, 10], [5, 9, 12, 15], [-2, 2, 5, 9], [3, 7, 10, 14]], bars: 1,
    pad: { type: 'sine', gain: 0.05, cutoff: 2200, keys: true }, lead: { type: 'sine', gain: 0.07, decay: 0.6, prob: 0.3, oct: 12 },
    bass: { gain: 0.11 }, perc: 'lofi', noise: 'vinyl' },
  espazo: { tempo: 54, root: 45, scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 4, 7, 11], [2, 6, 9, 14], [-1, 4, 7, 11], [-3, 2, 7, 9]], bars: 4,
    pad: { type: 'sawtooth', gain: 0.035, cutoff: 900 }, lead: { type: 'sine', gain: 0.06, decay: 2.2, prob: 0.22, oct: 24 },
    bass: { gain: 0.07 }, perc: null, noise: null },
  tension: { tempo: 66, root: 40, scale: [0, 1, 3, 5, 7, 8, 10], chords: [[0, 7, 12], [1, 8, 13], [0, 7, 12], [-2, 5, 10]], bars: 4,
    pad: { type: 'sawtooth', gain: 0.03, cutoff: 600 }, lead: { type: 'triangle', gain: 0.05, decay: 1.5, prob: 0.15, oct: 24 },
    bass: { gain: 0.09 }, perc: 'heart', noise: 'wind' },
}

const hz = m => 440 * Math.pow(2, (m - 69) / 12)
const pick = a => a[Math.floor(Math.random() * a.length)]

export class AmbientPlayer {
  constructor() { this.ctx = null; this.mood = null; this.timer = null; this.volume = 0.6 }

  _init() {
    if (this.ctx) return
    const Ctx = window.AudioContext || window.webkitAudioContext
    this.ctx = new Ctx()
    const c = this.ctx
    this.master = c.createGain(); this.master.gain.value = 0
    this.master.connect(c.destination)
    // reverberación: resposta ao impulso feita con ruído que se apaga
    const len = c.sampleRate * 2.8, ir = c.createBuffer(2, len, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) }
    this.verb = c.createConvolver(); this.verb.buffer = ir
    const wet = c.createGain(); wet.gain.value = 0.45
    this.verb.connect(wet); wet.connect(this.master)
    this.dry = c.createGain(); this.dry.gain.value = 0.8; this.dry.connect(this.master)
    this.bus = c.createGain(); this.bus.connect(this.dry); this.bus.connect(this.verb)
    const nl = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, nl, c.sampleRate)
    const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1
  }

  _tone(freq, t, dur, { type = 'sine', gain = 0.1, attack = 0.01, release = 0.3, cutoff = 4000 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter()
    o.type = type; o.frequency.value = freq; o.detune.value = (Math.random() - 0.5) * 8
    f.type = 'lowpass'; f.frequency.value = cutoff
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack)
    g.gain.setTargetAtTime(0, t + Math.max(attack, dur - release), release / 3)
    o.connect(f); f.connect(g); g.connect(this.bus)
    o.start(t); o.stop(t + dur + release * 2)
  }

  _noise(t, dur, { gain = 0.05, type = 'bandpass', freq = 1000, q = 1, attack = 0.002 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(f); f.connect(g); g.connect(this.bus)
    s.start(t, Math.random()); s.stop(t + dur + 0.05)
  }

  _wind() {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain()
    s.buffer = this.noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.7
    g.gain.value = this.mood === 'lounge' ? 0.012 : 0.025
    if (this.mood === 'lounge') { f.type = 'highpass'; f.frequency.value = 3000 }
    lfo.frequency.value = 0.07; lg.gain.value = 300; lfo.connect(lg); lg.connect(f.frequency)
    s.connect(f); f.connect(g); g.connect(this.bus); s.start(); lfo.start()
    this.bg = [s, lfo]
  }

  _bar(t, r, bar) {
    const beat = 60 / r.tempo, barDur = beat * 4
    const chord = r.chords[Math.floor(bar / r.bars) % r.chords.length]
    if (bar % r.bars === 0) {
      const dur = barDur * r.bars
      chord.forEach(n => this._tone(hz(r.root + 12 + n), t, dur, { type: r.pad.type, gain: r.pad.gain, attack: r.pad.keys ? 0.02 : dur * 0.3, release: r.pad.keys ? 1.2 : dur * 0.35, cutoff: r.pad.cutoff }))
      this._tone(hz(r.root - 12 + chord[0]), t, dur, { type: 'sine', gain: r.bass.gain, attack: 0.05, release: 1.5, cutoff: 400 })
    }
    // melodía ao chou dentro da escala, en corcheas
    for (let i = 0; i < 8; i++) {
      if (Math.random() > r.lead.prob * (i % 2 ? 0.6 : 1)) continue
      const deg = Math.random() < 0.5 ? pick(chord) : pick(r.scale)
      this._tone(hz(r.root + r.lead.oct + deg), t + i * beat / 2, r.lead.decay, { type: r.lead.type, gain: r.lead.gain * (0.6 + Math.random() * 0.4), attack: 0.005, release: r.lead.decay, cutoff: 3500 })
    }
    for (let b = 0; b < 4; b++) {
      const tb = t + b * beat
      if (r.perc === 'tavern') {
        if (b % 2 === 0) this._noise(tb, 0.25, { gain: 0.18, type: 'lowpass', freq: 180, q: 4 })
        this._noise(tb + beat / 2, 0.08, { gain: 0.03, type: 'highpass', freq: 6000 })
      } else if (r.perc === 'lofi') {
        if (b === 0 || b === 2) this._noise(tb, 0.3, { gain: 0.16, type: 'lowpass', freq: 120, q: 6 })
        if (b === 1 || b === 3) this._noise(tb, 0.15, { gain: 0.05, type: 'bandpass', freq: 1800, q: 0.8 })
        this._noise(tb + beat / 2, 0.05, { gain: 0.018, type: 'highpass', freq: 7000 })
      } else if (r.perc === 'heart' && b % 2 === 0) {
        this._noise(tb, 0.22, { gain: 0.2, type: 'lowpass', freq: 90, q: 8 })
        this._noise(tb + 0.22, 0.22, { gain: 0.12, type: 'lowpass', freq: 80, q: 8 })
      }
    }
  }

  play(mood) {
    this._init()
    if (this.ctx.state === 'suspended') this.ctx.resume()
    this.stop(true)
    this.mood = mood
    const r = R[mood]
    if (r.noise) this._wind()
    const g = this.master.gain, now = this.ctx.currentTime
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(this.volume, now + 2)
    let bar = 0, next = now + 0.1
    const barDur = (60 / r.tempo) * 4
    const tick = () => {
      while (next < this.ctx.currentTime + 1.2) { this._bar(next, r, bar++); next += barDur }
    }
    tick(); this.timer = setInterval(tick, 300)
  }

  stop(quick = false) {
    clearInterval(this.timer); this.timer = null
    if (this.bg) { this.bg.forEach(n => { try { n.stop() } catch {} }); this.bg = null }
    if (this.ctx && !quick) {
      const g = this.master.gain, now = this.ctx.currentTime
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 1.2)
    }
    this.mood = quick ? this.mood : null
  }

  setVolume(v) {
    this.volume = v
    if (this.ctx && this.timer) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2)
  }
}

export const ambient = new AmbientPlayer()
