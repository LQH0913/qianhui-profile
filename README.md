# QIAN HUI Profile

A responsive, scrapbook-style portfolio built from the supplied OJO draft.

## Run locally

```powershell
npm run dev
```

Then open `http://127.0.0.1:4173`.

The site is dependency-free at runtime. GSAP 3.15.0, ScrollTrigger, and SplitText are bundled in `vendor/`; no build step is required.

## Visual assets

The painted motifs in `assets/illustrations/` were cropped from the supplied OJO illustration sheet. The site uses only the motifs that reinforce the portfolio narrative; the watermarked reference board is intentionally not reproduced.

## Included interactions

- GSAP hero timeline with SplitText line reveals
- Perspective-based hero diorama with separate z-depth layers
- Pointer-driven 3D rotation for the hero, photo collage, film strip, skill cards, and contact note
- ScrollTrigger section entrances and scrubbed paper collage motion
- Selectable work previews with animated film-strip frames
- Skill-card pointer tilt
- Smooth two-layer custom cursor using `gsap.quickTo`
- Scroll-aware navigation with accurate active and back-to-top states
- Responsive layout and reduced-motion support
