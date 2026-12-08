import synth from '../audio/synth.js'
import { getVoice } from '../theory/questions.js'
import VoiceSwitch from './VoiceSwitch.jsx'

export default function Settings({ settings, onChange, onReset, onClose }) {
  const set = (patch) => onChange({ ...settings, ...patch })

  const test = () => {
    synth.setVolume(settings.volume)
    const v = getVoice(settings.voice)
    const c = v.low + ((12 - (v.low % 12)) % 12) // lowest C in range
    synth.play([{ chord: [c, c + 4, c + 7], dur: 1 }])
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card" role="dialog" aria-label="Settings" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>

        <fieldset>
          <legend>Voice</legend>
          <VoiceSwitch value={settings.voice} onChange={(voice) => set({ voice })} />
        </fieldset>

        <label className="row">
          Volume
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.volume}
            onChange={(e) => set({ volume: Number(e.target.value) })}
          />
          <button className="btn ghost small" onClick={test}>
            🔊 Test
          </button>
        </label>

        <label className="row checkbox">
          <input type="checkbox" checked={settings.tonicChord} onChange={(e) => set({ tonicChord: e.target.checked })} />
          Play the key chord before each note (always on for levels 1–3)
        </label>

        <div className="controls">
          <button
            className="btn miss small"
            onClick={() => {
              if (confirm('Reset all progress and scores?')) onReset()
            }}
          >
            Reset progress
          </button>
          <button className="btn primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
