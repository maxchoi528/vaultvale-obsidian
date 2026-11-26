# VaultVale — Design System & Craft Specification

## 1. Visual World & Product Thesis
- **Brand & Surface Concept**: **16-bit Hi-Bit Cozy Homestead & Subterranean Knowledge Cavern** (`HearthCraft Lab`).
- **Surface Mode**:
  - **Plugin View (`ItemView`)**: *Experience + Operate* — The living dual-layer pixel canvas (surface homestead + subterranean strata) leads immediately from the first pixel; the surrounding Obsidian HUD stays quiet, scannable, tactile, and restrained.
  - **Settings & License Panels**: *Operate* — Native Obsidian settings cadence, clear controls, explicit action labels, zero ads or dark-pattern popups outside settings/biome picker.
  - **Landing Page (`vaultvale-site`)**: *Persuade + Experience* — Hero leads directly with an interactive, live-playable VaultVale world canvas before scroll.

---

## 2. Hue-Shifted Color System (Zero Neon Slop)
All colors use deliberate warm/cool hue shifting across shadows and highlights (never pure `#000000` black shadows or oversaturated `#00FF00` neon).

### Light Surface ("Hearthwood Parchment")
| Token | Hex | Role | Contrast Notes |
| :--- | :--- | :--- | :--- |
| `--vv-canvas` | `#f5ead7` | Primary warm parchment surface | Base reading/HUD background |
| `--vv-surface` | `#fbf6ec` | Elevated oak-paper panel | >= 1.06 subtle lift |
| `--vv-surface-muted` | `#eadac0` | Sub-panels, table stripes, hover rows | Derived from parchment hue |
| `--vv-border` | `#c8ab80` | Honey cedar structural borders | Paired with inner highlight `#fff8eb` |
| `--vv-border-deep` | `#6e452b` | Cedar frame bevels (pixel panels) | Warm wood shadow |
| `--vv-ink` | `#2b1b12` | Primary espresso cedar text | **13.1:1** on `#f5ead7` |
| `--vv-ink-muted` | `#6b4c37` | Secondary captions & timestamps | **5.9:1** on `#f5ead7` |
| `--vv-accent` | `#3d6f36` | Sage canopy primary CTA / growth | **6.1:1** with `#fbf6ec` text |
| `--vv-accent-warm` | `#b86b1b` | Harvest amber / focus ember badge | High-legibility warm ochre |

### Dark Surface ("Subterranean Cavern Slate")
| Token | Hex | Role | Contrast Notes |
| :--- | :--- | :--- | :--- |
| `--vv-canvas` | `#161e2b` | Deep twilight/cavern slate canvas | Explicitly composed, not inverted |
| `--vv-surface` | `#1e293b` | Elevated slate ledge panel | Subtle separation |
| `--vv-surface-muted` | `#253349` | Interactive cards / hover state | Derived from slate hue |
| `--vv-border` | `#374966` | Slate bevel hairline | Crisp structural edge |
| `--vv-border-deep` | `#0e141e` | Cavern shadow edge | Hue-shifted deep indigo |
| `--vv-ink` | `#efe6d5` | Warm parchment-tinted body text | **12.4:1** on `#161e2b` |
| `--vv-ink-muted` | `#a4b3c7` | Secondary stats & strata depth labels | **7.1:1** on `#161e2b` |
| `--vv-accent` | `#38bdf8` | Crystal cyan action / portal highlight | Paired with `#0e1724` dark ink (**9.3:1**) |
| `--vv-accent-warm` | `#f59e0b` | Lantern ember focus & streak highlights | Warm glow contrast |

### 6 Original World Biomes (1 Free + 5 Pro)
1. **Sunlit Clover Meadow** (`meadow`, Free): Cedar wood, sage pasture, sunlit amber crops, loam & slate cavern below.
2. **Amber Harvest Orchard** (`autumn`, Pro): Russet maple leaves, spiced pumpkin soil, golden wheat, warm sandstone cavern.
3. **Dawn Petal Terrace** (`blossom`, Pro): Soft sakura-blush canopy, moss stone lanterns, pale rose twilight, jade cavern.
4. **Starlit Frost Hearth** (`winter`, Pro): Crisp alpine snowdrifts, aurora dusk sky, warm cabin hearthglow, ice-crystal cavern.
5. **Luminous Spore Grotto** (`mycelium`, Pro): Deep woodland twilight, bioluminescent teal & violet fungi, emerald moss strata.
6. **Basalt Ember Sanctum** (`ember`, Pro): Volcanic slate cliffs, glowing amber lantern shrines, amethyst & molten-gold deep veins.

---

## 3. Typography & Hierarchy (Strict Offline Policy)
- **Zero external font CDN calls** (Obsidian plugin compliance).
- **World Canvas Plaques & Counters**: Rendered cleanly via our custom integer-scaled `5x7` crisp pixel bitmap font directly inside Canvas (`image-rendering: pixelated`) — guaranteed identical sharpness on Windows, macOS, and Linux.
- **HUD, Inspector Tooltip, Controls & Settings**: Inherit Obsidian's `--font-interface` and `--font-monospace` (`font-variant-numeric: tabular-nums` for word counts, streaks, and timer countdowns) at >= 13px–14px readable scale (`min 12px` metadata only). NEVER use blocky pixel fonts for long body text or settings labels.

---

## 4. Motion & Interaction Engineering (`emil-design-eng` + `impeccable`)
- **Canvas World Loop**:
  - `requestAnimationFrame` throttled cleanly for ambient pixel life (flickering lantern embers, gentle swaying herbs, drifting fireflies/snow/spores, wandering companion idle steps).
  - **Lifecycle Discipline**: Automatically pauses RAF when `document.hidden` is true, when Obsidian view leaf loses visibility/size 0, or when `prefers-reduced-motion: reduce` is active (renders a serene crisp static scene instead).
- **HUD & Overlay Motion**:
  - Custom easing: `--vv-ease-out: cubic-bezier(0.23, 1, 0.32, 1)`.
  - Button press confirmation: `:active:not(:disabled) { transform: scale(0.97); transition: transform 110ms var(--vv-ease-out); }`.
  - Tooltip / Drawer reveals: `160ms var(--vv-ease-out)` opacity + `4px` translateY; exit faster (`110ms`).
  - Under `@media (prefers-reduced-motion: reduce)`: disable transforms and shorten transitions cleanly while preserving state clarity.

---

## 5. Quality Floor & Anti-Slop Bans
- **Zero emoji chrome** inside UI controls or HUD buttons — all icons use custom 16×16 inline geometric/pixel-aligned SVGs (`stroke-width: 1.75` or crisp integer `<rect>` paths).
- **Zero tacky 1px black boxes** — HUD frames use subtle double-bevel wooden/slate borders (`1px solid var(--vv-border)` + crisp `inset 0 1px 0` highlight).
- **Zero native game IP references** — 100% original sprite geometry, names, palettes, and offline WebAudio synthesis.
