import { midiToFreq } from '../theory/notes.js'

// A soft "electric piano / music box" tone made from a few sine partials,
// each with its own decay (higher partials fade faster, like a real string).
const PARTIALS = [
  { ratio: 1, amp: 1, decay: 1.6 },
  { ratio: 2, amp: 0.35, decay: 0.9 },
  { ratio: 3, amp: 0.15, decay: 0.6 },
  { ratio: 4, amp: 0.08, decay: 0.4 },
  { ratio: 5, amp: 0.04, decay: 0.3 },
]

class Synth {
  ctx = null
  master = null
  volume = 0.7
  active = new Set() // nodes that can be stopped
  timers = new Set()
  pending = new Set() // resolvers of play() promises still running

  /** Must first be called from a user gesture (browser autoplay rules). */
  ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.volume
      // gentle compressor so chords don't clip
      const comp = this.ctx.createDynamicsCompressor()
      this.master.connect(comp).connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') this.ctx.resume()
    return this.ctx
  }

  setVolume(v) {
    this.volume = v
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02)
  }

  /** Stop everything that's sounding or scheduled. */
  stop() {
    for (const t of this.timers) clearTimeout(t)
    this.timers.clear()
    for (const resolve of this.pending) resolve(false)
    this.pending.clear()
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const { osc, gain } of this.active) {
      try {
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(gain.gain.value, now)
        gain.gain.linearRampToValueAtTime(0, now + 0.03)
        osc.stop(now + 0.05)
      } catch {
        // already stopped
      }
    }
    this.active.clear()
  }

  _tone(midi, when, dur, velocity) {
    const ctx = this.ctx
    const freq = midiToFreq(midi)
    const peak = 0.22 * velocity
    for (const p of PARTIALS) {
      if (freq * p.ratio > 12000) continue
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq * p.ratio
      const gain = ctx.createGain()
      const a = peak * p.amp
      gain.gain.setValueAtTime(0, when)
      gain.gain.linearRampToValueAtTime(a, when + 0.012)
      // decay towards a sustain level, then release at the end of the note
      gain.gain.setTargetAtTime(a * 0.35, when + 0.012, p.decay / 4)
      gain.gain.setTargetAtTime(0, when + dur, 0.12)
      osc.connect(gain).connect(this.master)
      osc.start(when)
      osc.stop(when + dur + 0.8)
      const node = { osc, gain }
      this.active.add(node)
      osc.onended = () => this.active.delete(node)
    }
  }

  /**
   * Play a sequence of events. Each event is { midi } or { chord: [midi...] },
   * with optional dur (seconds) and gap after it. onEvent(i) fires as each
   * event starts (for highlighting). Resolves when the sequence ends, or
   * straight away with false if stop() was called first.
   */
  play(events, { onEvent } = {}) {
    this.stop()
    const ctx = this.ensure()
    let t = ctx.currentTime + 0.06
    const startedAt = t
    events.forEach((ev, i) => {
      const dur = ev.dur ?? 0.75
      const midis = ev.chord ?? (ev.midi != null ? [ev.midi] : [])
      for (const m of midis) this._tone(m, t, dur, ev.chord ? 0.6 : 1)
      if (onEvent) this._at(t - startedAt, () => onEvent(i))
      t += dur + (ev.gap ?? 0.08)
    })
    const total = t - startedAt
    return new Promise((resolve) => {
      this.pending.add(resolve)
      this._at(total, () => {
        this.pending.delete(resolve)
        resolve(true)
      })
    })
  }

  _at(seconds, fn) {
    const id = setTimeout(() => {
      this.timers.delete(id)
      fn()
    }, seconds * 1000)
    this.timers.add(id)
    return id
  }
}

const synth = new Synth()
export default synth
