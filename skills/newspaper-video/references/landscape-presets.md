# Twelve reusable 16:9 widescreen compositions

`python3 scripts/landscape_demo.py /absolute/path/to/NEW_FIXTURE`

Generates an inspectable 16:9 (`1920 × 1080`, 30 fps) widescreen broadsheet fixture from `landscape-presets.json`, refreshing teaching-board specs from `reference-boards-fixtures.json` and binding `motion-plan.json` by SHA-256. All media slots use package-owned synthetic SVGs (`template-example.svg` / `template-example-2.svg`).

| Scene ID | Preset | Portrait Counterpart | 16:9 Broadsheet Composition |
|---|---|---|---|
| `photo` | `wide-hook-photo-headline` | `building-portrait-headline` | Spring double-taped photo + red badge label + broadsheet headline + right thesis |
| `table` | `wide-comparison-table` | `podium-trade-and-photo` | Broadsheet headline + wide multi-column table with row-by-row reveal |
| `timeline` | `wide-photo-timeline-question` | `photo-timeline-question` | Left slanted pinned photo + right 4-anchor timeline + closing red question |
| `compare` | `wide-versus-portraits-hero` | `meeting-versus-portraits` | Left pinned portrait + right container-clipped (`clipToBox`) VS comparison |
| `chart` | `wide-event-line-chart` | `red-chapter-and-rising-chart` | Left chapter photo + right event-anchored `line-chart` (`revealStops` + `eventMarkers`) |
| `reposition` | `wide-focus-reposition` | `portrait-year-resignation` | Photo repositions left-to-right to clear left column for arriving takeaway |
| `evidence-zoom` | `wide-document-evidence-zoom` | `document-portrait-number` | Persistent source `evidence` (red pre-zoom outline → zoom → yellow highlight → `KEY POINT` summary) + right `entity-item` |
| `relations-flow` | `wide-relations-causal-chain` | `podium-quote-and-portraits` | `collage.tint` chapter tint + 4-step `2×2` widescreen `relations` graph with semantic arrows |
| `stage-board` | `wide-four-stage-board` | `four-stage-teaching-board` | Native `1600×720` widescreen `stage-board` schematic curve |
| `check-board` | `wide-eight-check-board` | `eight-check-teaching-board` | Native `1600×720` widescreen `check-board` (left 2×4 status grid + right 2×2 mini-plots) |
| `market-board` | `wide-market-board` | `market-score-and-deltas` | Native `1600×720` widescreen `market-board` (left main/secondary traces + right score/deltas) |
| `wide-motion-showcase` | `wide-motion-film-and-headline` | `phrase-wallet-ballot` | Outlined `inkReveal` headline + native `2.5:1` widescreen `film-frame` motion |

The generated timeline also demonstrates:
- **Content-to-content `color-wipe` transition** across settled `collage` windows (`photo` → `table`) validated via `active_window` in `motion_gate.py`.
- **SwainTalk / channel `brand` lockups** and **`iris` transition** in `1920 × 1080`.
