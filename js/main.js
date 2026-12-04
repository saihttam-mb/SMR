// Super Mole Rat – Lab Escape
// p5.js Lifecycle, Game Loop, Level Setup & Input Handlers

// ──────────────────────────────────
//  Active Theme Helper (Normal mode: Lab 1–2 → Vent 3–4 → City 5–6 → Grass 7–8 → Forest 9–10+)
// ──────────────────────────────────
function getActiveTheme() {
  if (testMode) return null;
  if (typeof getThemeForLevel !== 'function') return null;
  return getThemeForLevel(level);
}

// ──────────────────────────────────
//  Background Music Router (default OFF; M key or Title button toggles)
// ──────────────────────────────────
function getMusicTrackForLevel(lvl) {
  if (testMode) return null;
  if (lvl === 1 || lvl === 2) return 'dojo_sid';
  if (lvl === 3 || lvl === 4) return 'spy_5_4';
  if (lvl === 5 || lvl === 6) return 'shadow_strings';
  if (lvl === 99 || (lvl >= 7 && lvl <= 9)) return 'west_coast_still';
  if (lvl >= 13)              return 'psy_jungle';
  return null;
}

function syncMusic() {
  if (typeof MusicEngine === 'undefined') return;
  if (!musicEnabled || gameState !== 'playing') {
    MusicEngine.stop();
    return;
  }
  let tid = getMusicTrackForLevel(level);
  if (tid) MusicEngine.play(tid);
  else     MusicEngine.stop();
}

function toggleMusic() {
  userToggledMusic = true;
  musicEnabled = !musicEnabled;
  syncMusic();
}

// ──────────────────────────────────
//  Fullscreen Toggle (button + F key)
// ──────────────────────────────────
function isFullscreenActive() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

function updateFullscreenButton() {
  let btn = document.getElementById('fs-btn');
  if (!btn) return;
  btn.innerHTML = isFullscreenActive()
    ? '&#x2715; Exit Fullscreen [F]'
    : '&#x26F6; Fullscreen [F]';
}

function toggleFullscreen() {
  try {
    if (!isFullscreenActive()) {
      let el = document.documentElement;
      let req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        let p = req.call(el);
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } else {
      let exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        let p = exit.call(document);
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    }
  } catch (e) { /* ignore if browser blocks fullscreen */ }
}

function initFullscreenControls() {
  let btn = document.getElementById('fs-btn');
  if (btn && !btn._bound) {
    btn._bound = true;
    btn.addEventListener('mousedown', e => e.stopPropagation());
    btn.addEventListener('click', e => {
      e.stopPropagation();
      btn.blur(); // keep Space/Enter focused on the game canvas
      toggleFullscreen();
    });
    document.addEventListener('fullscreenchange', updateFullscreenButton);
    document.addEventListener('webkitfullscreenchange', updateFullscreenButton);
    updateFullscreenButton();
  }
}

// ──────────────────────────────────
//  Setup
// ──────────────────────────────────
function setup() {
  createCanvas(CANVAS_W, CANVAS_H);
  pixelDensity(1);      // avoids 4x Canvas2D fill cost on HiDPI screens
  initFullscreenControls();
  let savedDiff = localStorage.getItem('smr_difficulty');
  if (savedDiff && DIFFICULTY_CONFIG[savedDiff]) difficulty = savedDiff;
  if (typeof loadShopData === 'function') loadShopData();
  initLevels();         // generate / load the 100 test levels before anything else
  if (typeof BEST_LEVELS !== 'undefined' && BEST_LEVELS.length >= 2) {
    useBestLevels = true;
  }
  resetGame();
  highScore = int(localStorage.getItem('smr_highscore') || '0');
  gameState = 'title';  // show title screen on first launch
}

// ──────────────────────────────────
//  Sector-Spaced, Upper-Floor-Aware Pickup Placement
// ──────────────────────────────────
// Uses BFS reachability (analyzePlatformLayout) so upper floors (y < 300) can
// host high-value items (Surprise Box, Torch, Flash, and Key from Level 3+),
// while spreading all 4 items across distinct horizontal sectors of the level.
function placeLevelPickups(exitDoorX) {
  if (typeof analyzePlatformLayout === 'function') analyzePlatformLayout();

  let pool = platforms.filter(p =>
    !p.moving && p.reachable &&
    p.baseWorldX > 500 && p.baseWorldX < exitDoorX - 500
  );
  if (pool.length < 4) {
    pool = platforms.filter(p => !p.moving && p.baseWorldX > 300 && p.baseWorldX < exitDoorX - 350);
  }

  let used = [];
  function pickPlatform(minFrac, maxFrac, preferHigh, allowHigh) {
    let minX = exitDoorX * minFrac;
    let maxX = exitDoorX * maxFrac;

    function filterCands(cands) {
      let avail = cands.filter(p => used.indexOf(p) === -1);
      if (!allowHigh) {
        let nonHigh = avail.filter(p => p.baseY >= 305);
        if (nonHigh.length > 0) avail = nonHigh;
      }
      if (preferHigh) {
        let highs = avail.filter(p => p.baseY < 305);
        if (highs.length > 0) return highs;
        let mids = avail.filter(p => p.baseY < 375);
        if (mids.length > 0) return mids;
      }
      return avail;
    }

    // Try target horizontal sector first, then expand to full pool
    let inSector = filterCands(pool.filter(p => p.baseWorldX >= minX && p.baseWorldX <= maxX));
    let cands    = (inSector.length > 0) ? inSector : filterCands(pool);
    if (cands.length === 0) cands = platforms;

    let chosen = cands[floor(random(cands.length))];
    used.push(chosen);
    return chosen;
  }

  // Shuffle which horizontal sector holds which pickup (keeping Key never too early)
  let sectors = [
    [0.10, 0.30],
    [0.30, 0.52],
    [0.52, 0.72],
    [0.70, 0.88]
  ];
  for (let i = sectors.length - 1; i > 0; i--) {
    let j = floor(random(i + 1));
    let tmp = sectors[i]; sectors[i] = sectors[j]; sectors[j] = tmp;
  }

  // Key: accessible low/mid on Lv 1-2; climbs to reachable upper/mid floors from Lv 3+!
  let keyHigh = (!testMode && level >= 3);
  let kp = pickPlatform(sectors[0][0], sectors[0][1], keyHigh, keyHigh);
  // Surprise Box & Torch strongly reward taking the upper floors!
  let bp = pickPlatform(sectors[1][0], sectors[1][1], true, true);
  let tp = pickPlatform(sectors[2][0], sectors[2][1], true, true);
  // Flash on mid/high platform in remaining sector
  let fp = pickPlatform(sectors[3][0], sectors[3][1], false, true);

  keyItem     = new KeyItem    (kp.x + kp.w / 2, kp.y - 26);
  torchItem   = new PowerItem  (tp.x + tp.w / 2, tp.y - 26, 'torch');
  flashItem   = new PowerItem  (fp.x + fp.w / 2, fp.y - 26, 'flash');
  surpriseBox = new SurpriseBox(bp.x + bp.w / 2, bp.y - 26);
}

// ──────────────────────────────────
//  Reset / Level Init
// ──────────────────────────────────
function resetGame(keepLevel, levelDef) {
  if (!keepLevel) level = 1;

  // ── Persistent effect resets (full restart only, BEFORE lives computation) ─
  if (!keepLevel) {
    bonusHeartsEarned  = 0;
    babyMoleRat        = 0;
    lastSurpriseEffect = '';
    score              = 0;
    newHighScoreSet    = false;
    coins              = 0;
    speedPillLevel     = 0;
    hasHedgehogSuit    = false;
    hasJetpack         = false;
  }

  player            = new Player();
  bees              = [];
  ants              = [];
  spiders           = [];
  platforms         = [];
  floorObstacles    = [];
  droppings         = [];
  jungleSnakes      = [];
  treeApes          = [];
  coconuts          = [];
  coinItems         = [];
  floatingTexts     = [];
  hitstopFrames     = 0;
  boss              = null;
  bossActive        = false;
  bossDefeated      = false;
  sewerSide         = null;
  sewerTop          = null;
  gameMode          = getLevelMode(level);
  timerActive       = (testMode || (level !== 99 && (level <= 6 || level >= 13)));
  if (!testMode && level >= 13 && level !== 99 && !userToggledMusic) {
    musicEnabled = true; // Auto-play showcase Psychedelic Jungle soundtrack unless muted with [M]
  }
  scrollSpeed       = 0;
  bgOffsetX         = 0;
  worldOffset       = 0;
  lives             = min(3 + bonusHeartsEarned, 7); // bonus hearts carry between levels (max 7)
  beesEaten         = 0;
  startTime         = millis();
  finalTime         = 0;
  hasKey            = false;
  torchItem         = null;
  flashItem         = null;
  surpriseBox       = null;
  doorShakeTimer    = 0;
  gameState         = 'playing';
  particles         = [];
  physicsAccum      = 0;
  timeLeft          = LEVEL_TIME_LIMIT;
  timeBonus         = 0;

  // ── Level-scoped effect resets (always, prevents state leaks across mode jumps) ─
  upsideDown          = false;
  scoreMultiplier     = 1;
  bigPlayerActive     = false;
  superJumpActive     = false;
  darknessActive      = false;
  darknessTimer       = 0;
  beeSwarmWaveTimer   = 0;
  mirrorControls      = false;
  effectAnnounceTimer = 0;
  activeEffect        = '';

  // ── Route to Act 2 (Levels 7–9 Side-View Sewer) or Act 3 (Levels 10–12 Top-Down) ─
  if (!testMode && gameMode === 'SEWER_SIDEVIEW' && typeof SewerSideviewStage === 'function') {
    sewerSide = new SewerSideviewStage(level);
    syncMusic();
    return;
  }
  if (!testMode && gameMode === 'SEWER_TOPDOWN' && typeof SewerTopdownStage === 'function') {
    sewerTop = new SewerTopdownStage(level);
    syncMusic();
    return;
  }

  // ── Normal mode: auto-select levelDef from BEST_LEVELS when available ────
  // Levels 1–10 use deterministic curated layouts (ascending difficulty);
  // Level 11+ selects randomly from the remaining curated pool.
  if (!levelDef && !testMode && useBestLevels) {
    if (level >= 13 && BEST_LEVELS.length >= 7) {
      levelDef = BEST_LEVELS[6]; // Crisp, balanced curated platforming layout for Psychedelic Jungle!
    } else if (level >= 1 && level <= 10 && BEST_LEVELS.length >= level) {
      levelDef = BEST_LEVELS[level - 1];
    } else if (BEST_LEVELS.length >= 11) {
      const candidates = BEST_LEVELS.slice(10);
      levelDef = candidates[floor(random(candidates.length))];
    } else if (BEST_LEVELS.length >= 3) {
      const candidates = BEST_LEVELS.slice(2);
      levelDef = candidates[floor(random(candidates.length))];
    }
  }

  // ── Generated / curated level: build from definition and return early ───
  if (levelDef) {
    currentLevelLength = levelDef.levelLength;
    currentExitDoorX   = levelDef.exitDoorX;

    let spiderPlatforms = [];
    for (let pd of levelDef.platforms) {
      let opts = pd.moving ? {
        moving: true, moveDir: pd.moveDir, moveRange: pd.moveRange,
        moveSpeed: pd.moveSpeed, movePhase: pd.movePhase
      } : undefined;
      let p = new Platform(pd.worldX, pd.y, pd.w, pd.h, opts);
      platforms.push(p);
      if (pd.hasSpider) spiderPlatforms.push(p);
    }

    // Key / torch / flash / surprise box spread across sectors & upper floors
    placeLevelPickups(levelDef.exitDoorX);

    exitDoor = new ExitDoor(levelDef.exitDoorX, FLOOR_Y);

    // Spiders omitted on Levels 1–2 (Lab), Levels 5–6 (City), and Level 13+ (Jungle: Apes & Snakes instead!)
    if (testMode || (level >= 3 && level !== 5 && level !== 6 && level < 13)) {
      let spH2       = 12;
      let initStates = ['pause', 'climbing', 'falling', 'pause', 'falling'];
      for (let i = 0; i < spiderPlatforms.length; i++) {
        let sp        = spiderPlatforms[i];
        let maxThread = max(FLOOR_Y - sp.y - sp.h - spH2, 20);
        let st        = initStates[i % initStates.length];
        let il        = st === 'climbing' ? maxThread :
                        st === 'falling'  ? floor(maxThread * 0.3) : 0;
        spiders.push(new Spider(sp, maxThread, st, il));
      }
    }
    floorObstacles = generateFloorObstacles(getActiveTheme());
    coinItems      = (typeof generateLevelCoins === 'function') ? generateLevelCoins() : [];
    if (!testMode && level >= 13 && typeof TreeApe === 'function') {
      let spdMul = getEnemySpeedMul(5); // fair late-game tempo
      for (let ax = 780; ax < currentExitDoorX - 950; ax += int(random(880, 1180))) {
        treeApes.push(new TreeApe(ax, random(92, 138), spdMul));
      }
    }
    syncMusic();
    return;
  }

  // ── Fallback hardcoded layout (when BEST_LEVELS is unavailable) ─────────
  currentLevelLength = LEVEL_LENGTH;
  currentExitDoorX   = 6600;

  platforms.push(new Platform( 260, FLOOR_Y - 170, 130, 15));
  platforms.push(new Platform( 520, FLOOR_Y - 330, 120, 15));
  platforms.push(new Platform( 950, FLOOR_Y - 220, 140, 15));
  platforms.push(new Platform(1280, FLOOR_Y - 150, 110, 15));
  platforms.push(new Platform(1650, FLOOR_Y - 310, 150, 15));
  platforms.push(new Platform(2050, FLOOR_Y - 190, 120, 15));
  platforms.push(new Platform(2400, FLOOR_Y - 280, 130, 15));
  platforms.push(new Platform(2780, FLOOR_Y - 160, 110, 15));
  platforms.push(new Platform(3120, FLOOR_Y - 330, 140, 15));
  platforms.push(new Platform(3520, FLOOR_Y - 200, 120, 15));
  platforms.push(new Platform(3900, FLOOR_Y - 270, 130, 15));
  platforms.push(new Platform(4350, FLOOR_Y - 160, 150, 15));

  platforms.push(new Platform(2225, FLOOR_Y - 200, 100, 15, { moving: true, moveDir: 'vertical',   moveRange: 45, moveSpeed: 0.022, movePhase: 0.0 }));
  platforms.push(new Platform(2620, FLOOR_Y - 175, 100, 15, { moving: true, moveDir: 'vertical',   moveRange: 50, moveSpeed: 0.028, movePhase: 1.6 }));
  platforms.push(new Platform(3310, FLOOR_Y - 185, 100, 15, { moving: true, moveDir: 'horizontal', moveRange: 65, moveSpeed: 0.018, movePhase: 0.8 }));

  let spPlA = new Platform(4900, FLOOR_Y - 260, 110, 15);
  let spPlB = new Platform(5300, FLOOR_Y - 200, 110, 15);
  let spPlC = new Platform(5800, FLOOR_Y - 280, 110, 15);
  platforms.push(spPlA);
  platforms.push(spPlB);
  platforms.push(spPlC);

  placeLevelPickups(6600);

  exitDoor = new ExitDoor(6600, FLOOR_Y);

  if (testMode || (level >= 3 && level !== 5 && level !== 6)) {
    let spH2  = 12;
    let thrdA = FLOOR_Y - spPlA.y - spPlA.h - spH2;
    let thrdB = FLOOR_Y - spPlB.y - spPlB.h - spH2;
    let thrdC = FLOOR_Y - spPlC.y - spPlC.h - spH2;
    spiders.push(new Spider(spPlA, thrdA, 'pause',    0));
    spiders.push(new Spider(spPlB, thrdB, 'climbing', thrdB));
    spiders.push(new Spider(spPlC, thrdC, 'falling',  80));
  }
  floorObstacles = generateFloorObstacles(getActiveTheme());
  coinItems      = (typeof generateLevelCoins === 'function') ? generateLevelCoins() : [];
  syncMusic();
}

function startBossFight() {
  if (bossActive || bossDefeated) return;
  if (level === 4 && typeof ScientistBoss === 'function') {
    boss = new ScientistBoss();
  } else if (level === 6 && typeof StrayCatBoss === 'function') {
    boss = new StrayCatBoss();
  } else if (level >= 13 && typeof GiantSnakeBoss === 'function') {
    boss = new GiantSnakeBoss();
  } else {
    return;
  }
  bossActive   = true;
  bees         = [];
  ants         = [];
  droppings    = [];
  jungleSnakes = [];
  treeApes     = [];
  coconuts     = [];
  scrollSpeed  = 0;
  // Clear any floor obstacles inside the visible boss arena so the duel is fair
  floorObstacles = floorObstacles.filter(ob => ob.x < -80 || ob.x > width + 80);
  // Guarantee generous clock time for the boss encounter
  let minClock = (level >= 13) ? 85 : 75;
  if (timeLeft < minClock) {
    startTime = millis() - (LEVEL_TIME_LIMIT - minClock) * 1000;
    timeLeft  = minClock;
  }
}

function cheatStartLevel(targetLevel, jumpToBoss) {
  cheatMenuOpen = false;
  testMode      = false;
  testLevelId   = -1;
  level         = targetLevel;
  resetGame(true);
  startTime     = millis();
  gameState     = 'playing';

  if (jumpToBoss && (targetLevel === 4 || targetLevel === 6 || targetLevel >= 13)) {
    // Warp directly to the Level 4, Level 6, or Level 13 Boss Arena with exit door on the right
    let targetDoorX = width - 95;
    let shift = exitDoor.x - targetDoorX;
    worldOffset += shift;
    bgOffsetX   -= shift;
    for (let p of platforms) {
      if (p.moving && p.moveDir === 'horizontal') {
        p.x = (p.baseWorldX - worldOffset) + p.prevOscX;
      } else {
        p.x -= shift;
      }
    }
    for (let ob of floorObstacles) ob.x -= shift;
    for (let c  of coinItems)      c.x  -= shift;
    for (let ap of treeApes)       ap.x -= shift;
    torchItem.x -= shift;
    flashItem.x -= shift;
    keyItem.x   -= shift;
    if (surpriseBox) surpriseBox.x -= shift;
    exitDoor.x   = targetDoorX;
    player.x     = 160;
    player.y     = FLOOR_Y - player.h / 2;
    startBossFight();
  }
  syncMusic();
}

// ──────────────────────────────────
//  Main Loop
// ──────────────────────────────────
function draw() {
  if (gameState === 'title') {
    physicsAccum = 0;
    if (typeof MusicEngine !== 'undefined' && MusicEngine.getState().isPlaying) MusicEngine.stop();
    drawTitleScreen();
    if (cheatMenuOpen) drawCheatMenu();
    return;
  }

  if (gameState === 'shop') {
    physicsAccum = 0;
    if (typeof MusicEngine !== 'undefined' && MusicEngine.getState().isPlaying) MusicEngine.stop();
    if (typeof drawShopScreen === 'function') drawShopScreen();
    if (cheatMenuOpen) drawCheatMenu();
    return;
  }

  // ── Fixed-timestep 60 Hz physics loop ────────────────────────────────────
  // Prevents p5.js frameRate(60) vsync-skipping drops to 30 fps AND keeps
  // mole rat speed constant across 60/120/144 Hz displays and brief FPS dips.
  if (gameState === 'playing' && !cheatMenuOpen) {
    let dt = (typeof deltaTime === 'number' && deltaTime > 0) ? min(deltaTime, 50) : FIXED_STEP_MS;
    physicsAccum += dt;
    let steps = 0;
    while (physicsAccum >= FIXED_STEP_MS && steps < 3) {
      if (hitstopFrames > 0) {
        hitstopFrames--;
      } else {
        simFrame++;
        if (gameMode === 'SEWER_SIDEVIEW' && sewerSide) {
          sewerSide.update();
        } else if (gameMode === 'SEWER_TOPDOWN' && sewerTop) {
          sewerTop.update();
        } else {
          updateGame();
        }
      }
      physicsAccum -= FIXED_STEP_MS;
      steps++;
      if (gameState !== 'playing') { physicsAccum = 0; syncMusic(); break; }
    }
  } else {
    physicsAccum = 0;
  }

  // ── Render active mode (Act 1 LAB | Act 2 SEWER_SIDEVIEW | Act 3 SEWER_TOPDOWN) ─
  if (gameMode === 'SEWER_SIDEVIEW' && sewerSide) {
    sewerSide.show();
  } else if (gameMode === 'SEWER_TOPDOWN' && sewerTop) {
    sewerTop.show();
  } else {
    // Upside-down transform wraps background + game world only
    if (upsideDown) { push(); translate(0, height); scale(1, -1); }
    let activeTheme = getActiveTheme();
    if (activeTheme && typeof drawThemedBackground === 'function') {
      drawThemedBackground(activeTheme.id, bgOffsetX, FLOOR_Y);
    } else {
      drawBackground();
    }
    renderGame();
    if (upsideDown) pop();

    // Darkness overlay (after game, before HUD so HUD remains readable)
    if (darknessActive && gameState === 'playing') {
      drawDarknessOverlay();
      if (equippedSkin === 'cyber' && typeof drawCyberDarknessGlow === 'function') {
        drawCyberDarknessGlow();
      }
    }
  }

  drawUI();
  if (gameMode === 'LAB' && bossActive && boss) boss._drawBossHUD();

  // ── Effect announcement banner ────────────────────────────────────────────
  if (effectAnnounceTimer > 0 && gameState === 'playing' && !cheatMenuOpen) {
    drawEffectAnnouncement();
    effectAnnounceTimer--;
  }

  if (gameState === 'paused')        drawPauseScreen();
  if (gameState === 'gameOver')      drawGameOverScreen();
  if (gameState === 'levelComplete') drawLevelCompleteScreen();
  if (gameState === 'victory')       drawVictoryScreen();
  if (gameState === 'testRating')    drawTestRatingScreen();
  if (cheatMenuOpen)                 drawCheatMenu();
}

// ──────────────────────────────────
//  Stomp Chain & Air Combo Scorer
// ──────────────────────────────────
function awardStompCombo(ex, ey, basePoints) {
  player.stompCombo++;
  let c   = player.stompCombo;
  let mul = (c === 1) ? 1.0 : (c === 2) ? 1.5 : (c === 3) ? 2.0 : (c === 4) ? 2.5 : 3.0;
  let pts = Math.round(basePoints * mul) * scoreMultiplier;
  score  += pts;
  hitstopFrames = 2;

  if (c >= 2) {
    let cols = [
      [255, 225, 70],
      [255, 175, 45],
      [255, 115, 45],
      [255, 70, 145]
    ];
    let col = cols[min(c - 2, cols.length - 1)];
    let sz  = 16 + min(c, 5) * 3;
    spawnFloatingText(ex, ey - 18, c + 'x COMBO! +' + pts, col, sz);
  } else {
    spawnFloatingText(ex, ey - 14, '+' + pts, [255, 232, 95], 14);
  }
}

// ──────────────────────────────────
//  Game Logic
// ──────────────────────────────────
function updateGame() {
  // 1. Advance moving platform oscillations first so player carries cleanly
  for (let p of platforms) p.updateOscillation();

  // 2. Update player physics & compute desired scrollSpeed
  player.update();

  // 3. Clamp scrollSpeed against solid floor hurdles & Exit Door BEFORE scrolling
  if (scrollSpeed > 0) {
    let pBot = player.y + player.h / 2;

    // Solid floor hurdles: stop world scroll if player walks into their left side
    for (let ob of floorObstacles) {
      if (ob.kind !== 'hurdle') continue;
      let obTop = FLOOR_Y - ob.h;
      if (pBot > obTop + 10 && player.x < ob.x) {
        let nextObLeft = (ob.x - scrollSpeed) - ob.w / 2;
        if (player.x + player.w / 2 > nextObLeft) {
          let allowed = (ob.x - ob.w / 2) - (player.x + player.w / 2);
          if (allowed < 0) player.x = (ob.x - ob.w / 2) - player.w / 2;
          scrollSpeed = max(0, min(scrollSpeed, allowed));
        }
      }
    }

    let pTop      = player.y - player.h / 2;
    let doorTop   = exitDoor.y - exitDoor.h;
    let vertMatch = pBot > doorTop && pTop < exitDoor.y;

    if (!hasKey && vertMatch) {
      let nextDoorLeft = (exitDoor.x - scrollSpeed) - exitDoor.w / 2;
      if (player.x + player.w / 2 > nextDoorLeft) {
        let allowed = (exitDoor.x - exitDoor.w / 2) - (player.x + player.w / 2);
        scrollSpeed    = max(0, min(scrollSpeed, allowed));
        doorShakeTimer = 40;
      }
    }

    // Hard boundary: never scroll past the right edge of the exit door
    let nextDoorRight = (exitDoor.x - scrollSpeed) + exitDoor.w / 2;
    if (player.x > nextDoorRight) {
      scrollSpeed = max(0, min(scrollSpeed, (exitDoor.x + exitDoor.w / 2) - player.x));
    }
  }

  // 4. Accumulate world travel distance (rightward only)
  if (scrollSpeed > 0) worldOffset += scrollSpeed;
  bgOffsetX -= scrollSpeed;

  // 5. Scroll platforms & floor obstacles into this frame's screen-space x
  for (let p of platforms) p.applyScroll();
  for (let ob of floorObstacles) {
    ob.update();
    if (ob.checkHazardCollision(player)) {
      player.takeDamage();
    }
  }

  // ── Bees ────────────────────────────────────────────────────────────────
  for (let i = bees.length - 1; i >= 0; i--) {
    bees[i].update();

    let hit = player.checkBeeCollision(bees[i]);
    if (hit !== null) {
      if (hit === 'torch') {
        spawnParticles(bees[i].x, bees[i].y, 'torch', 12);
        bees.splice(i, 1);
        beesEaten++;
        score += 100 * scoreMultiplier;
        continue;
      }
      if (hit === 'eat') {
        let bx = bees[i].x, by = bees[i].y;
        spawnParticles(bx, by, 'bee', 10);
        bees.splice(i, 1);
        beesEaten++;
        awardStompCombo(bx, by, 100);
        player.bounce();
        continue;
      }
      if (hit === 'hedgehog') {
        let bx = bees[i].x, by = bees[i].y;
        spawnParticles(bx, by, 'hedgehog', 12);
        bees.splice(i, 1);
        beesEaten++;
        awardStompCombo(bx, by, 100);
        player.velY = 2;
        continue;
      }
      // hit === 'damage'
      bees.splice(i, 1);
      player.takeDamage();
      continue;
    }

    if (bees[i].x < -60) bees.splice(i, 1);
  }

  // ── Ants ─────────────────────────────────────────────────────────────────
  for (let i = ants.length - 1; i >= 0; i--) {
    ants[i].update();

    let ax1 = ants[i].x - ants[i].w / 2, ax2 = ants[i].x + ants[i].w / 2;
    let ay1 = ants[i].y - ants[i].h / 2, ay2 = ants[i].y + ants[i].h / 2;
    let antContact = player.x + player.w / 2 > ax1 && player.x - player.w / 2 < ax2 &&
                     player.y + player.h / 2 > ay1 && player.y - player.h / 2 < ay2;

    if (antContact && player.torchTimer > 0) {
      spawnParticles(ants[i].x, ants[i].y, 'torch', 12);
      ants.splice(i, 1);
      score += 50 * scoreMultiplier;
      continue;
    }

    let antHit = player.checkAntCollision(ants[i]);
    if (antHit === 'stomp') {
      let ax = ants[i].x, ay = ants[i].y;
      spawnParticles(ax, ay, 'bee', 8);
      ants.splice(i, 1);
      awardStompCombo(ax, ay, 50);
      player.bounce();
      continue;
    }
    if (antHit === 'hedgehog') {
      let ax = ants[i].x, ay = ants[i].y;
      spawnParticles(ax, ay, 'hedgehog', 10);
      ants.splice(i, 1);
      awardStompCombo(ax, ay, 50);
      player.velY = 2;
      continue;
    }

    if (antHit === 'damage') {
      player.takeDamage();
      ants.splice(i, 1);
      continue;
    }

    if (ants[i].x < -60) ants.splice(i, 1);
  }

  // ── Bird Droppings (dropped by hovering City Pigeons) ────────────────────
  for (let i = droppings.length - 1; i >= 0; i--) {
    droppings[i].update();
    if (droppings[i].checkPlayerCollision(player)) {
      player.takeDamage();
      droppings.splice(i, 1);
      continue;
    }
    if (droppings[i].dead || droppings[i].x < -40) droppings.splice(i, 1);
  }

  // ── Psychedelic Jungle Enemies (Level 13+: Crawling/Biting Snakes, Canopy Apes & Coconuts) ─
  for (let i = jungleSnakes.length - 1; i >= 0; i--) {
    let sn = jungleSnakes[i];
    sn.update();
    let sHit = sn.checkPlayerCollision(player);
    if (sHit === 'torch') {
      spawnParticles(sn.x, sn.y, 'torch', 12);
      jungleSnakes.splice(i, 1);
      beesEaten++;
      score += 75 * scoreMultiplier;
      continue;
    }
    if (sHit === 'stomp') {
      spawnParticles(sn.x, sn.y, 'surprise', 10);
      jungleSnakes.splice(i, 1);
      beesEaten++;
      awardStompCombo(sn.x, sn.y, 75);
      player.bounce();
      continue;
    }
    if (sHit === 'hedgehog') {
      spawnParticles(sn.x, sn.y, 'hedgehog', 12);
      jungleSnakes.splice(i, 1);
      beesEaten++;
      awardStompCombo(sn.x, sn.y, 75);
      player.velY = 2;
      continue;
    }
    if (sHit === 'damage') {
      player.takeDamage();
      jungleSnakes.splice(i, 1);
      continue;
    }
    if (sn.x < -80) jungleSnakes.splice(i, 1);
  }

  for (let i = treeApes.length - 1; i >= 0; i--) {
    let ap = treeApes[i];
    ap.update();
    if (!ap.dead && dist(player.x, player.y, ap.x, ap.y) < (player.w * 0.45 + ap.w * 0.42)) {
      if (player.torchTimer > 0) {
        ap.dead = true;
        spawnParticles(ap.x, ap.y, 'torch', 14);
        score += 150 * scoreMultiplier;
      } else if (player.velY > 0 && player.y < ap.y) {
        ap.dead = true;
        spawnParticles(ap.x, ap.y, 'surprise', 14);
        awardStompCombo(ap.x, ap.y, 150);
        player.bounce();
      } else {
        player.takeDamage();
      }
    }
    if (ap.dead || ap.x < -120) treeApes.splice(i, 1);
  }

  for (let i = coconuts.length - 1; i >= 0; i--) {
    let co = coconuts[i];
    co.update();
    let cHit = co.checkPlayerCollision(player);
    if (cHit === 'torch') {
      spawnParticles(co.x, co.y, 'torch', 8);
      coconuts.splice(i, 1);
      continue;
    }
    if (cHit === 'damage') {
      player.takeDamage();
      coconuts.splice(i, 1);
      continue;
    }
    if (co.dead || co.x < -50 || co.x > width + 80) coconuts.splice(i, 1);
  }

  // ── Spawning (only while inside the level; disabled during Boss Fight) ───
  let spawnZone = !bossActive && !bossDefeated && (worldOffset < currentExitDoorX - width);
  let speedMul  = getEnemySpeedMul(min(level, 7));
  let spawnMul  = testMode ? 1.0 : getDifficultyCfg().spawnMul;
  let isCity    = !testMode && (level === 5 || level === 6);
  let isJungle  = !testMode && (level >= 13);

  if (spawnZone) {
    if (isJungle) {
      // Psychedelic Jungle: crawling & lunging floor snakes (tree apes are perched in canopy!)
      if (typeof JungleSnake === 'function' && random() < 0.0044 * spawnMul) {
        jungleSnakes.push(new JungleSnake(speedMul));
      }
    } else if (isCity) {
      // City levels (5–6): swooping Pigeons & more frequent early-jumping Rats
      if (random() < 0.0050 * spawnMul) bees.push(new Bee(speedMul, 'pigeon'));
      if (random() < 0.0038 * spawnMul) ants.push(new Ant(speedMul, 'rat'));
    } else {
      let beeRate = 0.0092;
      let antRate = 0.0046;
      if (!testMode) {
        if      (level === 1) { beeRate = 0.0038; antRate = 0.0017; }
        else if (level === 2) { beeRate = 0.0056; antRate = 0.0026; }
        else if (level === 3) { beeRate = 0.0074; antRate = 0.0035; }
      }
      if (random() < beeRate * spawnMul) bees.push(new Bee(speedMul, 'bee'));
      if (random() < antRate * spawnMul) ants.push(new Ant(speedMul, 'ant'));
    }
  }

  // ── Spiders ───────────────────────────────────────────────────────────────
  for (let s of spiders) {
    s.update();
    if (s.dead) continue;

    let spiderDist     = dist(player.x, player.y, s.x, s.y);
    let spiderTouching = spiderDist < player.w / 2 + s.w / 2;

    if (spiderTouching && player.torchTimer > 0) {
      s.dead = true;
      spawnParticles(s.x, s.y, 'torch', 15);
      score += 200 * scoreMultiplier;
    } else if (spiderTouching && hasHedgehogSuit && player.velY < 0 && player.y > s.y) {
      s.dead = true;
      spawnParticles(s.x, s.y, 'hedgehog', 15);
      awardStompCombo(s.x, s.y, 200);
      player.velY = 2;
    } else if (player.checkSpiderCollision(s)) {
      player.takeDamage();
    }
  }

  // ── Collectible Coins ─────────────────────────────────────────────────────
  for (let i = 0; i < coinItems.length; i++) {
    let c = coinItems[i];
    c.update();
    if (!c.collected) {
      let cd = dist(player.x, player.y, c.x, c.y);
      if (cd < player.w / 2 + 16) {
        c.collected = true;
        coins += 1;
        score += 25 * scoreMultiplier;
        if (typeof JungleSFX !== 'undefined') JungleSFX.coinPickup();
        spawnParticles(c.x, c.y, 'coin', 8);
        spawnFloatingText(c.x, c.y - 12, '+1', [255, 225, 65], 15);
      }
    }
  }

  // ── Key ─────────────────────────────────────────────────────────────────
  keyItem.update();
  if (!keyItem.collected) {
    let kd = dist(player.x, player.y, keyItem.x, keyItem.y);
    if (kd < player.w / 2 + 16) {
      keyItem.collected = true;
      hasKey = true;
      spawnParticles(keyItem.x, keyItem.y, 'key', 18);
    }
  }

  // ── Power items ───────────────────────────────────────────────────────────
  torchItem.update();
  if (!torchItem.collected) {
    let td = dist(player.x, player.y, torchItem.x, torchItem.y);
    if (td < player.w / 2 + 16) {
      torchItem.collected    = true;
      player.torchTimer      = TORCH_DURATION; // 7 s at 60 fps
      player.invincibleTimer = max(player.invincibleTimer, player.torchTimer);
      spawnParticles(torchItem.x, torchItem.y, 'torch', 22);
    }
  }

  flashItem.update();
  if (!flashItem.collected) {
    let fd = dist(player.x, player.y, flashItem.x, flashItem.y);
    if (fd < player.w / 2 + 16) {
      flashItem.collected = true;
      player.flashTimer   = FLASH_DURATION; // 12 s at 60 fps
      spawnParticles(flashItem.x, flashItem.y, 'flash', 22);
    }
  }

  // ── Torch fire trail (continuous particles while active) ──────────────────
  if (player.torchTimer > 0 && frameCount % 3 === 0) {
    spawnParticles(player.x + random(-14, 14), player.y + random(-18, 8), 'torch', 1);
  }

  // ── Surprise Box ──────────────────────────────────────────────────────────
  if (surpriseBox) {
    surpriseBox.update();
    if (!surpriseBox.collected) {
      let sd = dist(player.x, player.y, surpriseBox.x, surpriseBox.y);
      if (sd < player.w / 2 + 18) {
        surpriseBox.collected = true;
        triggerSurpriseEffect();
      }
    }
  }

  // ── Darkness countdown ────────────────────────────────────────────────────
  if (darknessActive && darknessTimer > 0) {
    darknessTimer--;
    if (darknessTimer <= 0) {
      darknessActive = false;
    }
  }

  // ── Bee swarm wave 2 countdown ────────────────────────────────────────────
  if (beeSwarmWaveTimer > 0) {
    beeSwarmWaveTimer--;
    if (beeSwarmWaveTimer <= 0) {
      let swarmMul = getEnemySpeedMul(min(level, 7));
      if (!testMode && level >= 13 && typeof JungleSnake === 'function') {
        for (let i = 0; i < 4; i++) jungleSnakes.push(new JungleSnake(swarmMul));
      } else {
        let flierType = (!testMode && (level === 5 || level === 6)) ? 'pigeon' : 'bee';
        for (let i = 0; i < 6; i++) bees.push(new Bee(swarmMul, flierType));
      }
    }
  }

  // ── Exit Door ────────────────────────────────────────────────────────────
  exitDoor.update();

  // Trigger Level 4 (Scientist), Level 6 (Stray Cat), or Level 13 (Giant Snake) End Boss
  if (!testMode && (level === 4 || level === 6 || level >= 13) && !bossActive && !bossDefeated && exitDoor.x <= width - 95) {
    exitDoor.x = width - 95;
    startBossFight();
  }
  if (bossActive && boss) {
    boss.update();
  }
  let doorLeft  = exitDoor.x - exitDoor.w / 2;
  let doorRight = exitDoor.x + exitDoor.w / 2;
  let doorTop   = exitDoor.y - exitDoor.h;
  let pLeft     = player.x - player.w / 2;
  let pRight    = player.x + player.w / 2;
  let pTop      = player.y - player.h / 2;
  let pBot      = player.y + player.h / 2;
  let touchDoor = pRight > doorLeft && pLeft < doorRight &&
                  pBot   > doorTop  && pTop  < exitDoor.y;

  if (touchDoor) {
    if (hasKey) {
      finalTime = int((millis() - startTime) / 1000);
      timeBonus = max(0, int(timeLeft * 10 * scoreMultiplier));
      score    += timeBonus;
      if (testMode) {
        testOutcome = 'complete';
        gameState   = 'testRating';
      } else if (level >= 13) {
        if (score > highScore) {
          highScore = score;
          localStorage.setItem('smr_highscore', str(highScore));
          newHighScoreSet = true;
        }
        gameState = 'victory';
      } else {
        gameState = 'levelComplete';
      }
    } else {
      doorShakeTimer = 40;
      player.x = doorLeft - player.w / 2 - 2; // push player back cleanly
    }
  }

  if (doorShakeTimer > 0) doorShakeTimer--;

  // ── Hard boundary: player cannot run past the exit door ───────────────────
  let doorRightEdge = exitDoor.x + exitDoor.w / 2;
  if (player.x > doorRightEdge) {
    player.x    = doorRightEdge;
    scrollSpeed = 0;
  }

  // ── Particles & Floating Text Popups ─────────────────────────────────────
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    if (particles[i].isDead()) particles.splice(i, 1);
  }
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    floatingTexts[i].update();
    if (floatingTexts[i].isDead()) floatingTexts.splice(i, 1);
  }

  // ── Countdown timer ───────────────────────────────────────────────────────
  timeLeft = max(0, LEVEL_TIME_LIMIT - (millis() - startTime) / 1000);
  if (timeLeft <= 0 && gameState === 'playing') {
    finalTime = LEVEL_TIME_LIMIT;
    if (testMode) {
      testOutcome = 'gameover';
      gameState   = 'testRating';
    } else {
      gameState = 'gameOver';
      if (score > highScore) {
        highScore = score;
        localStorage.setItem('smr_highscore', str(highScore));
        newHighScoreSet = true;
      }
    }
  }

  // ── Game over (lives) ─────────────────────────────────────────────────────
  if (lives <= 0) {
    lives     = 0;
    finalTime = int((millis() - startTime) / 1000);
    if (testMode) {
      testOutcome = 'gameover';
      gameState   = 'testRating';
    } else {
      gameState = 'gameOver';
      if (score > highScore) {
        highScore = score;
        localStorage.setItem('smr_highscore', str(highScore));
        newHighScoreSet = true;
      }
    }
  }
}

// ──────────────────────────────────
//  Render
// ──────────────────────────────────
function renderGame() {
  for (let p of platforms) p.show();
  for (let ob of floorObstacles) ob.show();
  for (let c of coinItems) c.show();
  keyItem.show();
  torchItem.show();
  flashItem.show();
  if (surpriseBox) surpriseBox.show();
  exitDoor.show(hasKey, doorShakeTimer);
  for (let ap of treeApes) ap.show();
  for (let a of ants) a.show();
  for (let sn of jungleSnakes) sn.show();
  for (let s of spiders) s.show();
  for (let b of bees) b.show();
  for (let d of droppings) d.show();
  for (let co of coconuts) co.show();
  player.show();

  // Baby mole rat companion(s) (trailing behind the player)
  let babyCount = (babyMoleRat === true) ? 1 : (babyMoleRat || 0);
  for (let b = 0; b < babyCount; b++) {
    push();
    let babyOffX = player.facingRight ? (-50 - b * 32) : (50 + b * 32);
    let babyAnim = sin(frameCount * 0.28 + b * 0.9) * 0.6;
    translate(player.x + babyOffX, player.y + 6);
    if (!player.facingRight) scale(-1, 1);
    scale(0.5, 0.5);
    drawMoleRat(babyAnim);
    pop();
  }

  // Level 4 End Boss (drawn after player so the glass jar visually traps the mole rat!)
  if (bossActive && boss) boss.show();

  for (let p of particles) p.show();
  for (let ft of floatingTexts) ft.show();
}

// ──────────────────────────────────
//  Input
// ──────────────────────────────────
function keyPressed() {
  if (typeof JungleSFX !== 'undefined') JungleSFX.unlock();

  // Fullscreen toggle works on any screen
  if (key === 'f' || key === 'F') {
    toggleFullscreen();
    return;
  }

  // Music toggle (M key) works on any screen except Test Rating (where M rates Medium)
  if ((key === 'm' || key === 'M') && gameState !== 'testRating') {
    toggleMusic();
    return;
  }

  // Dev Cheat Mode: Level selector toggle (C key; ESC also closes)
  if (key === 'c' || key === 'C') {
    if (!cheatMenuOpen && gameState === 'playing') pauseStartTime = millis();
    if (cheatMenuOpen && gameState === 'playing') startTime += millis() - pauseStartTime;
    cheatMenuOpen = !cheatMenuOpen;
    return;
  }
  if (cheatMenuOpen) {
    if (keyCode === ESCAPE) {
      if (gameState === 'playing') startTime += millis() - pauseStartTime;
      cheatMenuOpen = false;
      return;
    }
    if (key >= '1' && key <= '9') { cheatStartLevel(int(key), false); return; }
    if (key === 'v' || key === 'V') { cheatStartLevel(99, false); return; }
    if (key === '0')              { cheatStartLevel(10, false); return; }
    if (key === '-')              { cheatStartLevel(11, false); return; }
    if (key === '=')              { cheatStartLevel(12, false); return; }
    if (key === ']')              { cheatStartLevel(13, false); return; }
    if (key === 'b' || key === 'B') { cheatStartLevel(4, true);  return; }
    if (key === 'k' || key === 'K') { cheatStartLevel(6, true);  return; }
    if (key === 'j' || key === 'J') { cheatStartLevel(13, true); return; }
    if (key === 's' || key === 'S') {
      cheatMenuOpen = false;
      coins += 50;
      if (typeof openShopScreen === 'function') openShopScreen();
      return;
    }
    return;
  }

  // Prevent browser page scroll on game navigation keys
  let blockDefault = (key === ' ' || keyCode === UP_ARROW || keyCode === DOWN_ARROW ||
                      keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW);

  // ── Retro Gadget & Skin Shop ─────────────────────────────────────────────
  if (gameState === 'shop' && typeof handleShopKey === 'function') {
    handleShopKey(key, keyCode);
    return blockDefault ? false : undefined;
  }

  // ── Title screen: difficulty, skin cycle, start game, or enter test mode ─
  if (gameState === 'title') {
    if (key === '1') { setDifficulty('easy');   return; }
    if (key === '2') { setDifficulty('normal'); return; }
    if (key === '3') { setDifficulty('hard');   return; }
    if ((key === 's' || key === 'S') && typeof cycleUnlockedSkin === 'function') {
      cycleUnlockedSkin();
      return;
    }
    if (keyCode === ENTER || key === ' ') {
      startTime = millis();
      gameState = 'playing';
      syncMusic();
    }
    if (key === 't' || key === 'T') startTestMode();
    return blockDefault ? false : undefined;
  }

  // ── Test rating screen ─────────────────────────────────────────────────
  if (gameState === 'testRating') {
    if (key === '1' || key === 'g' || key === 'G') rateCurrentLevel('good');
    if (key === '2' || key === 'm' || key === 'M') rateCurrentLevel('medium');
    if (key === '3' || key === 'b' || key === 'B') rateCurrentLevel('bad');
    if (key === 'r' || key === 'R') restartCurrentLevel();
    if (key === 's' || key === 'S') stopTesting();
    if (key === 'e' || key === 'E') exportCompleteData();
    return blockDefault ? false : undefined;
  }

  // ── Game Over & Victory ──────────────────────────────────────────────────
  if (gameState === 'gameOver' || gameState === 'victory') {
    if (keyCode === ENTER || key === 'r' || key === 'R') {
      if (gameState === 'gameOver') {
        // Reset skin to default after dying and starting over (unlocked skins stay saved)
        equippedSkin = 'default';
        if (typeof saveShopData === 'function') saveShopData();
      }
      resetGame(false);
    }
    return blockDefault ? false : undefined;
  }

  // ── Level Complete ────────────────────────────────────────────────────────
  if (gameState === 'levelComplete') {
    if (keyCode === ENTER || key === 'r' || key === 'R') {
      if (!testMode && (level === 99 || (level % 3 === 0 && level <= 12)) && typeof openShopScreen === 'function') {
        openShopScreen();
      } else {
        if (level === 99) level = 10;
        else level++;
        resetGame(true);
      }
    }
    return blockDefault ? false : undefined;
  }

  // ── Pause toggle (playing ↔ paused) ───────────────────────────────────────
  if (key === 'p' || key === 'P') {
    if (gameState === 'playing') {
      pauseStartTime = millis();
      gameState = 'paused';
      syncMusic();
    } else if (gameState === 'paused') {
      startTime += millis() - pauseStartTime; // shift base so timer is continuous
      gameState = 'playing';
      syncMusic();
    }
    return;
  }

  // ── In-game controls ──────────────────────────────────────────────────────
  if (gameState !== 'playing') return blockDefault ? false : undefined;

  // Skip current test level with Q
  if (testMode && (key === 'q' || key === 'Q')) { skipCurrentLevel(); return; }

  // Route controls by active gameMode
  if (gameMode === 'SEWER_SIDEVIEW' && sewerSide) {
    if (key === ' ' || keyCode === UP_ARROW || key === 'w' || key === 'W') {
      sewerSide.handleJumpPress();
    } else if (key === 'e' || key === 'E' || keyCode === SHIFT) {
      sewerSide.performBurrowDig(false);
    }
  } else if (gameMode === 'SEWER_TOPDOWN' && sewerTop) {
    if (key === ' ') {
      sewerTop.fireSpark();
    } else if (key === 'e' || key === 'E') {
      sewerTop.triggerNearbyValve();
    } else if (keyCode === SHIFT) {
      sewerTop.triggerHoverDash();
    }
  } else {
    // Horizontal movement is polled continuously via keyIsDown() in Player.update()
    if (key === ' ' || keyCode === UP_ARROW || key === 'w' || key === 'W') player.jump();
  }

  return blockDefault ? false : undefined;
}

function mousePressed() {
  if (typeof JungleSFX !== 'undefined') JungleSFX.unlock();

  // ── Dev Cheat Mode level selector clicks (Levels 1–13 + 99 + Bosses + Shop) ──
  if (cheatMenuOpen && typeof getCheatMenuLayout === 'function') {
    const L = getCheatMenuLayout();
    const cheatLevels = [1, 2, 3, 4, 5, 6, 7, 8, 9, 99, 10, 11, 12, 13];
    for (let i = 0; i < cheatLevels.length; i++) {
      let r = Math.floor(i / L.cols);
      let c = i % L.cols;
      let bx = L.px + L.padX + c * (L.btnW + L.gap);
      let by = L.gridY + r * (L.btnH + L.gap);
      if (mouseX > bx && mouseX < bx + L.btnW && mouseY > by && mouseY < by + L.btnH) {
        cheatStartLevel(cheatLevels[i], false);
        return;
      }
    }
    let bb = L.bossBtn;
    if (mouseX > bb.x && mouseX < bb.x + bb.w && mouseY > bb.y && mouseY < bb.y + bb.h) {
      cheatStartLevel(4, true);
      return;
    }
    let cb = L.catBossBtn;
    if (cb && mouseX > cb.x && mouseX < cb.x + cb.w && mouseY > cb.y && mouseY < cb.y + cb.h) {
      cheatStartLevel(6, true);
      return;
    }
    let jb = L.snakeBossBtn;
    if (jb && mouseX > jb.x && mouseX < jb.x + jb.w && mouseY > jb.y && mouseY < jb.y + jb.h) {
      cheatStartLevel(13, true);
      return;
    }
    let sb = L.shopBtn;
    if (sb && mouseX > sb.x && mouseX < sb.x + sb.w && mouseY > sb.y && mouseY < sb.y + sb.h) {
      cheatMenuOpen = false;
      coins += 50;
      if (typeof openShopScreen === 'function') openShopScreen();
      return;
    }
    // Clicking outside the panel closes cheat menu
    if (mouseX < L.px || mouseX > L.px + L.pw || mouseY < L.py || mouseY > L.py + L.ph) {
      if (gameState === 'playing') startTime += millis() - pauseStartTime;
      cheatMenuOpen = false;
    }
    return;
  }

  // ── Retro Gadget & Skin Shop clicks ───────────────────────────────────────
  if (gameState === 'shop' && typeof handleShopClick === 'function') {
    handleShopClick(mouseX, mouseY);
    return;
  }

  // ── Title screen buttons (difficulty pills, Play, Test Mode) ─────────────
  if (gameState === 'title' && typeof getTitleLayout === 'function') {
    const L = getTitleLayout();
    // Difficulty selector pills: Easy / Normal / Hard
    if (mouseY >= L.diffY && mouseY <= L.diffY + L.diffH) {
      const modes = ['easy', 'normal', 'hard'];
      for (let i = 0; i < modes.length; i++) {
        let bx = L.diffStartX + i * (L.diffW + L.diffGap);
        if (mouseX >= bx && mouseX <= bx + L.diffW) {
          setDifficulty(modes[i]);
          return;
        }
      }
    }
    let inPanelX = mouseX > L.px && mouseX < L.px + L.pw;
    if (inPanelX && mouseY >= L.playY - 6 && mouseY <= L.playY + 24) {
      startTime = millis();
      gameState = 'playing';
      syncMusic();
      return;
    }
    if (mouseX >= L.mbX && mouseX <= L.mbX + L.mbW && mouseY >= L.mbY && mouseY <= L.mbY + L.mbH) {
      toggleMusic();
      return;
    }
    if (mouseX >= L.tbX && mouseX <= L.tbX + L.tbW && mouseY >= L.tbY && mouseY <= L.tbY + L.tbH) {
      startTestMode();
      return;
    }
  }

  // ── Test rating screen buttons ────────────────────────────────────────────
  if (gameState === 'testRating') {
    const pw = 500, ph = 380;
    const px = width / 2 - pw / 2;  // 150
    const py = height / 2 - ph / 2; // 110

    const btnW   = Math.floor((pw - 80 - 40) / 3);
    const btnGap = 20;
    const btn1X  = px + 40;
    const btn2X  = btn1X + btnW + btnGap;
    const btn3X  = btn2X + btnW + btnGap;
    const rBtnY  = py + 148;
    const rBtnH  = 52;

    if (mouseY > rBtnY && mouseY < rBtnY + rBtnH) {
      if (mouseX > btn1X && mouseX < btn1X + btnW) { rateCurrentLevel('good');   return; }
      if (mouseX > btn2X && mouseX < btn2X + btnW) { rateCurrentLevel('medium'); return; }
      if (mouseX > btn3X && mouseX < btn3X + btnW) { rateCurrentLevel('bad');    return; }
    }

    const abtnW  = Math.floor((pw - 80 - btnGap) / 2);
    const abtn1X = px + 40;
    const abtn2X = abtn1X + abtnW + btnGap;
    const aBtnY  = py + 220;
    const aBtnH  = 48;

    if (mouseY > aBtnY && mouseY < aBtnY + aBtnH) {
      if (mouseX > abtn1X && mouseX < abtn1X + abtnW) { restartCurrentLevel(); return; }
      if (mouseX > abtn2X && mouseX < abtn2X + abtnW) { stopTesting();         return; }
    }

    const eBtnY = aBtnY + aBtnH + 14;
    const eBtnW = Math.floor((pw - 80) * 0.7);
    const eBtnX = px + (pw - eBtnW) / 2;
    if (mouseY > eBtnY && mouseY < eBtnY + 36) {
      if (mouseX > eBtnX && mouseX < eBtnX + eBtnW) { exportCompleteData(); return; }
    }
  }
}
