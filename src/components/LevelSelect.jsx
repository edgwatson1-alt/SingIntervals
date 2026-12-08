import { LEVELS } from '../theory/levels.js'
import VoiceSwitch from './VoiceSwitch.jsx'

function Stars({ n }) {
  return (
    <span className="stars" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? 'on' : 'off'}>
          ★
        </span>
      ))}
    </span>
  )
}

/** Short "what this level adds" label for small screens, e.g. "+ M6". */
function whatsNew(lv, prev) {
  if (!prev) return lv.intervals.join(' · ') + ' ↑'
  const parts = lv.intervals.filter((id) => !prev.intervals.includes(id))
  if (lv.dirs.length > prev.dirs.length) parts.push('↓')
  if (lv.allowChromatic) parts.push('minor keys')
  else if (lv.keys.length > prev.keys.length) parts.push('more keys')
  return '+ ' + parts.join(', ')
}

export default function LevelSelect({ progress, onPlay, onSettings, onVoice }) {
  const next = Math.min(progress.unlocked, LEVELS.length)
  return (
    <div className="home">
      <header className="home-head">
        <div>
          <h1>
            Sing<span>Intervals</span>
          </h1>
          <p className="tagline">Sight-singing practice: hear one note, sing the next.</p>
        </div>
        <div className="home-actions">
          <span className="total" title="Total score">
            ⭐ {progress.totalScore}
          </span>
          <button className="btn ghost small" onClick={onSettings} aria-label="Settings">
            ⚙️<span className="hide-sm"> Settings</span>
          </button>
        </div>
      </header>

      <div className="voice-row">
        <span className="voice-label">I sing</span>
        <VoiceSwitch value={progress.settings.voice} onChange={onVoice} />
      </div>

      <button className="btn primary big" onClick={() => onPlay(next)}>
        ▶ {progress.levels[next] ? 'Play' : 'Continue'}: Level {next}
      </button>

      <div className="level-grid">
        {LEVELS.map((lv, i) => {
          const newStuff = whatsNew(lv, LEVELS[i - 1])
          const locked = lv.n > progress.unlocked
          const rec = progress.levels[lv.n]
          return (
            <button
              key={lv.n}
              className={`level-tile ${locked ? 'locked' : ''} ${rec?.stars ? 'done' : ''}`}
              disabled={locked}
              onClick={() => onPlay(lv.n)}
            >
              <div className="lvl-num">{locked ? '🔒' : lv.n}</div>
              <div className="lvl-title">{lv.title}</div>
              <div className="lvl-ints full">
                {lv.intervals.join(' · ')} {lv.dirs.length === 1 ? '↑' : '↕'}
              </div>
              <div className="lvl-ints short">{newStuff}</div>
              <Stars n={rec?.stars ?? 0} />
              {rec?.best > 0 && <div className="lvl-best">Best {rec.best}</div>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export { Stars }
