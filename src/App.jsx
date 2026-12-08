import { useEffect, useState } from 'react'
import './App.css'
import synth from './audio/synth.js'
import LevelSelect from './components/LevelSelect.jsx'
import Practice from './components/Practice.jsx'
import Settings from './components/Settings.jsx'
import Summary from './components/Summary.jsx'
import { defaultProgress, loadProgress, recordSet, saveProgress } from './state/progress.js'
import { PASS_MARK, starsFor, weakSpots } from './state/scoring.js'

export default function App() {
  const [progress, setProgress] = useState(loadProgress)
  const [screen, setScreen] = useState({ name: 'home' })
  const [showSettings, setShowSettings] = useState(false)
  // bumped to remount Practice on retry
  const [runId, setRunId] = useState(0)

  useEffect(() => saveProgress(progress), [progress])
  useEffect(() => synth.setVolume(progress.settings.volume), [progress.settings.volume])

  const play = (level) => {
    synth.ensure() // unlock audio inside the click
    setRunId((n) => n + 1)
    setScreen({ name: 'practice', level })
  }

  const finish = (set) => {
    const correct = set.results.filter((r) => r.correct).length
    const anyHelp = set.results.some((r) => r.usedHelp)
    const stars = starsFor(correct, set.results.length, anyHelp)
    const passed = correct >= PASS_MARK
    setProgress((p) => recordSet(p, set.level, { score: set.score, stars, passed }))
    setScreen({
      name: 'summary',
      set: { ...set, correct, stars, passed, weak: weakSpots(set.results) },
    })
  }

  const home = () => {
    synth.stop()
    setScreen({ name: 'home' })
  }

  return (
    <main className="app">
      {screen.name === 'home' && (
        <LevelSelect
          progress={progress}
          onPlay={play}
          onSettings={() => setShowSettings(true)}
          onVoice={(voice) => setProgress((p) => ({ ...p, settings: { ...p.settings, voice } }))}
        />
      )}
      {screen.name === 'practice' && (
        <Practice
          key={runId}
          levelNo={screen.level}
          settings={progress.settings}
          onFinish={finish}
          onQuit={home}
        />
      )}
      {screen.name === 'summary' && (
        <Summary
          set={screen.set}
          onHome={home}
          onRetry={() => play(screen.set.level)}
          onNext={() => play(screen.set.level + 1)}
        />
      )}
      {showSettings && (
        <Settings
          settings={progress.settings}
          onChange={(settings) => setProgress((p) => ({ ...p, settings }))}
          onReset={() => {
            setProgress((p) => ({ ...defaultProgress(), settings: p.settings }))
            setShowSettings(false)
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </main>
  )
}
