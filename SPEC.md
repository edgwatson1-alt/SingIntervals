# SingIntervals — MVP Spec

A browser app for practising **sight-singing intervals**. The app plays a starting note and shows it on a stave. You sing the interval it asks for, reveal the answer, mark yourself, and work up through 10 levels. No microphone is needed.

Stack: React 19 + Vite (the existing project), plain JavaScript, no backend. Progress is saved in `localStorage`.

---

## 1. Core loop (one "round")

1. **Prompt.** The app picks a key, a starting note and an interval with a direction, based on the current level.
   - The **starting note is played** (piano-like tone) and **drawn on a treble stave**, with the key signature shown.
   - Text prompt, e.g. **"Sing a Perfect 5th UP"** plus a ↑ or ↓ arrow.
   - **Replay note** button (no penalty).
2. **Sing.** The user sings the target note out loud, holding it.
3. **Reveal** (button, or the spacebar). The app plays the target note, which lets you hear whether you were on it, then plays the whole interval (start note → target note). The target note appears on the stave.
4. **Self-mark.** Two buttons: **✅ Nailed it** / **❌ Missed it** (keyboard shortcuts: Y / N). Then the next round starts.
5. **HELP ME** button (available before Reveal):
   - Plays the scale of the current key **step by step from the starting note towards the target**, in the interval's direction, and **stops on the note just before the target**. That gap is the note you need to sing.
   - Example: in C major, starting on C, a Perfect 5th up: help plays C–D–E–F and then (silence) where G would be.
   - Chromatic intervals (e.g. a minor 3rd in a major key, or a tritone) use the scale steps and then a chromatic passing note, still stopping before the target.
   - Using help halves that round's points.

## 2. Levels (1 = very easy → 10 = advanced)

The interval order follows how often intervals occur in melodies and how they are usually taught in sight-singing: step-wise motion (2nds) is by far the most common, then 3rds, then the "anchor" leaps (P5, P4, octave), then 6ths, 7ths and the tritone.

| Lvl | Intervals | Direction | Keys | Start note |
|----|-----------|-----------|------|------------|
| 1 | M2, P5 | Up | C | Tonic only (C4) |
| 2 | M2, M3, P5 | Up | C | Tonic |
| 3 | M2, M3, P4, P5 | Up & down | C | Tonic |
| 4 | m2, M2, m3, M3, P4, P5 | Up & down | C, G, F | Tonic or dominant |
| 5 | Level 4 + P8 | Up & down | C, G, F, D, B♭ | Any scale degree |
| 6 | Level 5 + M6 | Up & down | Up to 2♯/2♭ | Any scale degree |
| 7 | Level 6 + m6 | Up & down | Up to 3♯/3♭ | Any scale degree |
| 8 | Level 7 + m7 | Up & down | Up to 4♯/4♭ | Any scale degree |
| 9 | Level 8 + M7 | Up & down | All major keys | Any scale degree |
| 10 | All 12 incl. tritone; minor keys too | Up & down | All major + minor | Any note incl. chromatic |

- **Voice switch** (on the home screen and in Settings): **Bass** F2–D4 (bass clef), **Tenor** C3–A4 (treble clef with an 8 below, written an octave up), **Alto** F3–D5 (treble), **Soprano** C4–A5 (treble, the default). **Every note the app plays** for that voice stays inside its range: start notes, targets, HELP ME runs and key chords.
- Levels 1–3 also play a short **tonic chord** first to set the key. From level 4 on it is optional (a setting).
- In levels 1–9 the target note is **diatonic** (in the key) wherever possible.

## 3. Gamification

- **Points per round:** 100 for "Nailed it", halved if HELP ME was used, and 0 for "Missed it".
- **Streak** counter. Every 5 in a row gives a ×1.5 multiplier, and the streak shows a 🔥 flame.
- **Level progression:** a level is a set of **10 rounds**. You pass with **≥ 6/10 correct**, which unlocks the next level.
- **Stars per level:** ★ pass (6–7), ★★ 8–9, ★★★ 10/10 with no help.
- **Level select screen:** a grid of 10 tiles showing locked/unlocked state, stars and best score.
- **End-of-set summary:** score, accuracy, and which intervals you missed most ("Work on: m3 ↓").
- Everything is saved in `localStorage`.

## 4. Screens

1. **Home / Level select:** voice switch, 10 level tiles, a total score, and buttons for Settings and "Continue".
2. **Practice:** stave, prompt, buttons (Replay · HELP ME · Reveal → Nailed it / Missed it), round progress (3/10), score and streak.
3. **Set summary:** results, stars, and Next level / Retry / Home.
4. **Settings (modal):** voice (Bass / Tenor / Alto / Soprano), volume, tonic chord on/off, reset progress.

Browsers only allow sound after a click. Choosing a level is always a click, so no separate start screen is needed.

## 5. Technical design

- **Audio out:** the browser's built-in Web Audio API, synthesising a soft "electric piano / music box" tone: a sine wave plus a few quieter overtones, with a fast attack and a gentle fade. Each note is calculated from its MIDI number (A4 = 440 Hz), so every pitch is exactly in tune. No sound files, no extra libraries, and it works offline. Notes are scheduled on the audio clock, so the HELP ME scale and intervals keep steady timing.
- **Notation:** **VexFlow** draws the stave, clef, key signature and notes.
- **Music theory:** a small pure-JS module covering notes, MIDI numbers, key signatures, correct spelling (e.g. an F♯ in D major, not G♭), interval tables and scale generation. Unit-testable.
- **Structure:**
  ```
  src/
    theory/      notes.js, intervals.js, scales.js, levels.js
    audio/       synth.js
    components/  Stave.jsx, LevelSelect.jsx, Practice.jsx, Summary.jsx, Settings.jsx
    state/       progress.js (localStorage), gameReducer.js
    App.jsx
  ```
- **Tests:** Vitest for the theory module and the scoring logic.

## 6. Out of scope for the MVP

Microphone pitch detection (possible later), accounts and cloud sync, sample-based instruments (possible later), melodic dictation (multi-note phrases), harmonic intervals, rhythm, solfège syllables display, mobile app wrappers, leaderboards.

## 7. Decisions (agreed)

1. Answers are checked by **self-marking**. No microphone.
2. Notation uses **VexFlow**.
3. The pass mark is **6/10** per level.
