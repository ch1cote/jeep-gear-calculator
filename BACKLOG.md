# Product Backlog

Track upcoming features and ideas here as we go. Move completed items to **Done** or mark them `[x]`.

## Backlog

- [ ] **Multi-Vehicle Support (starting with Toyota Tacoma)**
  - Generalize the drivetrain data schema by make/platform (`Jeep`, `Toyota`, etc.) so platforms, engines, transmissions, transfer cases, and axle ratios can be scoped per vehicle make.
  - Add **Toyota Tacoma** trims, stock/aftermarket axle ratios (`3.91`, `4.30`, `4.88`, `5.29`), transfer case low ratio (`2.57:1`), and approximate crank torque curves:
    - **3rd Gen (2016–2023):** `3.5L V6` paired with `AC60F` 6-speed automatic or `RC62F` 6-speed manual.
    - **4th Gen (2024+):** `2.4L Turbo` paired with 8-speed automatic or 6-speed manual.
  - Update the header title and Gearing Guide copy dynamically when a non-Jeep vehicle is selected.

- [ ] **Export Comparison Data to CSV**
  - Add a client-side **Export CSV** action that generates a downloadable `.csv` file with zero backend dependencies.
  - Include all active setups (`Setup A`, `Setup B`, ...), their powertrain/tire summary metrics (`Effective Ratio`, `Crawl Ratio`, `4-Low @ 1k RPM`), and the per-gear breakdown (gear ratios, usable/max speed windows, cruise RPM, and wheel torque).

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
