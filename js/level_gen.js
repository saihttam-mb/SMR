// Super Mole Rat – Lab Escape
// Procedural Level Generator, Ratings Persistence & Test Mode

// ══════════════════════════════════
//  LEVEL GENERATOR
// ══════════════════════════════════

// ── Deterministic seeded RNG (Mulberry32) ─────────────────────────────────
// Returns a closure that yields floats in [0, 1) deterministically.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function _rr(rng, lo, hi)  { return lo + rng() * (hi - lo); }             // float in [lo,hi)
function _ri(rng, lo, hi)  { return Math.floor(lo + rng() * (hi - lo)); }  // int  in [lo,hi)

// ── Generate a single level (id 0-99) ─────────────────────────────────────
// All randomness comes from `rng` so the 100 layouts are fully reproducible.
function generateLevel(id, rng) {
  const t = id / 99;  // 0 → 1 difficulty gradient

  const levelLength  = Math.floor(6500 + t * 7500);  // 6500 → 14000 px
  const exitDoorX    = levelLength + 1100;
  const numSpiders   = Math.floor(1  + t * 4);       // 1 → 5
  const numMoving    = Math.floor(t  * 4);           // 0 → 4
  const MAX_JUMP     = 225;   // physics max jump height
  const MIN_GAP      = 120;   // minimum horizontal spacing

  const plats = [];
  let prevRightX   = 250;     // right edge of the last placed object
  let prevSurfaceY = FLOOR_Y; // y-surface the player currently stands on
  let nextRest     = _ri(rng, 3, 6);

  // ── Sequential platform placement (loop until level is covered) ────────
  let platCount = 0;
  while (prevRightX < exitDoorX - 600 && platCount < 50) {
    platCount++;

    // ── Ground rest segment (every 3-5 platforms) ──────────────────────────
    if (platCount > 1 && platCount >= nextRest && rng() < 0.5) {
      prevRightX   += _ri(rng, 300, 500);
      prevSurfaceY  = FLOOR_Y;
      nextRest      = platCount + _ri(rng, 3, 6);
      continue;
    }

    let placed = false;

    for (let attempt = 0; attempt < 30; attempt++) {
      // ── Section-based height arc ──────────────────────────────────────────
      const levelProgress = (prevRightX - 250) / levelLength;
      let targetY;
      if (levelProgress < 0.25) {
        targetY = FLOOR_Y - _ri(rng, 100, 150);         // intro: low
      } else if (levelProgress < 0.60) {
        targetY = FLOOR_Y - _ri(rng, 220, 300);         // climb: high
      } else if (levelProgress < 0.85) {
        targetY = FLOOR_Y - _ri(rng, 140, 220);         // descent: mid
      } else {
        targetY = FLOOR_Y - _ri(rng, 100, 160);         // final: moderate
      }

      // Height bias: nudge toward target, clamped to safety bounds
      const distToTarget = prevSurfaceY - targetY; // positive = below target, need to go up
      let heightLo, heightHi;
      if (distToTarget > 30) {
        heightLo = 20;  heightHi = 160;     // well below target → climb
      } else if (distToTarget < -30) {
        heightLo = -160; heightHi = -20;    // well above target → descend
      } else {
        const shift = Math.round(-distToTarget * 0.5);
        heightLo = -100 + shift;
        heightHi = 100 + shift;
      }

      const heightChange = _ri(rng, heightLo, heightHi);
      const newY = prevSurfaceY - heightChange;

      if (newY < 80 || newY > FLOOR_Y - 100) continue; // out of valid band

      // Physics reachability: max horizontal gap for a jump gaining `heightGain` px
      const heightGain = prevSurfaceY - newY;
      const maxGap     = Math.floor(20 * Math.sqrt(Math.max(0, MAX_JUMP - Math.max(0, heightGain))));
      const maxAllowed = Math.min(maxGap - 10, 280);
      if (maxAllowed < MIN_GAP) continue;

      const gapX = _ri(rng, MIN_GAP, maxAllowed);

      // ── Platform width archetype ──────────────────────────────────────────
      const widthRoll = rng();
      let w;
      if (widthRoll < 0.25) {
        w = _ri(rng, 150, 200);  // wide rest
      } else if (widthRoll < 0.55) {
        w = _ri(rng, 100, 140);  // standard
      } else if (widthRoll < 0.80) {
        w = _ri(rng, 80, 100);   // narrow precision
      } else {
        w = _ri(rng, 90, 170);   // mixed
      }

      const x = prevRightX + gapX;

      if (x > exitDoorX - 300) continue; // too close to exit

      plats.push({ worldX: x, y: newY, w, h: 15,
                   moving: false, moveDir: 'vertical',
                   moveRange: 0, moveSpeed: 0, movePhase: 0,
                   hasSpider: false });
      prevRightX   = x + w;
      prevSurfaceY = newY;
      placed = true;
      break;
    }

    if (!placed) {
      // Fallback: a low platform directly reachable from the floor
      const fallY = FLOOR_Y - _ri(rng, 100, 200);
      const fallW = _ri(rng, 100, 150);
      const fallX = prevRightX + 200;
      plats.push({ worldX: fallX, y: fallY, w: fallW, h: 15,
                   moving: false, moveDir: 'vertical',
                   moveRange: 0, moveSpeed: 0, movePhase: 0,
                   hasSpider: false });
      prevRightX   = fallX + fallW;
      prevSurfaceY = FLOOR_Y; // reset — player back on floor for next jump
    }
  }

  // ── Assign moving platforms (at largest gaps, with sweep-overlap clearance) ─
  if (numMoving > 0 && plats.length > numMoving + 1) {
    const gaps = [];
    for (let i = 1; i < plats.length; i++) {
      const gap = plats[i].worldX - (plats[i - 1].worldX + plats[i - 1].w);
      gaps.push({ idx: i, gap });
    }
    gaps.sort((a, b) => b.gap - a.gap);
    let assigned = 0;
    for (let i = 0; i < gaps.length && assigned < numMoving; i++) {
      const p   = plats[gaps[i].idx];
      let dir   = (rng() < 0.5) ? 'vertical' : 'horizontal';
      let range = 0;
      if (dir === 'vertical') {
        const maxR = Math.max(20, Math.min(44, p.y - 88, FLOOR_Y - p.y - p.h - 36));
        range = _ri(rng, 20, maxR + 1);
      } else {
        // Clamp horizontal sweep strictly inside clear space between neighbors
        let leftClear  = (gaps[i].idx > 0) ? (p.worldX - (plats[gaps[i].idx - 1].worldX + plats[gaps[i].idx - 1].w) - 24) : 80;
        let rightClear = (gaps[i].idx < plats.length - 1) ? (plats[gaps[i].idx + 1].worldX - (p.worldX + p.w) - 24) : 80;
        let maxHoriz   = Math.min(75, leftClear, rightClear);
        if (maxHoriz < 32) {
          dir   = 'vertical';
          const maxR = Math.max(20, Math.min(44, p.y - 88, FLOOR_Y - p.y - p.h - 36));
          range = _ri(rng, 20, maxR + 1);
        } else {
          range = _ri(rng, 32, Math.floor(maxHoriz) + 1);
        }
      }
      p.moving    = true;
      p.moveDir   = dir;
      p.moveRange = range;
      p.moveSpeed = _rr(rng, 0.015, 0.032);
      p.movePhase = rng() * Math.PI * 2;
      assigned++;
    }
  }

  // ── Assign spider platforms (from 20% onwards, spaced ≥ 300 px) ──────────
  const spiderCands = plats
    .map((p, i) => i)
    .filter(i => (FLOOR_Y - plats[i].y - plats[i].h) >= 50 &&
                 (plats[i].worldX > levelLength * 0.2));
  for (let i = spiderCands.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [spiderCands[i], spiderCands[j]] = [spiderCands[j], spiderCands[i]];
  }
  let spPlaced = 0;
  const spXs   = [];
  for (let i = 0; i < spiderCands.length && spPlaced < numSpiders; i++) {
    const p = plats[spiderCands[i]];
    if (!spXs.some(sx => Math.abs(sx - p.worldX) < 300)) {
      p.hasSpider = true;
      spXs.push(p.worldX);
      spPlaced++;
    }
  }

  // ── Ensure platforms near the exit door ─────────────────────────────────
  let lastPlatX = plats.length > 0
    ? plats[plats.length - 1].worldX + plats[plats.length - 1].w
    : prevRightX;
  let gapToExit = exitDoorX - lastPlatX;
  if (gapToExit > 600) {
    let stairX = lastPlatX + 180;
    let stairEnd = exitDoorX - 400;
    let stairCount = Math.min(4, Math.floor((stairEnd - stairX) / 280));
    for (let s = 0; s < stairCount; s++) {
      let sx = stairX + s * _ri(rng, 220, 300);
      if (sx > stairEnd) break;
      let sy = FLOOR_Y - _ri(rng, 120, 220);
      plats.push({ worldX: sx, y: sy, w: _ri(rng, 90, 140), h: 15,
                   moving: false, moveDir: 'vertical',
                   moveRange: 0, moveSpeed: 0, movePhase: 0,
                   hasSpider: s === stairCount - 1 });
    }
  }

  return { id, levelLength, exitDoorX, platforms: plats };
}

// ── Produce all 100 level definitions using a fixed seed ──────────────────
function generateAllLevels() {
  const rng    = mulberry32(42); // fixed seed → identical layouts every generation
  const levels = [];
  for (let id = 0; id < 100; id++) levels.push(generateLevel(id, rng));
  return levels;
}

// ── Load from localStorage or generate on first visit ─────────────────────
function initLevels() {
  let stored = localStorage.getItem('smr_generated_levels');
  if (stored) {
    try {
      const data = JSON.parse(stored);
      if (data.version === LEVEL_DATA_VERSION &&
          Array.isArray(data.levels) && data.levels.length === 100) {
        testLevels = data.levels;
        return;
      }
    } catch (e) { /* fall through to regeneration */ }
  }
  testLevels = generateAllLevels();
  localStorage.setItem('smr_generated_levels',
    JSON.stringify({ version: LEVEL_DATA_VERSION, levels: testLevels }));
}

// ── Rating storage helpers ────────────────────────────────────────────────
function loadRatings() {
  try { return JSON.parse(localStorage.getItem('smr_level_ratings') || '{}'); }
  catch (e) { return {}; }
}

// ratingKey: 'good' | 'medium' | 'bad' | 'skipped'
function saveRating(levelId, ratingKey) {
  const ratings = loadRatings();
  if (!ratings[levelId]) ratings[levelId] = { good: 0, medium: 0, bad: 0, skipped: 0 };
  ratings[levelId][ratingKey]++;
  localStorage.setItem('smr_level_ratings', JSON.stringify(ratings));
}

// ── Export all data (levels + ratings) as a downloadable JSON file ────────
function exportCompleteData() {
  const ratings = loadRatings();
  const levels  = (testLevels.length > 0) ? testLevels : generateAllLevels();
  const scores  = {};

  Object.entries(ratings).forEach(([id, r]) => {
    const total = r.good + r.medium + r.bad;
    if (total > 0) {
      scores[id] = +(r.good * 2 + r.medium - r.bad) / total;
      scores[id] = +scores[id].toFixed(4);
    } else {
      scores[id] = 0;
    }
  });

  const payload = {
    exportedAt: new Date().toISOString(),
    version: LEVEL_DATA_VERSION,
    numLevels: levels.length,
    levels: levels,
    ratings: ratings,
    scores: scores
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'smr_complete.json';
  a.click();
  URL.revokeObjectURL(url);
}

// ══════════════════════════════════
//  TEST MODE SESSION FUNCTIONS
// ══════════════════════════════════

function startTestMode() {
  // Build a freshly-shuffled play queue of all 100 levels (p5 random is fine here)
  testQueue = [];
  for (let i = 0; i < 100; i++) testQueue.push(i);
  for (let i = 99; i > 0; i--) {
    const j = floor(random(i + 1));
    [testQueue[i], testQueue[j]] = [testQueue[j], testQueue[i]];
  }
  testQueueIdx = 0;
  testMode     = true;
  _loadNextTestLevel();
}

function _loadNextTestLevel() {
  if (testQueueIdx >= testQueue.length) testQueueIdx = 0; // wrap around
  testLevelId = testQueue[testQueueIdx++];
  resetGame(false, testLevels[testLevelId]);
  startTime = millis(); // accurate countdown start after resetGame overhead
  gameState = 'playing';
}

function rateCurrentLevel(ratingKey) {
  saveRating(testLevelId, ratingKey);
  _loadNextTestLevel();
}

function skipCurrentLevel() {
  saveRating(testLevelId, 'skipped');
  testOutcome = 'skipped';
  gameState   = 'testRating';
}

function restartCurrentLevel() {
  resetGame(false, testLevels[testLevelId]);
  startTime = millis();
  gameState = 'playing';
}

function stopTesting() {
  testMode    = false;
  testLevelId = -1;
  gameState   = 'title';
}
