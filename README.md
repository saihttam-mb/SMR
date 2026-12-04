# Super Mole Rat – Lab Escape

A browser-based 16:9 side-scrolling platformer built in **p5.js** with procedural art and a built-in Web Audio synth soundtrack. Play as a naked mole rat escaping a secret laboratory — across the lab workbench, through the ventilation ducts, out into the city streets, across sunny meadows, and into the deep forest — dodging hazards, defeating end-of-act bosses, collecting the hidden key, and reaching the exit door before the 120-second timer runs out.

---

## Getting Started

No build step, no npm, no server required.

**Option 1 — Open directly:**
```
index.html   →  open in Firefox, Chrome, or Edge
```

**Option 2 — Local server (recommended if your browser blocks local file features):**
```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

**Interactive Previews:**
- `preview_themes.html` — inspect all 10 level themes, parallax backgrounds, platforms, floor obstacles, and enemies
- `preview_music.html` — audition all 15 built-in Web Audio retro-synth tracks

**CDN dependency:** p5.js v1.7.0 is loaded from `https://cdn.jsdelivr.net/npm/p5@1.7.0/lib/p5.js`.

---

## Controls

| Key | Action |
|---|---|
| `→` / `D` | Run right |
| `←` / `A` | Run left |
| `Space` / `W` / `↑` | Jump (from ground, platform, or solid hurdle) |
| `P` | Pause / resume |
| `F` / button | Toggle fullscreen (16:9 responsive scaling) |
| `M` / Title button | Toggle background music On / Off (default: Off) |
| `1` / `2` / `3` (Title) | Select **Easy** / **Normal** / **Hard** difficulty |
| `C` | Open **Dev Cheat Mode** (jump directly to Levels 1–10, `B` for Lv 4 Boss, `K` for Lv 6 Boss) |
| `Enter` / `R` | Start (title), restart (game over), next level (level complete) |
| `T` / click Test Mode | Enter Test Mode (title screen) |
| `Q` | Skip current level (test mode) |
| `1` / `G`, `2` / `M`, `3` / `B` | Rate level Good / Medium / Bad (test rating screen) |
| `S` / `E` | Stop testing / Export `smr_complete.json` (test rating screen) |

---

## Escape Progression (10 Themed Levels)

Every zone features 3-layer parallax backgrounds, themed static & moving platforms, substantial **solid floor hurdles** (jump over *or* stand on top), and **floor hazards** (jump over):

| Levels | Act / Zones | Atmosphere & Floor Elements | Music (when ON) |
|---|---|---|---|
| **1–2** | **Containment Lab** → **Bio-Hazard Wing** | Lab workbench tabletop (test-tube racks, microscopes, spilled-flask acid puddles) → alert-lit corridor (biohazard drums, live sparking cables). *No spiders.* | *1 · Dojo Synth* |
| **3–4** | **Main Air Ducts** → **Deep Exhaust Shafts** | Riveted HVAC ductwork with spinning fans (air-filter cabinets, floor fan grates) → hot exhaust shafts (pipe manifolds, telegraphed steam-jet vents). **Level 4 Boss: The Scientist.** | *3 · Secret Lab 5/4* |
| **5–6** | **City Alleys** → **Downtown Night** | Dusk skyline & brick brownstones (trash bin & hydrant, oil flares) → neon night streets (roadwork barriers, steaming manholes). **Pigeons & jumping City Rats** (*no spiders*). **Level 6 Boss: Shady Stray Cat.** | *4 · Shadow Escape* |
| **7–8** | **Sunny Meadow** → **Golden Fields** | Blue sky & rolling hills (hay bales, wildflower boulders, thorny brambles) → golden-hour fields bordering the treeline (farm crates, prickly thistles). | *(Silent for now)* |
| **9–10+** | **Woodland Edge** → **Deep Forest** | Sunlit oak & birch canopy (mossy stumps, poison toadstools) → twilight ancient forest with fireflies (fallen moss logs, glowing spore briars). | *(Silent for now)* |

---

## Enemies & End Bosses

### Regular Enemies
- **Bee** *(Lab, Vents, Meadow, Forest)*: Flies left (with gentle vertical bob from Level 2+). Stomp from above for `+100` pts + bounce; side/bottom contact deals 1 damage.
- **Ant** *(Lab, Vents, Meadow, Forest)*: Walks along the floor. Jump over, burn with Torch (`+50` pts), or stomp from above while **Big Player** is active (`+50` pts).
- **Spider** *(Levels 3–4, 7–10+)*: Hangs on silk threads beneath platforms in a yo-yo drop/climb cycle. Cannot be stomped; Torch kills permanently (`+200` pts).
- **Pigeon** *(City Levels 5–6)*: Larger swooping city pigeon flying up and down. Stomp from above (`+100` pts) or burn with Torch.
- **City Rat** *(City Levels 5–6)*: Dark furry alley rat that runs along the sidewalk and **leaps forward once near the middle of the screen**.

### End Bosses
- **Level 4 — The Scientist's Hand & Glass Jar (`5 HP`)**:
  - Locks the arena before the lab exit. A gloved scientist hand holding an inverted glass beaker patrols overhead and suddenly slams down to trap the mole rat.
  - Getting caught in the glass restarts Level 4.
  - A **Toxic Fume Button** appears randomly on the floor — **jump onto it** to blast toxic fumes at the hand (`-1 HP`), after which the button disappears for **5 seconds** before reappearing elsewhere. Defeating the Scientist (`+1000` pts) unlocks the exit to the City.
- **Level 6 — Shady Stray Cat (`5 Hearts`)**:
  - Twice the size of the mole rat (`100×80 px`), guarding the exit of Downtown Night.
  - Dashes fast across the arena while scratching in front of her, then stops on the opposite side to **wildly scratch all around her for 2–4 seconds** (impossible to jump on during frenzy) before dashing back.
  - **Jump onto her head/back** while she dashes to deal 1 damage — she gets spinning stars around her head, blinks, and is **invincible for 3 seconds**.
  - **Phase 2 (after losing 3 hearts)**: She **jumps and scratches** all the way across the arena. Defeating her (`+1200` pts) unlocks the exit to the Sunny Meadow.

---

## Difficulty Modes

Selectable on the Title Screen (`1` / `2` / `3` or click) and saved to `localStorage`:

| Mode | Base Enemy Speed | Spawn Density | Speed Scaling per Level |
|---|---|---|---|
| **Easy** | `0.72×` | `0.62×` | `+5%` / level |
| **Normal** *(default)* | `1.00×` | `1.00×` | `+6%` / level |
| **Hard** | `1.55×` | `1.25×` | `+7%` / level |

---

## Items & Power-ups

- **Golden Key**: Hidden on a reachable static platform; unlocks the exit door.
- **Torch (Fire Mode — 7 seconds)**: Emits a fire trail, grants invincibility, and burns all regular enemies on contact.
- **Flash (Speed Mode — 12 seconds)**: Boosts running speed to `10 px/frame` with cyan speed-lines.
- **Surprise Box** *(1 per level, no consecutive duplicates)*: Triggers one of 10 random effects — **Mirror Controls**, **Upside Down**, **Extra Heart** (persists across levels, max 6 lives), **2× Score**, **Big Player** (double size + ant/rat stomp), **Super Jump**, **Darkness** (10 s spotlight), **Bee/Pigeon Swarm** (two waves of 6), **Teleport** (warps forward + auto-collects key), or **Baby Mole Rat** (companion that absorbs the next hit).

---

## Architecture

No build tools or bundlers — `index.html` loads p5.js v1.7.0, the curated level pool, and modular scripts in global mode with a **fixed-timestep 60 Hz physics accumulator** and responsive **16:9 (`1066×600`)** canvas scaling:

```
├── index.html               Main game entry point
├── style.css                16:9 responsive scaling & fullscreen button
├── preview_themes.html      Interactive visual preview for Levels 1–10
├── preview_music.html       Interactive Web Audio audition player (15 tracks)
├── js/
│   ├── config.js            Constants, difficulty presets, global state
│   ├── level_gen.js         Seeded procedural generator (V6), ratings, Test Mode
│   ├── art.js               Mole Rat, Bee, Ant, Spider, Pigeon, City Rat, items, door
│   ├── themes.js            Levels 1–4 parallax backgrounds, platforms & obstacles
│   ├── themes_outdoor.js    Levels 5–10+ City, Meadow & Forest themes & obstacles
│   ├── entities.js          Player, enemies, Platform, FloorObstacle, SurpriseBox, Particle
│   ├── boss.js              Level 4 ScientistBoss & Level 6 StrayCatBoss
│   ├── music.js             Web Audio lookahead retro synth engine (tracks 1–5)
│   ├── music_extra.js       Additional 10 tracks (tracks 6–15)
│   ├── ui.js                HUD, Title, Pause, Cheat Mode, Game Over, Level Complete
│   └── main.js              p5.js lifecycle, 60 Hz fixed-timestep loop, input, music routing
├── levels/best_levels.js    Curated levels generated by select_best_levels.py
├── select_best_levels.py    CLI tool: smr_complete.json → levels/best_levels.js
├── smr_handoff.md           Living developer architecture reference
└── smr_dev_notes.md         Original physics & entity reference
```
