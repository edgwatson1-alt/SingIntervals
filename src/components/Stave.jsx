import { useEffect, useRef, useState } from 'react'
import { Accidental, Formatter, Renderer, Stave as VFStave, StaveNote } from 'vexflow/bravura'
import { keyAccidentalFor } from '../theory/keys.js'
import { vexAccidental, vexKey } from '../theory/notes.js'

const COLORS = {
  start: '#1d2340',
  help: '#8a90ad',
  target: '#1f9d55',
  active: '#3b6cff',
}

// Logical drawing size. On narrow screens we draw a narrower stave so that,
// scaled up to the container width, the notation comes out bigger.
const WIDE = 360
const NARROW = 280
const HEIGHT = 165

/**
 * Draws one stave with clef + key signature and a row of whole notes.
 * notes: [{ pitch, role: 'start' | 'help' | 'target', active?: bool }]
 */
export default function Stave({ keySig, voice, notes }) {
  const { clef, clefAnnotation, writtenOctaveShift = 0 } = voice
  const ref = useRef(null)
  const [fontsReady, setFontsReady] = useState(false)
  const [WIDTH, setWidth] = useState(WIDE)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width < 480 ? NARROW : WIDE)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // VexFlow loads its music font asynchronously; redraw once it's in.
  useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => alive && setFontsReady(true))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerHTML = ''
    const renderer = new Renderer(el, Renderer.Backends.SVG)
    renderer.resize(WIDTH, HEIGHT)
    const ctx = renderer.getContext()
    const svg = el.querySelector('svg')
    svg.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`)
    // scale to the container width (VexFlow sets fixed inline sizes)
    el.style.width = ''
    el.style.height = ''
    svg.removeAttribute('height')
    svg.removeAttribute('width')
    svg.style.width = '100%'
    svg.style.height = 'auto'

    // generous top/bottom room for ledger-line notes
    const stave = new VFStave(5, 35, WIDTH - 10)
    stave.addClef(clef, 'default', clefAnnotation).addKeySignature(keySig.vex)
    stave.setContext(ctx).draw()

    if (!notes.length) return
    const vfNotes = notes.map(({ pitch, role, active }) => {
      const n = new StaveNote({
        keys: [vexKey({ ...pitch, octave: pitch.octave + writtenOctaveShift })],
        duration: 'w',
        clef,
      })
      // Only show an accidental where the note differs from the key signature.
      if (pitch.acc !== keyAccidentalFor(keySig, pitch.letter)) {
        n.addModifier(new Accidental(vexAccidental(pitch.acc)), 0)
      }
      const color = active ? COLORS.active : COLORS[role]
      n.setStyle({ fillStyle: color, strokeStyle: color })
      return n
    })
    Formatter.FormatAndDraw(ctx, stave, vfNotes)
  }, [keySig, clef, clefAnnotation, writtenOctaveShift, notes, fontsReady, WIDTH])

  return <div className="stave" ref={ref} aria-label="music stave" />
}
