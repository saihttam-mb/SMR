# Super Mole Rat – Lab Escape

A zero-build, browser-based **16:9 (`1066×600`)** platformer and subterranean adventure built in **p5.js** with procedural vector art and a built-in Web Audio synth soundtrack & sound effects engine.

Play as a naked mole rat escaping a secret laboratory across **13 levels and 4 distinct gameplay acts**: classic side-scrolling platforming through the Lab & City (**Levels 1–6**), *Limbo* × *Blackthorne*-inspired subterranean puzzle labyrinths (**Levels 7–9**), top-down fog-of-war alligator chase mazes (**Levels 10–12**), and a **Psychedelic Jungle** finale (**Level 13**).

---

## How to Run

No build step, no bundler, and no `npm` required.

### Option 1 — Local Server (Recommended)
```bash
python3 -m http.server 8080
```
Then open **`http://localhost:8080`** in Chrome, Firefox, or Edge.

### Option 2 — Open Directly
Open [`index.html`](index.html) directly in any modern browser. *(A local server is recommended if your browser restricts local storage or audio autoplay on `file://` URLs.)*

### Interactive Preview Tools
- **`preview_sewer.html`** — Interactive zoom/pan blueprint viewer for **Levels 7–12** showing full layouts, riddles, connection arrows, lifts, enemies, and traps
- **`preview_themes.html`** — Visual showcase for platformer themes, parallax backgrounds, platforms, floor obstacles, and enemies
- **`preview_music.html`** — Web Audio audition player for all built-in retro-synth tracks

**External Dependency:** p5.js v1.7.0 is loaded via CDN (`https://cdn.jsdelivr.net/npm/p5@1.7.0/lib/p5.js`).

---

## Controls

### Global & Menu
| Key | Action |
|---|---|
| `Enter` / `R` | Start (Title), restart (Game Over), continue (Level Complete) |
| `P` | Pause / resume |
| `F` / button | Toggle fullscreen (16:9 responsive scaling) |
| `M` / Title button | Toggle background music On / Off |
| `1` / `2` / `3` (Title) | Select **Easy** / **Normal** / **Hard** difficulty |
| `C` | Open **Dev Cheat Mode** (jump directly to any level or boss) |
| `T` / `Q` | Enter Test Mode (Title) / Skip current test level |

### Act 1 & Act 4 — Side-Scrolling Platformer (Levels 1–6 & 13)
| Key | Action |
|---|---|
| `←` `→` / `A` `D` | Run left / right |
| `Space` / `W` / `↑` | Jump (hold in mid-air to fire **Lab Jetpack** if owned) |

### Act 2 — Subterranean Sewer Labyrinth (Levels 7–9)
| Key | Action |
|---|---|
| `←` `→` / `A` `D` | Move left / right |
| `Space` / `W` / `↑` | Jump, automatic ledge mantle, wall-kick, or Jetpack hover |
| `E` / `Shift` | Turn valves, pull 3-position levers, strike organ pipes, dig dirt (`W+E` digs up-forward, `S+E` digs down), or **hold `E`** to push/pull crates |
| `S` / `↓` | Hide inside dark `[S]` Shadow Alcoves to evade Searchlight Sentinels & the Beast |

### Act 3 — Top-Down Sewer Chase (Levels 10–12)
| Key | Action |
|---|---|
| `W` `A` `S` `D` / Arrows | 8-way movement with corner-sliding assist |
| `Space` | Fire **Stunning Spark** (stuns nearby alligators) |
| `E` | Trigger nearby **Flush Valve** (blasts pressurized water down corridors) |
| `Shift` | **Jetpack Hover-Dash** (if owned; glides across sticky sludge) |

---

## 13-Level Campaign

| Levels | Act & Mode | Zones & Highlights | Music |
|---|---|---|---|
| **1–2** | **Act 1 · Lab** *(Platformer)* | **Containment Lab** → **Bio-Hazard Wing** — Workbench tabletops, spilled-flask acid, biohazard drums, live cables. | *Dojo Synth* |
| **3–4** | **Act 1 · Vents** *(Platformer)* | **Main Air Ducts** → **Deep Exhaust Shafts** — Spinning HVAC fans, steam-jet vents, hanging spiders. **Level 4 Boss: The Scientist (`5 HP`).** | *Secret Lab 5/4* |
| **5–6** | **Act 1 · City** *(Platformer)* | **City Alleys** → **Downtown Night** — Dusk/neon streets, swooping pigeons, leaping city rats. **Level 6 Boss: Shady Stray Cat (`5 Hearts`).** | *Shadow Escape* |
| **7–9** | **Act 2 · Sewer Labyrinth** *(Side-View Puzzle)* | **Upper Drains** (`4560×2520`), **Flooded Junction** (`5400×2880`), **Deep Sump / Drowned Cathedral** (`8640×4680`) — Vertical chain-hoist lifts, recessed acid pits, wooden crates & pressure plates, Blackthorne `[S]` shadow alcoves, age-pictogram chimes, stepped flood cisterns & buoyant rafts, Three Sleepers 3×3 levers, Tonleiter Organ Pipe Choir (auto-pauses music inside the pipe room), caged Giant Alligator chase & living acid-pit bridge, periodic green toxic fume vents, 2-stomp Bandit Raccoons carrying caged Baby Mole Rats, Mind Leeches, and Jaw Traps. | *West Coast Bounce* *(auto-mutes in Lv 9 Organ Room)* |
| **10–12** | **Act 3 · Sewer Chase** *(Top-Down Maze)* | **Catacombs Entry** (`23×17`), **Cistern Maze** (`27×21`), **Gator Nest** (`31×23`) — Persistent Fog of War, dedicated right-side minimap sidebar, Mole-Sized Grates, Flush Valves, Stunning Sparks, Rampage Pills, timed alligator reinforcements, and a random **Torch** in Level 12 that reveals the entire labyrinth. | *(Atmospheric)* |
| **13** | **Act 4 · Finale** *(Platformer)* | **Psychedelic Jungle** — Neon canopy, biting floor Snakes, coconut-throwing Tree Apes, and the **Giant Snake End Boss (`5 Hearts`, tail-stomp battle)** with custom jungle SFX. | *Psychedelic Jungle* |

---

## Retro Gadget Shop, Companions & Skins

Collect coins and chain enemy stomps (`1.5×`–`3×` combo bonuses) to visit the **Retro Gadget Shop** after Levels **3, 6, 9, and 12**:

- **Extra Heart (`100` coins)**: Permanent `+1` heart up to the **7-heart maximum**.
- **Speed Pill (`20` coins)**: Stacks up to Level 2 (`+15%` / `+30%` movement speed).
- **Hedgehog Suit (`75` coins)**: Spiky back lets you parry charging gators in Act 3 and pop spiders/rats from below.
- **Lab Jetpack (`40` coins)**: Mid-air hover in side-view levels and Hover-Dash across sludge in top-down mazes (breaks if you lose a heart).
- **Unlockable Skins** *(saved in `localStorage`; resets to default skin on death restart while keeping unlocked skins)*: **Classic**, **Albino**, **Hazmat**, and **Cyber** (glows above fog).
- **Baby Mole Rat Companions**: Free trapped Baby Mole Rats from Bandit Raccoons (Levels 7–9), hidden diggable burrows (Levels 7 & 9), or Mystery Boxes. You can **collect multiple Baby Mole Rats** — they trail behind you (`► BABY ×N`) and each absorbs 1 hit.

---

## Difficulty Modes

Selectable on the Title Screen (`1` / `2` / `3`) and persisted in `localStorage`:

| Mode | Speed & Density | Act 2 (Levels 7–9) | Act 3 (Levels 10–12) |
|---|---|---|---|
| **Easy** | `0.72×` speed, `0.62×` spawns | ~50% fewer spiders, patrolling rats & pit gators; longer fume vent safe windows | No extra timed alligator spawns |
| **Normal** *(default)* | `1.00×` speed, `1.00×` spawns | Full enemy & hazard roster | Spawns a new alligator every **20 seconds** |
| **Hard** | `1.55×` speed, `1.25×` spawns | Faster patrols, tighter chase pacing | Spawns a new alligator every **15 seconds** |

---

## Project Structure

```text
├── index.html               Main game entry point (loads p5.js + modular js/ scripts)
├── style.css                16:9 responsive scaling & fullscreen button
├── preview_sewer.html       Interactive blueprint viewer for Levels 7–12
├── preview_themes.html      Visual preview for platformer themes & enemies
├── preview_music.html       Interactive Web Audio soundtrack audition player
├── js/
│   ├── config.js            Constants, difficulty presets, level metadata, global state
│   ├── level_gen.js         Seeded procedural platformer generator, ratings, Test Mode
│   ├── art.js               Procedural vector sprites (Mole Rat, enemies, items, doors)
│   ├── themes.js            Levels 1–4 parallax backgrounds, platforms & obstacles
│   ├── themes_outdoor.js    Levels 5–6 City & outdoor parallax themes
│   ├── entities.js          Platformer Player, enemies, platforms, coins, SurpriseBox
│   ├── boss.js              Level 4 ScientistBoss & Level 6 StrayCatBoss
│   ├── sewer_sideview.js    Act 2 engine (Levels 7–9): lifts, crates, vents, raccoons, gators
│   ├── sewer_lv9.js         Level 9 Drowned Cathedral: levers, organ pipes, Beast chase, leeches
│   ├── sewer_topdown.js     Act 3 engine (Levels 10–12): mazes, fog of war, sidebar minimap, Torch
│   ├── jungle.js            Act 4 Level 13 Psychedelic Jungle, Snakes, Apes, Giant Snake Boss & SFX
│   ├── music.js             Web Audio lookahead retro-synth music engine
│   ├── music_extra.js       Additional synth tracks (including West Coast Bounce)
│   ├── shop.js              Retro Gadget Shop & persistent skins
│   ├── ui.js                HUD, Title, Pause, Cheat Mode, Game Over, Level Complete
│   └── main.js              p5.js lifecycle, 60 Hz fixed-timestep loop, input & music routing
├── levels/best_levels.js    Curated platformer levels
├── backup.py                Snapshot & rollback manager (writes to backups/CHANGELOG.md)
└── select_best_levels.py    CLI tool: smr_complete.json → levels/best_levels.js
```
