# SingIntervals

A gamified sight-singing trainer. The app plays a starting note and shows it on a stave, asks you to sing an interval, then reveals the answer so you can mark yourself. There are 10 levels, from Major 2nds and Perfect 5ths in C major up to all 12 intervals in every key. See [SPEC.md](SPEC.md).

**Play it:** https://edgwatson1-alt.github.io/SingIntervals/

## Development

```bash
npm install
npm run dev      # start the dev server
npm test         # unit tests (Vitest)
npm run lint     # Oxlint
npm run build    # production build
```

## Layout

- `src/theory/`: notes, intervals, keys, levels, question generation and the HELP ME sequence (pure JS, unit-tested)
- `src/audio/synth.js`: Web Audio synthesiser (no sound files)
- `src/state/`: scoring rules and localStorage progress
- `src/components/`: React screens; `Stave.jsx` draws the notation with VexFlow

## Deployment

Every push to `main` runs the tests, builds the app and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).
One-time setup: in the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
