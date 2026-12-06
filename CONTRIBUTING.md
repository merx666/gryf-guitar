# Contributing to Gryf Guitar

Thank you for helping improve **Gryf**, an MIT-licensed open-source web guitar and bass learning platform built with React 19, Three.js, and Web Audio.

## Local Development

Requirements: Node.js 20+.

```bash
npm install
npm run dev     # Start local Vite dev server (COOP/COEP enabled)
npm run build   # TypeScript verification + Vite build (dist/ + SEO static pages)
npm run preview # Preview production build locally
```

## Contributing Tabs & Improvements

- Use `scripts/tab-ingest.mjs` or the in-app **Tab Importer** to test 6-string ASCII (`.txt`) or `NoteHit[]` JSON (`.json`) charts.
- Keep audio processing strictly non-blocking and client-side under `src/audio/` and `public/workers/`.
- Avoid proprietary third-party external CDN assets that could break `Cross-Origin-Embedder-Policy: require-corp`.
- Submit Pull Requests or report audio interface / pitch detection issues via [GitHub Issues](https://github.com/merx666/gryf-guitar/issues).
