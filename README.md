# KIMI — GRIDO1 Racing Systems / Kimi Antonelli

React 18 + TypeScript + Vite recreation of the one-page driver site. three.js (hero scene) and Lenis (smooth scroll) are the only runtime dependencies besides React;
the spring solver, ticker, scroll triggers, text reveals, sticky stack, circuit trace, halftone, chequered dissolves, contour backdrops and loader are hand-written.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run typecheck
```

## Layout
- `src/lib/` — ticker, spring solver, tween, hooks (`useSpringStyle`, `useScrub`, `useInView`), halftone engine, lap trace, units
- `src/scene/` — `tier.ts`, `shaders.ts`, `scene.ts` (HeroScene: portrait parallax, Draco helmet, burn, liquid reveal, wireframe wave, contour backdrop)
- `src/data/` — dot lattice (8,004), map vectors, circuit path (derived from the lap centreline), content
- `src/components/` — Reveal/Rise text+block springs, Veil, HeroCanvas, MapStage, Chequer, Contours, CtaButton, Bracket, MobileMenu
- `src/sections/` — Hero, Season, Timeline, Paddock, Footer; `src/App.tsx` is the sticky recede stack
- `src/config.ts` — `ASSET_BASE_URL` and Draco decoder path

## Notes
- Assets load from `https://storage.getlayers.ai/assets/kimi-04a9449ab2/`. A failed asset shows a banner naming the URL.
- The 900-point circuit path is resampled at 3-unit steps from `LAP_CENTRELINE` (its length matches the specified 4805.57 exactly).
- The white track under the lap is the centreline stroked at 10 map-units (the designer's variable-width ribbon path was not carried over).
# kimi
