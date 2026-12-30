# Product Backlog

Track upcoming features and ideas here as we go. Move completed items to **Done** or mark them `[x]`.

## Backlog

- [ ] **Robust Voice & Natural-Language Setup Input** *(currently hidden)*
  - Existing prototype hooks (`src/hooks/useVoiceInput.js`, `src/utils/voiceParser.js`) remain in the repo for future reuse.
  - Add live transcript preview and user confirmation before mutating setup fields.
  - Support multi-setup comparison commands (e.g., *"Compare a JL Rubicon on 37s with 4.88s against a Tacoma TRD Pro"*), fuzzy matching across makes/trims/engines/transmissions, and a typed natural-language command box fallback for browsers without Web Speech API support.

## Done

- [x] Overland Dusk dark theme, Hero Stage, sticky desktop sidebar, and mobile `55vh` animated Edit drawer
- [x] 3.6L Pentastar, 2.0L Turbo (JL), 3.0L EcoDiesel (JL/JT), and 3.8L V6 (JK) engines & crank torque curves
- [x] JT/JL 6-speed manual (`D478 / AL6`) and JK Wrangler transmissions (`W5A580`, `NSG370`, `42RLE`)
- [x] Segmented multi-setup gear pill outlines, multi-engine torque silhouettes, and `Engine Dyno` view
- [x] DigitalOcean App Platform deployment config for `gears.rongaulden.com`
- [x] Export comparison data to CSV (`Export CSV` in Setup Comparison table)
- [x] Multi-Vehicle Support: Toyota Tacoma 3rd Gen (3.5L V6, AC60F/RC62F) & 4th Gen (2.4L i-FORCE / i-FORCE MAX, AL80F/RC60F), Make selector, make-aware title & Guide
