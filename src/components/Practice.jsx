import { useCallback, useEffect, useMemo, useState } from 'react'
import synth from '../audio/synth.js'
import { getLevel } from '../theory/levels.js'
import { midiOf, pitchName, samePitch } from '../theory/notes.js'
import { generateQuestion, getVoice, helpSequence, tonicChord } from '../theory/questions.js'
import { ROUNDS_PER_SET, multiplierFor, scoreAnswer } from '../state/scoring.js'
import Stave from './Stave.jsx'

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
// The last question asked, so a new set never opens with the question the last set ended on.
let lastAsked = null

export default function Practice({ levelNo, settings, onFinish, onQuit }) {
  const level = getLevel(levelNo)
  const range = getVoice(settings.voice)
  // One key per set, so the ear can settle into it.
  const [key] = useState(() => pick(level.keys))
  const [question, setQuestion] = useState(() => generateQuestion(level, key, range, lastAsked))
  useEffect(() => { lastAsked = question }, [question])
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState('ask') // 'ask' | 'revealed'
  const [usedHelp, setUsedHelp] = useState(false)
  const [helpNotes, setHelpNotes] = useState(null)
  const [active, setActive] = useState(null) // index of the note sounding now
  const [results, setResults] = useState([])
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [flash, setFlash] = useState(null)

  const withChord = level.alwaysTonicChord || settings.tonicChord

  // What's drawn on the stave: the start note (or the help run), plus the
  // target once revealed.
  const shown = useMemo(() => {
    const base = (helpNotes ?? [question.start]).map((pitch) => ({
      pitch,
      role: samePitch(pitch, question.start) ? 'start' : 'help',
    }))
    if (phase === 'revealed') base.push({ pitch: question.target, role: 'target' })
    return base.map((n, i) => ({ ...n, active: i === active }))
  }, [helpNotes, question, phase, active])

  const startIdx = helpNotes ? helpNotes.findIndex((p) => samePitch(p, question.start)) : 0
  const targetIdx = (helpNotes ?? [question.start]).length

  const playStart = useCallback(
    (includeChord) => {
      const events = []
      if (includeChord) events.push({ chord: tonicChord(question).map(midiOf), dur: 1.1, gap: 0.35 })
      events.push({ midi: midiOf(question.start), dur: 1.3 })
      const startEvent = events.length - 1
      synth
        .play(events, { onEvent: (i) => setActive(i === startEvent ? startIdx : null) })
        .then(() => setActive(null))
    },
    [question, startIdx],
  )

  // Each new question: sound the key (if enabled) and the starting note.
  useEffect(() => {
    playStart(withChord)
    return () => synth.stop()
    // only when the question changes, not when help changes startIdx
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question])

  const playAnswer = (withTargetFirst) => {
    const s = midiOf(question.start)
    const t = midiOf(question.target)
    const events = [
      { midi: s, dur: 0.8, gap: 0.05 },
      { midi: t, dur: 1.2 },
    ]
    const order = [startIdx, targetIdx]
    if (withTargetFirst) {
      events.unshift({ midi: t, dur: 1.4, gap: 0.5 })
      order.unshift(targetIdx)
    }
    synth.play(events, { onEvent: (i) => setActive(order[i]) }).then(() => setActive(null))
  }

  const replay = () => (phase === 'revealed' ? playAnswer(false) : playStart(false))

  const help = () => {
    if (phase !== 'ask') return
    const seq = helpSequence(question)
    setUsedHelp(true)
    setHelpNotes(seq)
    synth
      .play(seq.map((p) => ({ midi: midiOf(p), dur: 0.6, gap: 0.05 })), { onEvent: setActive })
      .then(() => setActive(null))
  }

  // Reveal: the target alone first (so you can compare it with what you
  // sang), then the whole interval.
  const reveal = () => {
    if (phase !== 'ask') return
    setPhase('revealed')
    playAnswer(true)
  }

  const mark = (correct) => {
    if (phase !== 'revealed') return
    const r = scoreAnswer({ correct, usedHelp, streak })
    const result = {
      interval: question.interval.short,
      intervalName: question.interval.name,
      dir: question.dir,
      correct,
      usedHelp,
      points: r.points,
    }
    const newResults = [...results, result]
    const newScore = score + r.points
    setResults(newResults)
    setScore(newScore)
    setStreak(r.streak)
    setFlash(correct ? { points: r.points, multiplier: r.multiplier, id: round } : { miss: true, id: round })

    if (round + 1 >= ROUNDS_PER_SET) {
      synth.stop()
      onFinish({ level: levelNo, key, results: newResults, score: newScore })
      return
    }
    setRound(round + 1)
    setQuestion(generateQuestion(level, key, range, question))
    setPhase('ask')
    setUsedHelp(false)
    setHelpNotes(null)
    setActive(null)
  }

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.target.closest?.('input, select, textarea')) return
      const k = e.key.toLowerCase()
      if (k === ' ' || k === 'enter') {
        e.preventDefault()
        reveal()
      } else if (k === 'r') replay()
      else if (k === 'h') help()
      else if (k === 'y') mark(true)
      else if (k === 'n') mark(false)
      else if (k === 'escape') onQuit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const arrow = question.dir === 'up' ? '↑' : '↓'
  const mult = multiplierFor(streak)

  return (
    <div className="practice">
      <header className="practice-bar">
        <button className="link" onClick={onQuit} title="Back to levels (Esc)">
          ← Levels
        </button>
        <div className="practice-title">
          <span className="full">
            Level {levelNo} · {level.title} · {range.label}
          </span>
          <span className="short">
            L{levelNo} · {range.label}
          </span>
        </div>
        <div className="stats">
          <span className="score" title="Score">
            ⭐ {score}
          </span>
          <span className={`streak ${streak >= 5 ? 'hot' : ''}`} title="Streak">
            {streak >= 5 ? '🔥' : '⚡'} {streak}
            {mult > 1 && <small> ×{mult}</small>}
          </span>
        </div>
      </header>

      <div className="round-dots" aria-label={`Round ${round + 1} of ${ROUNDS_PER_SET}`}>
        {Array.from({ length: ROUNDS_PER_SET }, (_, i) => {
          const r = results[i]
          const cls = r ? (r.correct ? 'ok' : 'miss') : i === round ? 'now' : ''
          return <span key={i} className={`dot ${cls}`} />
        })}
      </div>

      <section className="card practice-card">
        <div className="q-main">
        <div className="key-label">
          {key.label} · start on <strong>{pitchName(question.start)}</strong>
        </div>

        <h2 className="prompt">
          Sing a <span className="interval">{question.interval.name}</span>{' '}
          <span className={`dir ${question.dir}`}>
            {arrow} {question.dir.toUpperCase()}
          </span>
        </h2>

        <Stave keySig={key} voice={range} notes={shown} />
        </div>

        <div className="q-side">
        {phase === 'revealed' && (
          <div className="answer">
            It was <strong>{pitchName(question.target)}</strong>
          </div>
        )}

        {flash && (
          <div key={flash.id} className={`flash ${flash.miss ? 'miss' : 'ok'}`}>
            {flash.miss ? 'Keep going!' : `+${flash.points}${flash.multiplier > 1 ? ` ×${flash.multiplier}` : ''}`}
          </div>
        )}

        <div className={`controls play-controls ${phase}`}>
          {phase === 'ask' ? (
            <>
              <button key="replay-start" className="btn ghost" onClick={replay} title="Replay the starting note (R)">
                🔁 Replay note
              </button>
              <button key="help" className="btn help" onClick={help} title="Play the scale up to the target (H)">
                🆘 HELP ME
              </button>
              <button key="reveal" className="btn primary wide" onClick={reveal} title="Hear the answer (Space)">
                Reveal 👂
              </button>
            </>
          ) : (
            <>
              <button key="replay-answer" className="btn ghost wide" onClick={replay} title="Replay the interval (R)">
                🔁 Replay
              </button>
              <button key="miss" className="btn miss" onClick={() => mark(false)} title="N">
                ❌ Missed it
              </button>
              <button key="ok" className="btn ok" onClick={() => mark(true)} title="Y">
                ✅ Nailed it
              </button>
            </>
          )}
        </div>

        <p className="hint">
          {phase === 'ask'
            ? usedHelp
              ? 'Sing the missing note, then Reveal. (Help halves the points.)'
              : 'Sing the note out loud and hold it, then press Reveal.'
            : 'Were you on it? Be honest. Replay it if you need to.'}
        </p>
        </div>
      </section>

      <p className="shortcuts">Space Reveal · R Replay · H Help · Y / N Mark · Esc Quit</p>
    </div>
  )
}
