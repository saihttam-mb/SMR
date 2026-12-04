// Super Mole Rat – Lab Escape
// Act 2 (Levels 7–9): Atmospheric Sewer Labyrinth ('SEWER_SIDEVIEW')
// Inspired by Blackthorne & Limbo:
//   - Vast subterranean worlds (4560x2520 up to 8640x4680 px) with 24px tiles
//   - Small, nimble 0.48x mole rat inside claustrophobic tunnels & echoing vaults
//   - Vertical Chain-Hoist Elevators connecting tiers (zero spiders in vertical shafts!)
//   - All Acid Pits & Gator Basins recessed 2–4 tiles BELOW the walking floor
//   - Blackthorne Shadow Niches (hold S / Down to press into dark alcoves & evade Searchlight Sentinels)
//   - Limbo Physics Riddles: Push/Pull Iron Crates (hold E), Pressure Plates, Counterweight Gates,
//     Flood/Drain Sluices with Buoyant Timber Rafts, and Moss-Glyph Chime Sequences (I -> II -> III).

const SSV_TILE   = 24;
const SSV_EMPTY  = 0;
const SSV_BRICK  = 1;
const SSV_PIPE   = 2;
const SSV_DIRT   = 3; // Cracked mortar / grime — diggable with [E] or [Shift]
const SSV_ACID   = 4; // Sunken toxic acid (always placed in recessed basins below floor!)
const SSV_ONEWAY = 5; // Slim iron grate catwalk
const SSV_BRIDGE = 6; // Invisible solid surface (back of the trapped Beast spanning an acid pit, Lv 9)

const SSV_VALVE_COLORS = {
  RED:    { fill: [225, 62, 62],   glow: [255, 115, 115], label: 'CRIMSON' },
  BLUE:   { fill: [58, 155, 245],  glow: [120, 205, 255], label: 'COBALT'  },
  YELLOW: { fill: [240, 198, 52],  glow: [255, 232, 125], label: 'AMBER'   },
  IRON:   { fill: [155, 175, 185], glow: [205, 230, 240], label: 'IRON'    }
};

function SewerSideviewStage(lvl) {
  this.levelNum = lvl; // 7, 8, or 9
  this.tileSize = SSV_TILE;
  // Vast worlds: Lv7 = 4560x2520, Lv8 = 5400x2880, Lv9 = 8640x4680, Lv99 = 9960x4680
  this.cols     = (lvl === 99) ? 415 : ((lvl === 7) ? 190 : (lvl === 8 ? 225 : 360));
  this.rows     = (lvl === 7) ? 105 : (lvl === 8 ? 120 : 195);
  this.worldW   = this.cols * this.tileSize;
  this.worldH   = this.rows * this.tileSize;

  this.grid       = [];
  this.explored   = [];
  this.lifts      = []; // Vertical Moving Platforms (Chain-Hoist Elevators)
  this.crates     = []; // Push/Pull Heavy Iron Ballast Crates (ride lifts, press plates, bridge troughs!)
  this.plates     = []; // Floor Pressure Plates linked to Counterweight Gates or Lifts
  this.doors      = []; // Bulkhead / Portcullis Gates
  this.valves     = []; // Sluice Wheels & Chime Valves
  this.niches     = []; // Blackthorne Dark Wall Shadow Alcoves
  this.sentinels  = []; // Automated Searchlight Drones (evaded by hiding in Shadow Niches!)
  this.waterPools = []; // Floodable / Drainable Cisterns with Buoyant Timber Rafts
  this.rafts      = []; // Floating Wooden Rafts riding waterPools
  this.glyphs     = []; // Mysterious Limbo/Blackthorne wall runes & visual riddle clues
  this.lightBeams = []; // Atmospheric diagonal light shafts
  this.surgeZones = []; // Recessed periodic tidal acid basins (Lv 9)

  this.coins      = [];
  this.heartPickups = []; // Secret Extra Heart pickups (capped at MAX_HEARTS = 7!)
  this.fumeVents  = []; // Periodic green toxic fume vents rising from the floor
  this.raccoons   = []; // Bandit Raccoons (2 stomps to defeat; frees captured Baby Mole Rat!)
  this.babyHeartTimer = 0; // Heart celebration timer when Baby Mole Rat is freed
  this.rats       = [];
  this.gators     = [];
  this.giantGators = []; // Giant sleeping ambush alligator heads (Lv 7 bottom-left!)
  this.spiders    = []; // Kept empty in vertical shafts!
  this.keyObj     = null;
  this.exitObj    = null;
  this.babyRescue = null; // Trapped Baby Mole Rat companion waiting to be freed!
  this.particles  = [];
  this.popups     = [];
  this.pingTarget = null;

  // Chime sequence riddle state (Level 7) & Dual Flood Valve sequence state (Level 8)
  this.chimeProgress = 0;
  this.floodProgress = 0;

  // Lv 9 & 9b: levers, organ pipes, mind leeches, jaw traps, Beast & color-raft shaft
  this._initLv9State();
  if (typeof this._initLv9bState === 'function') this._initLv9bState();

  this.camX = 0;
  this.camY = 0;

  // Small, nimble 0.48x Mole Rat (16x15 collision box inside 24px tile tunnels!)
  this.p = {
    x: 0, y: 0, vx: 0, vy: 0,
    w: 16, h: 15,
    facingRight: true,
    onGround: false,
    standingLift: null,
    standingRaft: null,
    standingColorRaft: false,
    standingCrate: null,
    grabbedCrate: null,
    hiddenInShadow: false,
    shadowCooldown: 0,
    onWall: 0,
    wallCoyote: 0,
    lastWallDir: 0,
    wallJumpLock: 0,
    invincibleTimer: 0,
    stompCombo: 0,
    jetpackFiring: false,
    digCooldown: 0,
    digAnimTimer: 0,
    safeX: 0, safeY: 0
  };

  this._buildStage(lvl);

  this.camX = constrain(this.p.x - width / 2, 0, max(0, this.worldW - width));
  this.camY = constrain(this.p.y - height / 2, 0, max(0, this.worldH - height));
  this._revealFog(this.p.x, this.p.y, 11);
}

// ──────────────────────────────────
//  Grid & Architectural Helpers
// ──────────────────────────────────
SewerSideviewStage.prototype._initGrid = function () {
  this.grid     = [];
  this.explored = [];
  for (let r = 0; r < this.rows; r++) {
    let row = [], exp = [];
    for (let c = 0; c < this.cols; c++) {
      row.push(SSV_BRICK);
      exp.push(0);
    }
    this.grid.push(row);
    this.explored.push(exp);
  }
};

SewerSideviewStage.prototype._fillRect = function (c1, r1, c2, r2, tile) {
  c1 = max(1, min(this.cols - 2, c1));
  c2 = max(1, min(this.cols - 2, c2));
  r1 = max(2, min(this.rows - 2, r1));
  r2 = max(2, min(this.rows - 2, r2));
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      this.grid[r][c] = tile;
    }
  }
};

// Carves a tight tunnel (default 3 tiles = 72px tall) or grand vault with pipe lining
SewerSideviewStage.prototype._carveTunnel = function (c1, floorRow, c2, heightTiles, pipeRim) {
  heightTiles = heightTiles || 3; // Tight intimate tunnel!
  let rTop = floorRow - heightTiles + 1;
  this._fillRect(c1, rTop, c2, floorRow, SSV_EMPTY);
  if (pipeRim) {
    for (let c = c1; c <= c2; c++) {
      if (rTop - 1 >= 1 && this.grid[rTop - 1][c] === SSV_BRICK) this.grid[rTop - 1][c] = SSV_PIPE;
      if (floorRow + 1 < this.rows - 1 && this.grid[floorRow + 1][c] === SSV_BRICK) this.grid[floorRow + 1][c] = SSV_PIPE;
    }
  }
};

// Carves a clean vertical elevator shaft + adds a smooth moving Chain-Hoist Lift!
// NO SPIDERS are ever placed in vertical shafts.
SewerSideviewStage.prototype._addElevatorShaft = function (colLeft, widthTiles, topFloorRow, botFloorRow, opts) {
  opts = opts || {};
  let c2   = colLeft + widthTiles - 1;
  let rTop = topFloorRow - 4;
  // Carve 1 extra row below botFloorRow for the lift deck pocket so top & bottom stops sit 100% FLUSH with tunnel floors!
  this._fillRect(colLeft, rTop, c2, botFloorRow + 1, SSV_EMPTY);

  let liftW = (widthTiles * SSV_TILE) - 6;
  let liftH = 10;
  let minY  = (topFloorRow + 1) * SSV_TILE + liftH / 2;
  let maxY  = (botFloorRow + 1) * SSV_TILE + liftH / 2;
  let lift  = {
    id:        opts.id || ('lift_' + this.lifts.length),
    x:         (colLeft + widthTiles * 0.5) * SSV_TILE,
    y:         opts.startBottom ? maxY : minY,
    prevY:     opts.startBottom ? maxY : minY,
    dy:        0,
    w:         liftW,
    h:         liftH,
    minY:      minY,
    maxY:      maxY,
    ceilingY:  rTop * SSV_TILE,
    dir:       opts.startBottom ? -1 : 1,
    speed:     opts.speed || 1.45,
    dwell:     42, // smooth pause at top & bottom landings so boarding & pushing crates is effortless!
    dwellTimer: 24,
    powered:   (opts.powered !== undefined) ? opts.powered : true
  };
  this.lifts.push(lift);
  return lift;
};

// Carves a Sunken Acid Basin STRICTLY LOWER than the walking floorRow!
// Floor is at (floorRow + 1) * TILE; basin drops 3 tiles deeper, with acid in the bottom 2 tiles!
SewerSideviewStage.prototype._addSunkenAcidPit = function (c1, c2, floorRow, withGator, steppingPiers) {
  // Carve air down from walking tunnel into the recessed trench
  this._fillRect(c1, floorRow - 2, c2, floorRow + 1, SSV_EMPTY);
  // Acid surface sits 2 full tiles (48px) BELOW the walking floor!
  this._fillRect(c1, floorRow + 2, c2, floorRow + 3, SSV_ACID);
  // Crisp stone/pipe lip walls at c1-1 and c2+1
  for (let r = floorRow + 1; r <= floorRow + 3; r++) {
    if (c1 - 1 > 1) this.grid[r][c1 - 1] = SSV_PIPE;
    if (c2 + 1 < this.cols - 2) this.grid[r][c2 + 1] = SSV_PIPE;
  }
  if (steppingPiers) {
    for (let pier of steppingPiers) {
      let pc = Array.isArray(pier) ? pier[0] : pier;
      let pw = Array.isArray(pier) ? pier[1] : 2;
      this._fillRect(pc, floorRow + 1, pc + pw - 1, floorRow + 3, SSV_PIPE);
    }
  }
  if (withGator) {
    let x1 = (c1 + 1) * SSV_TILE;
    let x2 = (c2) * SSV_TILE;
    let surfY = (floorRow + 2) * SSV_TILE + 5;
    this.gators.push({
      x: (x1 + x2) * 0.5,
      y: surfY,
      baseY: surfY,
      minX: x1, maxX: x2,
      w: 44, h: 18,
      dir: 1,
      state: 'swim',
      timer: 0,
      vy: 0,
      lungeVx: 0
    });
  }
};

SewerSideviewStage.prototype._addCrate = function (col, floorRow) {
  let sz = 28; // Chunky wooden ballast crate (bigger & clearly readable!)
  this.crates.push({
    x:  (col + 0.5) * SSV_TILE,
    y:  (floorRow + 1) * SSV_TILE - sz / 2,
    vx: 0,
    vy: 0,
    w:  sz,
    h:  sz
  });
};

// Giant Sleeping Alligator Head emerging from dark alcove wall (Limbo-style ambush!)
SewerSideviewStage.prototype._addGiantSleepingGator = function (col, floorRow, facingRight) {
  let baseX = (col + 0.5) * SSV_TILE;
  let baseY = (floorRow + 1) * SSV_TILE - 26;
  this.giantGators.push({
    x:           baseX,
    baseX:       baseX,
    y:           baseY,
    dir:         facingRight ? 1 : -1,
    state:       'sleep', // 'sleep' | 'awake' | 'lunge' | 'eaten'
    wakeDist:    220,     // opens glowing eyes when player approaches
    lungeDist:   125,     // explodes forward & eats mole rat if player steps closer!
    eatenTimer:  0,
    jawAnim:     0
  });
};

SewerSideviewStage.prototype._addDoor = function (id, color, col, rTop, rBot) {
  this._fillRect(col - 1, rTop, col + 1, rBot, SSV_EMPTY);
  let d = { id: id, color: color, col: col, rTop: rTop, rBot: rBot, open: false, openAnim: 0, lockedByPlate: false };
  this.doors.push(d);
  return d;
};

SewerSideviewStage.prototype._addPlate = function (col, floorRow, targetDoor, targetLift) {
  if (targetDoor) targetDoor.lockedByPlate = true;
  this.plates.push({
    x:          (col + 0.5) * SSV_TILE,
    y:          (floorRow + 1) * SSV_TILE,
    w:          28,
    pressed:    false,
    targetDoor: targetDoor || null,
    targetLift: targetLift || null
  });
};

SewerSideviewStage.prototype._addValve = function (color, col, floorRow, opts) {
  opts = opts || {};
  let v = {
    color:      color,
    col:        col,
    row:        floorRow,
    x:          (col + 0.5) * SSV_TILE,
    y:          (floorRow + 0.35) * SSV_TILE,
    flipped:    false,
    spinAngle:  0,
    doorRef:    opts.door || null,
    liftRef:    opts.lift || null,
    poolRef:    opts.pool || null,
    poolTarget: (opts.poolTarget !== undefined) ? opts.poolTarget : 1,
    chimeOrder: opts.chimeOrder || 0, // 1, 2, or 3 for Resonance Chime riddle (Lv 7)
    floodOrder: opts.floodOrder || 0  // 1 or 2 for Dual Ordered Flood Valves (Lv 8)
  };
  this.valves.push(v);
  return v;
};

SewerSideviewStage.prototype._addShadowNiche = function (col, floorRow) {
  this.niches.push({
    x: (col + 0.5) * SSV_TILE,
    y: (floorRow + 1) * SSV_TILE,
    w: 28,
    h: 42
  });
};

SewerSideviewStage.prototype._addSentinel = function (c1, c2, ceilingRow, floorRow, speed) {
  let x1 = (c1 + 0.5) * SSV_TILE;
  let x2 = (c2 + 0.5) * SSV_TILE;
  this.sentinels.push({
    x:      (x1 + x2) * 0.5,
    y:      (ceilingRow + 0.7) * SSV_TILE,
    floorY: (floorRow + 1) * SSV_TILE,
    minX:   x1,
    maxX:   x2,
    dir:    1,
    speed:  (speed || 1.35) * (difficulty === 'easy' ? 0.75 : 1.0),
    alertFlash: 0
  });
};

SewerSideviewStage.prototype._addWaterCistern = function (c1, c2, dryFloorRow, highSurfaceRow, startFull, withRaft) {
  let lowY  = (dryFloorRow + 0.6) * SSV_TILE;
  let highY = (highSurfaceRow + 0.8) * SSV_TILE;
  let pool  = {
    c1: c1, c2: c2,
    x1: c1 * SSV_TILE,
    w:  (c2 - c1 + 1) * SSV_TILE,
    bottomY: (dryFloorRow + 1) * SSV_TILE,
    lowY:    lowY,
    highY:   highY,
    level:   startFull ? 1 : 0, // 0 = drained, 1 = flooded
    curY:    startFull ? highY : lowY
  };
  this.waterPools.push(pool);
  if (withRaft) {
    this.rafts.push({
      pool: pool,
      x:    ((c1 + c2 + 1) * 0.5) * SSV_TILE,
      y:    pool.curY - 5,
      prevY: pool.curY - 5,
      dy:   0,
      w:    64,
      h:    10
    });
  }
  return pool;
};

SewerSideviewStage.prototype._addGlyph = function (col, floorRow, text, sub) {
  this.glyphs.push({
    x: (col + 0.5) * SSV_TILE,
    y: (floorRow - 0.6) * SSV_TILE,
    text: text,
    sub:  sub || ''
  });
};

SewerSideviewStage.prototype._addLightBeam = function (col, topRow, botRow) {
  this.lightBeams.push({
    x:  (col + 0.5) * SSV_TILE,
    y1: topRow * SSV_TILE,
    y2: (botRow + 1) * SSV_TILE
  });
};

SewerSideviewStage.prototype._addCoins = function (c1, c2, row, step) {
  step = step || 3;
  for (let c = c1; c <= c2; c += step) {
    this.coins.push({
      x: (c + 0.5) * SSV_TILE,
      y: (row + 0.35) * SSV_TILE,
      collected: false,
      phase: c * 0.4 + row * 0.25
    });
  }
};

SewerSideviewStage.prototype._addHeartPickup = function (col, row) {
  this.heartPickups.push({
    x: (col + 0.5) * SSV_TILE,
    y: (row + 0.45) * SSV_TILE,
    collected: false,
    phase: col * 0.3
  });
};

SewerSideviewStage.prototype._addRat = function (c1, c2, floorRow, speed, opts) {
  opts = opts || {};
  let x1 = (c1 + 0.5) * SSV_TILE;
  let x2 = (c2 + 0.5) * SSV_TILE;
  this.rats.push({
    x: (opts.startCol !== undefined) ? (opts.startCol + 0.5) * SSV_TILE : (x1 + x2) * 0.5,
    y: (floorRow + 1) * SSV_TILE - 8,
    vy: 0,
    minX: x1, maxX: x2,
    w: 24, h: 14,
    vx: (speed || 1.7) * 0.72 * getDifficultyCfg().speedMul,
    dir: 1,
    phase: random(TWO_PI),
    dead: false,
    trapped: !!opts.trapped
  });
};

// Horizontal-corridor hanging spider (never placed in vertical elevator shafts!)
SewerSideviewStage.prototype._addSpider = function (col, ceilingRow, maxDropTiles) {
  let anchorY = (ceilingRow + 1) * SSV_TILE;
  this.spiders.push({
    x: (col + 0.5) * SSV_TILE,
    anchorY: anchorY,
    y: anchorY + 10,
    maxThread: maxDropTiles * SSV_TILE,
    threadLen: 0,
    w: 20, h: 16,
    state: 'pause', // 'pause' | 'twitch' | 'falling' | 'climbing'
    timer: int(random(25, 65)),
    vy: 0,
    dead: false
  });
};

// Periodic green toxic fume vent rising from the floor (wait for fume to clear before passing!)
SewerSideviewStage.prototype._addFumeVent = function (col, floorRow, heightTiles, phaseOffset) {
  let isEasy = (difficulty === 'easy');
  this.fumeVents.push({
    col:          col,
    row:          floorRow,
    x:            (col + 0.5) * SSV_TILE,
    floorY:       (floorRow + 1) * SSV_TILE,
    w:            22,
    heightPx:     (heightTiles || 2.8) * SSV_TILE,
    phase:        phaseOffset || (col * 17),
    cycleLen:     isEasy ? 260 : 220,
    telegraphDur: 36,
    activeDur:    isEasy ? 74 : 88,
    state:        'dormant', // 'dormant' | 'telegraph' | 'active'
    intensity:    0
  });
};

// Bandit Raccoon patrolling back and forth with a captured Baby Mole Rat (2 head-stomps to defeat!)
SewerSideviewStage.prototype._addRaccoon = function (c1, c2, floorRow, speed) {
  let x1 = (c1 + 0.5) * SSV_TILE;
  let x2 = (c2 + 0.5) * SSV_TILE;
  this.raccoons.push({
    x:          (x1 + x2) * 0.5,
    y:          (floorRow + 1) * SSV_TILE - 15,
    floorY:     (floorRow + 1) * SSV_TILE,
    minX:       x1,
    maxX:       x2,
    w:          30,
    h:          30,
    vx:         (speed || 1.3) * getDifficultyCfg().speedMul,
    dir:        1,
    hp:         2,
    maxHp:      2,
    hurtTimer:  0,
    state:      'patrol', // 'patrol' | 'windup' | 'scratch'
    stateTimer: 105,
    dead:       false,
    phase:      random(TWO_PI)
  });
};

// ══════════════════════════════════════════════════════════════════
//  STAGE ARCHITECTURES (Levels 7, 8 & 9)
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._buildStage = function (lvl) {
  this._initGrid();

  if (lvl === 7) {
    // ══════════════════════════════════════════════════════════════
    //  LEVEL 7: THE FORGOTTEN CONDUITS (190 x 105 tiles = 4560 x 2520 px)
    //  Riddles:
    //    1. Counterweight Loft Crate -> drop & push onto Pressure Plate
    //    2. Blackthorne Shadow Alcoves -> evade Searchlight Sentinel to flip Crimson Wheel
    //    3. Ancient Moss-Chime Vault (I -> II -> III) -> unlocks Sewer Key!
    // ══════════════════════════════════════════════════════════════

    // ── Tier 1 (row 18): Narrow Claustrophobic Entry Conduit & Loft ──────
    this._carveTunnel(4, 18, 66, 3, true); // tight 3-tile (72px) pipe!
    this._addLightBeam(12, 15, 18);
    this._addGlyph(10, 18, 'SECTOR VII', 'HOLD [E] TO GRAB CRATES  •  [S] HIDE IN SHADOWS');
    // Sunken introductory acid basin (strictly 2 tiles below floorRow 18, compact 2 tiles = 48px wide!)
    this._addSunkenAcidPit(26, 27, 18, false);
    this._addCoins(26, 27, 16, 1);
    this._addRat(34, 49, 18, 1.55);

    // Upper Counterweight Loft (row 10, cols 56..86) reached by Lift 1!
    this._carveTunnel(56, 10, 86, 4, true);
    // Drop gap at cols 83..85 letting you push the Ballast Crate down to Tier 2 (row 40)!
    this._fillRect(83, 10, 85, 40, SSV_EMPTY);
    this._addCrate(76, 10); // Riddle 1 Crate!
    this._addSpider(61, 6, 3.1); // 2nd loft spider left of the first spider!
    this._addSpider(68, 6, 3.1); // Hanging spider going up & down left of the crate!
    this._addGlyph(73, 10, '⇅ BALLAST', 'PUSH OVER EDGE TO WEIGHT GATE BELOW');
    this._addCoins(60, 72, 9, 3);

    // Secret Crumbled-Mortar Stash off Tier 1 left of shaft
    this._carveTunnel(67, 18, 78, 2, false); // tight 2-tile burrow crawlway!
    this._fillRect(66, 17, 67, 18, SSV_DIRT);
    this._addCoins(69, 77, 18, 2);

    // Elevator Shaft 1 (cols 52..55): carved AFTER Tier 2 tunnel so shaft cuts cleanly through!
    // ── Tier 2 (row 40): Counterweight Hall & East Conduit ───────────────
    this._carveTunnel(20, 40, 168, 4, true);
    this._addElevatorShaft(52, 4, 10, 40, { speed: 1.5 });
    this._fillRect(83, 10, 85, 40, SSV_EMPTY); // ensure crate drop shaft cuts cleanly into Tier 2!
    this._addLightBeam(84, 11, 40);
    // Sunken Acid Pit in west Tier 2 (cols 34..42, broad 5-tile middle pier cols 36..40 -> easy 2-tile hops!)
    this._addSunkenAcidPit(34, 42, 40, false, [[36, 5]]);
    this._addRat(22, 32, 40, 1.55);
    this._addRat(58, 79, 40, 1.65);
    this._addFumeVent(40, 18, 2.6, 20);
    this._addFumeVent(74, 40, 2.9, 110);
    // Secret Burrow Tunnel on far-left of Tier 2 (cols 8..19) hiding the Bandit Raccoon with captured Baby Mole Rat!
    this._carveTunnel(8, 40, 19, 4, true);
    this._fillRect(19, 37, 20, 40, SSV_DIRT);
    this._addLightBeam(13, 37, 40);
    this._addRaccoon(9, 17, 40, 1.25);
    this._addCoins(10, 16, 39, 3);

    // Riddle 1 Target: Pressure Plate at col 89 holds open Counterweight Gate at col 96!
    let gate1 = this._addDoor('gate_plate7', 'IRON', 96, 37, 40);
    this._addPlate(89, 40, gate1, null);
    this._addGlyph(89, 40, '[ PLATE ]', 'NEEDS HEAVY WEIGHT');

    // Past Counterweight Gate: East Gallery (cols 98..168) -> 2nd Sentinel + Shadow Niches + Elevator 2!
    this._addSunkenAcidPit(112, 121, 40, false, [116]);
    this._addShadowNiche(128, 40);
    this._addShadowNiche(139, 40);
    this._addSentinel(124, 144, 37, 40, 1.3);
    this._addRat(99, 110, 40, 1.6);
    this._addCoins(102, 110, 39, 3);
    this._addCoins(128, 142, 39, 4);

    // Elevator Shaft 2 (cols 148..151): connects Tier 2 (40) <-> Tier 3 Stealth Gallery (66)
    this._addElevatorShaft(148, 4, 40, 66, { speed: 1.55 });

    // Exit Sanctuary on far-east Tier 2 (cols 169..184), guarded by Crimson Door? No—open once you have the Key!
    this._carveTunnel(168, 40, 184, 5, true);
    this._addLightBeam(178, 36, 40);

    // ── Tier 3 (row 66): Blackthorne Stealth Gallery (Searchlight Sentinel!) ─
    this._carveTunnel(36, 66, 156, 5, true);
    // Sweeping Searchlight Sentinel patrolling cols 78..136!
    // 3 Dark Wall Shadow Niches placed inside its patrol route!
    this._addShadowNiche(86, 66);
    this._addShadowNiche(106, 66);
    this._addShadowNiche(126, 66);
    this._addSentinel(76, 138, 62, 66, 1.4);
    this._addGlyph(142, 66, '👁 WATCHER', 'HOLD [S / DOWN] IN DARK ALCOVES TO HIDE');

    // West of Sentinel: Crimson Sluice Wheel (powers Deep Elevator 3!)
    let lift3 = this._addElevatorShaft(42, 4, 66, 92, { speed: 1.5, powered: false });
    this._addValve('RED', 54, 66, { lift: lift3 });
    this._addGlyph(54, 66, 'SLUICE I', 'POWERS ABYSS LIFT');
    this._addRat(58, 73, 66, 1.6);
    this._addCoins(84, 128, 65, 6);

    // ── Tier 4 (row 92): The Echoing Chime Vault & Giant Sleeping Gator Alcove ─
    this._carveTunnel(12, 92, 134, 6, true);
    this._addGiantSleepingGator(25, 92, true); // Giant sleeping alligator (head + full body) lurking in bottom-left!
    this._addLightBeam(68, 87, 92);
    this._addSunkenAcidPit(52, 60, 92, false, [56]);

    // 3 Wordless Resonance Chime Valves with Age Pictograms (Young -> Old: Baby -> Adult -> Elder)
    // Ordered NOT left-to-right: Left (72) = Adult (2), Center (86) = Elder w/ Stick (3), Right (100) = Baby (1)
    let chimeDoor = this._addDoor('chime_vault', 'YELLOW', 112, 87, 92);
    let vBaby  = this._addValve('YELLOW', 100, 92, { chimeOrder: 1 }); vBaby.pictogram  = 'baby';
    let vAdult = this._addValve('YELLOW', 72,  92, { chimeOrder: 2 }); vAdult.pictogram = 'adult';
    let vElder = this._addValve('YELLOW', 86,  92, { chimeOrder: 3, door: chimeDoor }); vElder.pictogram = 'elder';

    // Key Shrine behind Chime Vault Door + Lift 4 (parked at TOP) + Blue Valve at VERY RIGHT END!
    this._carveTunnel(113, 92, 178, 5, true);
    let lift4 = this._addElevatorShaft(162, 4, 40, 92, { speed: 1.75, startBottom: false, powered: false });
    this._addValve('BLUE', 175, 92, { lift: lift4 });
    this._addGlyph(175, 90, 'LIFT IV', 'ACTIVATES RETURN ELEVATOR');
    this._addRat(63, 98, 92, 1.65);
    this._addRat(116, 134, 92, 1.65);
    this._addCoins(118, 152, 91, 4);

    // Spawn, Key, Exit
    this.p.x = 7 * SSV_TILE;
    this.p.y = 18 * SSV_TILE;
    this.keyObj  = { x: 132 * SSV_TILE, y: 91 * SSV_TILE, collected: false };
    this.exitObj = { x: 179 * SSV_TILE, y: 39.5 * SSV_TILE, w: 38, h: 44 };

  } else if (lvl === 8) {
    // ══════════════════════════════════════════════════════════════
    //  LEVEL 8: THE SUNKEN CISTERNS (225 x 120 tiles = 5400 x 2880 px)
    //  Riddles:
    //    1. Limbo Water Cistern & Buoyant Timber Raft (flip Floodgate to float up 7 tiles!)
    //    2. Crate-on-Elevator + Sunken Trench Bridge / Pressure Drawbridge
    //    3. Dual-Sentinel Shadow Gallery guarding the Master Sluice & Key
    // ══════════════════════════════════════════════════════════════

    // ── Tier 1 (row 20): Upper Aqueduct & Floodgate Valve I/II ───────────
    this._carveTunnel(4, 20, 88, 3, true);
    this._addGlyph(9, 20, 'SECTOR VIII', 'SUNKEN CISTERNS');
    // First Sunken Gator Pit with broad 4-tile middle platform (easy 2-tile hops!)
    this._addSunkenAcidPit(24, 31, 20, true, [[26, 4]]);
    this._addSpider(48, 17, 2.5);
    this._addRat(36, 56, 20, 1.7);
    this._addCoins(14, 22, 19, 2);
    this._addCoins(40, 54, 19, 3);

    // Secret mortar wall at col 70 hiding Upper Floodgate Control Room (cols 71..96)!
    this._carveTunnel(71, 20, 96, 4, true);
    this._fillRect(70, 18, 71, 20, SSV_DIRT);
    this._addLightBeam(88, 16, 20);

    // ── Tier 2 (row 50): West Valve II/II & Stepped Great Cistern Basin! ─
    this._carveTunnel(18, 50, 98, 4, true);
    // Comfortable Gator Pit with broad 3-tile middle pier (cols 47..49)
    this._addSunkenAcidPit(44, 51, 50, true, [[47, 3]]);
    this._addFumeVent(54, 20, 2.6, 30);
    this._addFumeVent(68, 50, 3.0, 95);
    this._addSpider(78, 46, 3.2);
    this._addRat(70, 92, 50, 1.7);
    this._addRaccoon(72, 92, 50, 1.3); // Bandit Raccoon carrying captured Baby Mole Rat!

    // Elevator 1 (cols 62..65) down from Upper Aqueduct (20) to Tier 2 (50)
    this._addElevatorShaft(62, 4, 20, 50, { speed: 1.55 });

    // Stepped Cistern Sink:
    //   - Stairs descend from row 50 (col 98) down 6 steps to deep dry basin floor row 56 (cols 103..112)
    //     so the mole rat can easily walk back up the stairs when the cistern is dry!
    //   - Lowered dry basin (cols 103..112, floor row 56, solid row 57) holds the Buoyant Timber Raft.
    //   - Elevated East Aqueduct starts at row 48 (solid floor row 49, col 113+) — 7.2 tiles above dry raft
    //     (strictly impossible to jump or wall-kick up without water!).
    //   - Water rises ONLY to the level of the upper stair (row 51.0 = highSurfaceRow 50.2),
    //     floating the raft flush with the upper stair so jumping onto row 49 is effortless!
    this._fillRect(98, 44, 112, 56, SSV_EMPTY);
    // Stone stairs leading downward from row 51 -> row 57 (walkable up & down!)
    this._fillRect(98,  52, 98,  57, SSV_PIPE);
    this._fillRect(99,  53, 99,  57, SSV_PIPE);
    this._fillRect(100, 54, 100, 57, SSV_PIPE);
    this._fillRect(101, 55, 101, 57, SSV_PIPE);
    this._fillRect(102, 56, 102, 57, SSV_PIPE);
    this._fillRect(103, 57, 112, 57, SSV_PIPE);
    this._addLightBeam(107, 44, 56);

    let cisternPool = this._addWaterCistern(98, 112, 56, 50.2, false, true);
    this.rafts[this.rafts.length - 1].w = 88;
    this.rafts[this.rafts.length - 1].x = 107.5 * SSV_TILE;

    // Dual Ordered Flood Valves (I/II in Upper Control Room -> II/II on Tier 2 West!)
    this._addValve('BLUE', 90, 20, { floodOrder: 1 });
    this._addGlyph(90, 18, 'I / II', 'FLOOD VALVE');
    this._addValve('BLUE', 26, 50, { floodOrder: 2, pool: cisternPool, poolTarget: 1 });
    this._addGlyph(26, 48, 'II / II', 'FLOOD VALVE');
    this._addGlyph(94, 49, '≈ DRY BASIN', 'FLOOD TO RAISE RAFT');

    // Elevated East Aqueduct (row 48, cols 113..200) — reachable from floating raft at row 51!
    this._carveTunnel(113, 48, 172, 3, true);
    // Deeper vault on far-right of Lift 2 housing a Giant Sleeping Alligator facing Lift 2!
    this._carveTunnel(172, 48, 200, 5, true);
    this._addGiantSleepingGator(185, 48, false);
    this._addSpider(132, 45, 2.5);
    this._addCoins(118, 142, 47, 3);
    this._addSunkenAcidPit(148, 155, 48, true, [[151, 3]]);

    // ── Tier 3 (row 82): Counterweight Drawbridge & Shadow Gallery ───────
    this._carveTunnel(30, 82, 212, 5, true);
    // Elevator 2 (cols 166..169): connects Elevated East Aqueduct (48) down to Tier 3 (82)
    this._addElevatorShaft(166, 4, 48, 82, { speed: 1.6 });
    this._addFumeVent(178, 82, 3.2, 60);
    this._addSpider(154, 77, 3.8);

    // Crate Riddle 2: Crate at col 142, dig through grime wall at 136, pull onto Plate at col 128 to open Gate at 120!
    this._addCrate(142, 82);
    this._fillRect(135, 79, 136, 82, SSV_DIRT);
    let gate8 = this._addDoor('gate_plate8', 'IRON', 120, 78, 82);
    this._addPlate(128, 82, gate8, null);
    this._addGlyph(128, 80, '[ COUNTERWEIGHT ]', 'DIG & DRAG BLOCK TO PLATE');

    // West of Gate 8 (cols 30..119): Blackthorne Sentinel Shadow Gallery!
    this._addShadowNiche(104, 82);
    this._addShadowNiche(86,  82);
    this._addShadowNiche(68,  82);
    this._addSentinel(60, 112, 78, 82, 1.45);
    // Crimson Master Valve at west end (col 40, row 82) -> opens Exit Gate at col 196!
    let exitGate8 = this._addDoor('exit_gate8', 'RED', 196, 78, 82);
    this._addValve('RED', 40, 82, { door: exitGate8 });
    this._addGlyph(40, 80, 'MASTER LOCK', 'OPENS EAST SANCTUARY');

    // ── Tier 4 (row 106): Sunken Gator Key Grotto & Huge Diggable Cavern! ─
    this._carveTunnel(38, 106, 152, 5, true);
    // Huge diggable cavern left of Lift 3 (cols 10..42, rows 93..106)!
    // Player must carefully dig stairs up to the top-left corner (cols 11..13, row 95) for an Extra Heart,
    // while watching out for a trapped rat sealed inside the dirt (cols 24..27, row 100)!
    this._fillRect(10, 93, 42, 106, SSV_DIRT);
    this._fillRect(10, 92, 42, 92, SSV_PIPE);
    this._fillRect(10, 107, 42, 107, SSV_PIPE);
    // Top-left secret heart pocket (unreachable by jumping from floor row 106!)
    this._fillRect(11, 94, 14, 95, SSV_EMPTY);
    this._addHeartPickup(12, 95);
    // Underground pocket holding 1 trapped Sewer Rat (freed when player digs into it!)
    this._fillRect(24, 99, 27, 100, SSV_EMPTY);
    this._addRat(11, 46, 100, 1.65, { startCol: 25, trapped: true });

    this._addElevatorShaft(48, 4, 82, 106, { speed: 1.6 });
    this._addSunkenAcidPit(62, 75, 106, true, [[65, 3], [70, 3]]);
    this._addSunkenAcidPit(96, 109, 106, true, [[99, 3], [104, 3]]);
    this._addSpider(87, 101, 3.8);
    this._addRat(80, 93, 106, 1.85);
    this._addCoins(64, 112, 104, 4);
    this._addElevatorShaft(146, 4, 82, 106, { speed: 1.65, startBottom: true });

    // Spawn, Key, Exit
    this.p.x = 7 * SSV_TILE;
    this.p.y = 20 * SSV_TILE;
    this.keyObj  = { x: 132 * SSV_TILE, y: 105 * SSV_TILE, collected: false };
    this.exitObj = { x: 207 * SSV_TILE, y: 81.5 * SSV_TILE, w: 38, h: 44 };

  } else if (lvl === 99 && typeof this._buildLevel9b === 'function') {
    // LEVEL 99: THE DROWNED SHAFT (415 x 195 tiles) — see js/sewer_lv9b.js
    this._buildLevel9b();
  } else {
    // LEVEL 9: THE DROWNED CATHEDRAL (360 x 195 tiles) — see js/sewer_lv9.js
    this._buildLevel9();
  }

  // Guarantee every Elevator Shaft travel column is 100% clear of any tile rims
  for (let lf of this.lifts) {
    let c1 = Math.floor((lf.x - lf.w / 2 + 2) / SSV_TILE);
    let c2 = Math.floor((lf.x + lf.w / 2 - 2) / SSV_TILE);
    let r1 = Math.floor(lf.ceilingY / SSV_TILE);
    let r2 = Math.floor((lf.maxY + lf.h / 2) / SSV_TILE);
    this._fillRect(c1, r1, c2, r2, SSV_EMPTY);
  }

  // Easy Mode tuning for Levels 7–9: significantly reduce spiders, rats & sunken-basin alligators!
  if (difficulty === 'easy') {
    if (this.spiders.length > 1) {
      this.spiders = this.spiders.filter((_, idx) => idx % 2 === 0);
    }
    let patrolIdx = 0;
    this.rats = this.rats.filter(r => {
      if (r.trapped) return true; // preserve puzzle/secret trapped rats
      return (patrolIdx++ % 2 === 0);
    });
    if (this.gators.length > 1) {
      this.gators = this.gators.filter((_, idx) => idx % 2 === 0);
    }
  }

  this.p.safeX = this.p.x;
  this.p.safeY = this.p.y;
};

// ──────────────────────────────────
//  Tile & Surface Queries
// ──────────────────────────────────
SewerSideviewStage.prototype._isSolidTile = function (c, r) {
  if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return true;
  for (let d of this.doors) {
    if (!d.open && c === d.col && r >= d.rTop && r <= d.rBot) return true;
  }
  let t = this.grid[r][c];
  return (t === SSV_BRICK || t === SSV_PIPE || t === SSV_DIRT || t === SSV_BRIDGE);
};

SewerSideviewStage.prototype._getTile = function (c, r) {
  if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return SSV_BRICK;
  return this.grid[r][c];
};

SewerSideviewStage.prototype._getSurgeWaterY = function (z) {
  let wave = (sin(simFrame * 0.014 + z.phase) + 1) * 0.5;
  return z.baseRow * this.tileSize - wave * z.maxRisePx;
};

SewerSideviewStage.prototype._revealFog = function (wx, wy, radTiles) {
  let cc = Math.floor(wx / this.tileSize);
  let rr = Math.floor(wy / this.tileSize);
  let r2 = radTiles * radTiles;
  for (let r = max(0, rr - radTiles); r <= min(this.rows - 1, rr + radTiles); r++) {
    for (let c = max(0, cc - radTiles); c <= min(this.cols - 1, cc + radTiles); c++) {
      let dc = c - cc, dr = r - rr;
      if (dc * dc + dr * dr <= r2) this.explored[r][c] = 1;
    }
  }
};

SewerSideviewStage.prototype._spawnFx = function (x, y, col, count, spread) {
  spread = spread || 2.8;
  for (let i = 0; i < count; i++) {
    if (this.particles.length >= 110) this.particles.shift();
    this.particles.push({
      x: x, y: y,
      vx: random(-spread, spread),
      vy: random(-spread * 1.1, spread * 0.4),
      col: col,
      size: random(2.5, 5.5),
      life: int(random(16, 34)),
      maxLife: 34
    });
  }
};

SewerSideviewStage.prototype._spawnPopup = function (x, y, txt, col, sz) {
  if (this.popups.length >= 20) this.popups.shift();
  this.popups.push({ x: x, y: y, txt: txt, col: col || [255, 230, 80], sz: sz || 13, life: 60 });
};

// ──────────────────────────────────
//  Controls: Jump / Wall-Kick / Interact / Dig
// ──────────────────────────────────
SewerSideviewStage.prototype.handleJumpPress = function () {
  let p = this.p;
  if (p.hiddenInShadow) {
    p.hiddenInShadow = false;
    p.shadowCooldown = 16;
  }
  let downHeld = keyIsDown(DOWN_ARROW) || keyIsDown(83);
  if (p.onGround && downHeld) {
    this.performBurrowDig(true);
    return;
  }
  if (p.onGround) {
    p.vy = -7.9; // tuned cleanly for 24px tiles & 0.48x mole rat (clears ~3.3 tiles)
    p.onGround      = false;
    p.standingLift  = null;
    p.standingRaft  = null;
    p.standingColorRaft = false;
    p.standingCrate = null;
  } else if (p.onWall !== 0 || p.wallCoyote > 0) {
    let wDir       = (p.onWall !== 0) ? p.onWall : p.lastWallDir;
    p.vx           = -wDir * 4.2;
    p.vy           = -7.4;
    p.facingRight  = (wDir < 0);
    p.onWall       = 0;
    p.wallCoyote   = 0;
    p.wallJumpLock = 9;
    this._spawnFx(p.x + wDir * (p.w / 2), p.y, [255, 225, 130], 6, 2.4);
  }
};

SewerSideviewStage.prototype.performBurrowDig = function (preferDown) {
  let p = this.p;
  if (p.digCooldown > 0) return;

  // 0. Lv 9b Color-Raft Valves & Lv 9 Sluice Levers / Organ Pipes
  if ((typeof this._tryInteractLv9b === 'function' && this._tryInteractLv9b()) || this._tryInteractLv9()) {
    p.digCooldown  = 12;
    p.digAnimTimer = 8;
    return;
  }

  // 1. Check nearby Valve / Sluice Wheel / Chime Valve!
  for (let v of this.valves) {
    if (!v.flipped && dist(p.x, p.y, v.x, v.y) < 34) {
      this._activateValve(v);
      return;
    }
  }

  // 2. Break adjacent Cracked Mortar / Soft-Dirt tiles!
  let ts   = this.tileSize;
  let pc   = Math.floor(p.x / ts);
  let pr   = Math.floor(p.y / ts);
  let fDir = p.facingRight ? 1 : -1;
  let downHeld = preferDown || keyIsDown(DOWN_ARROW) || keyIsDown(83);
  let upHeld   = keyIsDown(UP_ARROW) || keyIsDown(87);
  let broke = 0;

  let targets = downHeld
    ? [[pc, pr + 1], [pc + fDir, pr + 1], [pc - fDir, pr + 1]]
    : (upHeld
      ? [[pc + fDir, pr - 1], [pc, pr - 1], [pc + fDir, pr - 2], [pc + fDir, pr]]
      : [[pc + fDir, pr], [pc + fDir, pr - 1], [pc + fDir, pr + 1], [pc, pr + 1]]);

  for (let [tc, tr] of targets) {
    if (tc > 0 && tc < this.cols - 1 && tr > 1 && tr < this.rows - 1 && this.grid[tr][tc] === SSV_DIRT) {
      // Count surrounding SSV_DIRT tiles: thin wall plugs (<6) clear full height; huge caverns (>=6) carve precision steps!
      let dirtNeighbors = 0;
      for (let nr = tr - 1; nr <= tr + 1; nr++) {
        for (let nc = tc - 2; nc <= tc + 2; nc++) {
          if (nr > 1 && nr < this.rows - 1 && nc > 0 && nc < this.cols - 1 && this.grid[nr][nc] === SSV_DIRT) {
            dirtNeighbors++;
          }
        }
      }

      if (dirtNeighbors >= 6) {
        // Precision cavern carving so player can carefully dig stairs up to high secrets!
        this.grid[tr][tc] = SSV_EMPTY;
        if (upHeld) {
          if (tr - 1 > 1 && this.grid[tr - 1][tc] === SSV_DIRT) this.grid[tr - 1][tc] = SSV_EMPTY;
        } else if (!downHeld) {
          if (tr - 1 > 1 && this.grid[tr - 1][tc] === SSV_DIRT) this.grid[tr - 1][tc] = SSV_EMPTY;
        }
      } else {
        // Thin barrier plug: clear full vertical height so tunnel opens cleanly
        for (let dr = -2; dr <= 2; dr++) {
          let rr = tr + dr;
          if (rr > 1 && rr < this.rows - 1 && this.grid[rr][tc] === SSV_DIRT) {
            this.grid[rr][tc] = SSV_EMPTY;
            if (tc + fDir > 0 && tc + fDir < this.cols - 1 && this.grid[rr][tc + fDir] === SSV_DIRT) {
              this.grid[rr][tc + fDir] = SSV_EMPTY;
            }
          }
        }
      }
      broke++;
      let wx = (tc + 0.5) * ts, wy = (tr + 0.5) * ts;
      this._spawnFx(wx, wy, [145, 108, 72], 12, 3.6);
      this._revealFog(wx, wy, 7);
      break;
    }
  }

  p.digCooldown  = 12;
  p.digAnimTimer = 10;
  if (broke > 0) {
    this._spawnPopup(p.x, p.y - 16, 'CRUMBLED!', [225, 195, 130], 12);
  }
};

SewerSideviewStage.prototype._activateValve = function (v) {
  if (v.flipped) return;
  if (v.cageRef) { this._openBeastCage(v); return; }
  let vc = SSV_VALVE_COLORS[v.color] || SSV_VALVE_COLORS.RED;

  // Resonance Chime Sequence Riddle (I -> II -> III)
  if (v.chimeOrder > 0) {
    if (v.chimeOrder === this.chimeProgress + 1) {
      v.flipped = true;
      this.chimeProgress++;
      this._spawnFx(v.x, v.y, vc.glow, 14, 3.5);
      this._spawnPopup(v.x, v.y - 22, 'CHIME ' + v.chimeOrder + ' / 3', vc.glow, 14);
      if (this.chimeProgress < 3) return;
    } else {
      // Wrong order -> mysterious reset without spoiling the solution!
      this.chimeProgress = 0;
      for (let ov of this.valves) {
        if (ov.chimeOrder > 0) { ov.flipped = false; ov.spinAngle = 0; }
      }
      this._spawnFx(v.x, v.y, [255, 85, 70], 12, 3.5);
      this._spawnPopup(v.x, v.y - 22, 'THE MECHANISM RESETS...', [220, 145, 130], 12);
      return;
    }
  }

  // Dual Ordered Flood Valves Riddle (Level 8: I/II must be turned before II/II!)
  if (v.floodOrder > 0) {
    if (v.floodOrder === this.floodProgress + 1) {
      v.flipped = true;
      this.floodProgress++;
      score += 100;
      this._spawnFx(v.x, v.y, vc.glow, 16, 3.8);
      if (this.floodProgress === 1) {
        this._spawnPopup(v.x, v.y - 24, 'VALVE I/II OPEN — FIND VALVE II/II!', vc.glow, 14);
        return;
      }
      // floodProgress === 2 falls through to flood v.poolRef!
    } else {
      this._spawnFx(v.x, v.y, [255, 160, 85], 10, 3.0);
      this._spawnPopup(v.x, v.y - 24, 'NO WATER PRESSURE — MAYBE ANOTHER VALVE FIRST?', [255, 195, 105], 13);
      return;
    }
  }

  v.flipped = true;
  score += 150;
  this._spawnFx(v.x, v.y, vc.glow, 18, 4.0);

  if (v.doorRef) {
    v.doorRef.open = true;
    let dx = (v.doorRef.col + 0.5) * this.tileSize;
    let dy = ((v.doorRef.rTop + v.doorRef.rBot) * 0.5 + 0.5) * this.tileSize;
    this.pingTarget = { x: dx, y: dy, color: v.color, timer: 140 };
    this._revealFog(dx, dy, 5);
    this._spawnPopup(v.x, v.y - 24, vc.label + ' GATE UNLOCKED!', vc.glow, 14);
  }
  if (v.liftRef) {
    v.liftRef.powered = true;
    this.pingTarget = { x: v.liftRef.x, y: v.liftRef.y, color: v.color, timer: 140 };
    this._spawnPopup(v.x, v.y - 24, 'SHAFT ELEVATOR POWERED!', vc.glow, 14);
  }
  if (v.poolRef) {
    v.poolRef.level = v.poolTarget;
    let actionTxt = (v.poolTarget === 1) ? 'CISTERN FLOODING — RAFT RISING!' : 'CISTERN DRAINING — LOWER PASSAGE OPEN!';
    this._spawnPopup(v.x, v.y - 24, actionTxt, vc.glow, 14);
  }
};

SewerSideviewStage.prototype._damagePlayer = function (respawnOnLedge) {
  let p = this.p;
  if (p.invincibleTimer > 0) return;
  p.stompCombo     = 0;
  p.hiddenInShadow = false;

  if (babyMoleRat > 0) {
    babyMoleRat = max(0, babyMoleRat - 1);
    p.invincibleTimer = 85;
    this._spawnFx(p.x, p.y, [255, 180, 210], 14, 3.5);
    this._spawnPopup(p.x, p.y - 20, 'BABY SAVED YOU!', [255, 180, 210], 13);
  } else {
    lives--;
    p.invincibleTimer = 95;
    if (hasJetpack) {
      hasJetpack = false;
      p.jetpackFiring = false;
      this._spawnFx(p.x, p.y, [255, 220, 80], 16, 4.5);
      this._spawnPopup(p.x, p.y - 28, 'JETPACK DAMAGED!', [255, 95, 70], 14);
    }
  }

  if (respawnOnLedge) {
    p.x  = p.safeX;
    p.y  = p.safeY;
    p.vx = 0;
    p.vy = -3;
  } else {
    p.vy = -4.5;
  }
};

SewerSideviewStage.prototype._awardStomp = function (ex, ey, basePts) {
  let p = this.p;
  p.stompCombo++;
  let c   = p.stompCombo;
  let mul = (c === 1) ? 1.0 : (c === 2) ? 1.5 : (c === 3) ? 2.0 : (c === 4) ? 2.5 : 3.0;
  let pts = Math.round(basePts * mul);
  score  += pts;
  hitstopFrames = 2;
  if (c >= 2) {
    this._spawnPopup(ex, ey - 16, c + 'x COMBO! +' + pts, [255, 175, 50], 13 + min(c, 5) * 2);
  } else {
    this._spawnPopup(ex, ey - 12, '+' + pts, [255, 235, 95], 12);
  }
};

// ──────────────────────────────────
//  Main 60 Hz Update Loop
// ──────────────────────────────────
SewerSideviewStage.prototype.update = function () {
  let p  = this.p;
  let ts = this.tileSize;
  let hw = p.w / 2, hh = p.h / 2;

  // Freeze controls while Giant Sleeping Gator finishes eating mole rat -> restarts level!
  for (let gg of this.giantGators) {
    if (gg.state === 'eaten') {
      gg.eatenTimer--;
      gg.jawAnim = max(0, gg.jawAnim - 0.12);
      if (gg.eatenTimer <= 0) {
        resetGame(true); // restarts current level cleanly!
      }
      return;
    }
  }

  if (this.chaseGator && this._updateChaseGatorFreeze()) return;

  // ── 1. Advance Moving Chain-Hoist Elevators & Water Cisterns/Rafts ─────
  for (let lf of this.lifts) {
    lf.prevY = lf.y;
    if (!lf.powered) { lf.dy = 0; continue; }
    if (lf.dwellTimer > 0) {
      lf.dwellTimer--;
      lf.dy = 0;
      continue;
    }
    lf.y += lf.dir * lf.speed;
    if (lf.y >= lf.maxY) { lf.y = lf.maxY; lf.dir = -1; lf.dwellTimer = lf.dwell; }
    if (lf.y <= lf.minY) { lf.y = lf.minY; lf.dir =  1; lf.dwellTimer = lf.dwell; }
    lf.dy = lf.y - lf.prevY;
  }

  for (let pool of this.waterPools) {
    let targetY = (pool.level === 1) ? pool.highY : pool.lowY;
    if (abs(pool.curY - targetY) > 0.4) {
      pool.curY += Math.sign(targetY - pool.curY) * 1.15;
    } else {
      pool.curY = targetY;
    }
  }
  for (let rf of this.rafts) {
    rf.prevY = rf.y;
    rf.y     = rf.pool.curY - 5 + sin(simFrame * 0.05) * 1.2;
    rf.dy    = rf.y - rf.prevY;
  }

  // Carry player with standing Lift, Buoyant Raft, or Lv 9b Color-Raft!
  if (p.standingLift) p.y += p.standingLift.dy;
  if (p.standingRaft) p.y += p.standingRaft.dy;
  if (this.colorShaft && typeof this._updateLv9bPrePlayer === 'function') this._updateLv9bPrePlayer();

  // ── 2. Blackthorne Shadow-Niche Hide Check ([S / Down] in dark alcove) ─
  if (p.shadowCooldown > 0) p.shadowCooldown--;
  let pressR   = keyIsDown(RIGHT_ARROW) || keyIsDown(68);
  let pressL   = keyIsDown(LEFT_ARROW)  || keyIsDown(65);
  let downHeld = keyIsDown(DOWN_ARROW)  || keyIsDown(83);
  let grabHeld = keyIsDown(69); // Hold [E] to grab/pull Limbo crates!
  if (this.leechTimer > 0) { let tmpDir = pressR; pressR = pressL; pressL = tmpDir; } // Mind Leech!

  let inNiche = null;
  if (p.onGround) {
    for (let n of this.niches) {
      if (abs(p.x - n.x) < 16 && abs((p.y + hh) - n.y) < 10) {
        inNiche = n;
        break;
      }
    }
  }

  if (inNiche && downHeld && p.shadowCooldown === 0) {
    if (!p.hiddenInShadow) {
      p.hiddenInShadow = true;
      p.x  = lerp(p.x, inNiche.x, 0.6);
      p.vx = 0;
    }
  } else if (p.hiddenInShadow && (pressL || pressR || !inNiche)) {
    p.hiddenInShadow = false;
  }

  // ── 3. Limbo Crate Grab / Pull & Player Horizontal Movement ────────────
  p.grabbedCrate = null;
  if (grabHeld && p.onGround && !p.hiddenInShadow) {
    for (let cr of this.crates) {
      if (abs(p.y - cr.y) < 18 && abs(p.x - cr.x) < (hw + cr.w / 2 + 10)) {
        p.grabbedCrate = cr;
        break;
      }
    }
  }

  let pillMul = (speedPillLevel === 1) ? 1.15 : (speedPillLevel >= 2 ? 1.30 : 1.0);
  let moveSpd = (p.grabbedCrate ? 1.85 : 3.15) * pillMul;

  if (p.hiddenInShadow) {
    p.vx = 0;
  } else if (p.wallJumpLock > 0) {
    p.wallJumpLock--;
  } else if (pressR && !pressL) {
    p.vx = moveSpd;
    if (!p.grabbedCrate) p.facingRight = true;
  } else if (pressL && !pressR) {
    p.vx = -moveSpd;
    if (!p.grabbedCrate) p.facingRight = false;
  } else {
    p.vx *= 0.62;
    if (abs(p.vx) < 0.12) p.vx = 0;
  }

  // If pulling/pushing a grabbed crate, move crate alongside player!
  if (p.grabbedCrate && p.vx !== 0) {
    this._moveCrateX(p.grabbedCrate, p.vx);
  }

  // Move Player X + Tile & Crate Collision + Automatic Ledge Mantle!
  p.x += p.vx;
  let rTop = Math.floor((p.y - hh + 2) / ts);
  let rBot = Math.floor((p.y + hh - 2) / ts);
  p.onWall = 0;

  if (p.vx > 0) {
    let cR = Math.floor((p.x + hw) / ts);
    let blocked = false;
    for (let r = rTop; r <= rBot; r++) {
      if (this._isSolidTile(cR, r)) { blocked = true; break; }
    }
    if (blocked) {
      // Automatic Blackthorne/Prince-of-Persia Ledge Mantle if only feet clipped top of a 1-tile lip!
      let lipTopY = rBot * ts;
      if (!this._isSolidTile(cR, rBot - 1) && !this._isSolidTile(cR, rBot - 2) && (p.y + hh - lipTopY) <= 13 && p.vy >= -2) {
        p.y  = lipTopY - hh - 0.1;
        p.vy = 0;
      } else {
        p.x  = cR * ts - hw - 0.01;
        p.vx = 0;
        if (!p.onGround && pressR) p.onWall = 1;
      }
    }
  } else if (p.vx < 0) {
    let cL = Math.floor((p.x - hw) / ts);
    let blocked = false;
    for (let r = rTop; r <= rBot; r++) {
      if (this._isSolidTile(cL, r)) { blocked = true; break; }
    }
    if (blocked) {
      let lipTopY = rBot * ts;
      if (!this._isSolidTile(cL, rBot - 1) && !this._isSolidTile(cL, rBot - 2) && (p.y + hh - lipTopY) <= 13 && p.vy >= -2) {
        p.y  = lipTopY - hh - 0.1;
        p.vy = 0;
      } else {
        p.x  = (cL + 1) * ts + hw + 0.01;
        p.vx = 0;
        if (!p.onGround && pressL) p.onWall = -1;
      }
    }
  }

  // Push crates naturally by walking into their side
  for (let cr of this.crates) {
    if (abs(p.y - cr.y) < (hh + cr.h / 2 - 3) && abs(p.x - cr.x) < (hw + cr.w / 2)) {
      if (p.x < cr.x && pressR) {
        this._moveCrateX(cr, 1.75);
        p.x = cr.x - cr.w / 2 - hw - 0.01;
      } else if (p.x > cr.x && pressL) {
        this._moveCrateX(cr, -1.75);
        p.x = cr.x + cr.w / 2 + hw + 0.01;
      }
    }
  }

  if (p.onWall !== 0) {
    p.wallCoyote  = 6;
    p.lastWallDir = p.onWall;
  } else if (p.wallCoyote > 0) {
    p.wallCoyote--;
  }

  // ── 4. Vertical Physics (Jetpack / Wall-Slide / Gravity / Lifts / Rafts / Crates) ─
  let jumpHeld = keyIsDown(32) || keyIsDown(UP_ARROW) || keyIsDown(87);
  p.jetpackFiring = false;
  if (hasJetpack && !p.onGround && jumpHeld && p.onWall === 0 && p.wallJumpLock === 0) {
    p.vy = max(p.vy - 0.72, -4.4);
    p.jetpackFiring = true;
    if (simFrame % 2 === 0) {
      this._spawnFx(p.x + (p.facingRight ? -9 : 9), p.y + 6, [255, 165, 45], 2, 1.4);
    }
  } else {
    p.vy = min(p.vy + 0.38, 8.8);
  }

  if (!p.onGround && p.onWall !== 0 && p.vy > 1.3) {
    p.vy = 1.3;
    if (simFrame % 6 === 0) this._spawnFx(p.x + p.onWall * hw, p.y, [255, 220, 140], 1, 1.1);
  }

  let prevBot = p.y + hh;
  p.y += p.vy;
  p.onGround          = false;
  p.standingLift      = null;
  p.standingRaft      = null;
  p.standingColorRaft = false;
  p.standingCrate     = null;

  let cLeft  = Math.floor((p.x - hw + 2) / ts);
  let cRight = Math.floor((p.x + hw - 2) / ts);

  if (p.vy >= 0) {
    // Check Lifts
    for (let lf of this.lifts) {
      let lTop = lf.y - lf.h / 2;
      if (p.x + hw > lf.x - lf.w / 2 && p.x - hw < lf.x + lf.w / 2 &&
          prevBot <= lTop + 9 + max(0, lf.dy) && p.y + hh >= lTop) {
        p.y            = lTop - hh;
        p.vy           = 0;
        p.onGround     = true;
        p.standingLift = lf;
        p.stompCombo   = 0;
        break;
      }
    }
    // Check Buoyant Rafts
    if (!p.onGround) {
      for (let rf of this.rafts) {
        let rTopY = rf.y - rf.h / 2;
        if (p.x + hw > rf.x - rf.w / 2 && p.x - hw < rf.x + rf.w / 2 &&
            prevBot <= rTopY + 9 + max(0, rf.dy) && p.y + hh >= rTopY) {
          p.y            = rTopY - hh;
          p.vy           = 0;
          p.onGround     = true;
          p.standingRaft = rf;
          p.stompCombo   = 0;
          break;
        }
      }
    }
    // Check Lv 9b Grand Color-Mixing Raft!
    if (!p.onGround && this.colorShaft) {
      let rf = this.colorShaft.raft;
      let rTopY = rf.y - rf.h / 2;
      if (p.x + hw > rf.x - rf.w / 2 && p.x - hw < rf.x + rf.w / 2 &&
          prevBot <= rTopY + 11 + max(0, rf.dy) && p.y + hh >= rTopY) {
        p.y                 = rTopY - hh;
        p.vy                = 0;
        p.onGround          = true;
        p.standingColorRaft = true;
        p.stompCombo        = 0;
      }
    }
    // Check Standing on Top of Crates!
    if (!p.onGround) {
      for (let cr of this.crates) {
        let crTop = cr.y - cr.h / 2;
        if (p.x + hw > cr.x - cr.w / 2 + 1 && p.x - hw < cr.x + cr.w / 2 - 1 &&
            prevBot <= crTop + 8 && p.y + hh >= crTop) {
          p.y             = crTop - hh;
          p.vy            = 0;
          p.onGround      = true;
          p.standingCrate = cr;
          p.stompCombo    = 0;
          break;
        }
      }
    }
    // Check Solid & One-Way Tiles
    if (!p.onGround) {
      let rB = Math.floor((p.y + hh) / ts);
      for (let c = cLeft; c <= cRight; c++) {
        let solid  = this._isSolidTile(c, rB);
        let oneway = (!solid && this._getTile(c, rB) === SSV_ONEWAY && prevBot <= rB * ts + 6 && !downHeld);
        if (solid || oneway) {
          p.y        = rB * ts - hh - 0.01;
          p.vy       = 0;
          p.onGround = true;
          p.onWall   = 0;
          p.stompCombo = 0;
          if (this._getTile(c, rB) !== SSV_ACID && this._getTile(c, rB - 1) !== SSV_ACID) {
            p.safeX = p.x;
            p.safeY = p.y;
          }
          break;
        }
      }
    }
  } else {
    let rT = Math.floor((p.y - hh) / ts);
    for (let c = cLeft; c <= cRight; c++) {
      if (this._isSolidTile(c, rT)) {
        p.y  = (rT + 1) * ts + hh + 0.01;
        p.vy = 0;
        break;
      }
    }
  }

  // ── 5. Update Physics Crates & Pressure Plates ─────────────────────────
  for (let cr of this.crates) {
    // Carry crate if resting on a Lift!
    for (let lf of this.lifts) {
      let lTop = lf.y - lf.h / 2;
      if (abs(cr.x - lf.x) < (lf.w / 2 + cr.w / 2 - 4) && abs((cr.y + cr.h / 2) - lTop) < 8) {
        cr.y += lf.dy;
      }
    }
    cr.vy = min(cr.vy + 0.42, 8.5);
    let cPrevBot = cr.y + cr.h / 2;
    cr.y += cr.vy;

    // Land on Lifts
    for (let lf of this.lifts) {
      let lTop = lf.y - lf.h / 2;
      if (cr.x + cr.w / 2 > lf.x - lf.w / 2 && cr.x - cr.w / 2 < lf.x + lf.w / 2 &&
          cPrevBot <= lTop + 9 && cr.y + cr.h / 2 >= lTop) {
        cr.y  = lTop - cr.h / 2;
        cr.vy = 0;
      }
    }
    // Land on Solid Floor Tiles
    let cc1 = Math.floor((cr.x - cr.w / 2 + 2) / ts);
    let cc2 = Math.floor((cr.x + cr.w / 2 - 2) / ts);
    let crB = Math.floor((cr.y + cr.h / 2) / ts);
    if (this._isSolidTile(cc1, crB) || this._isSolidTile(cc2, crB)) {
      if (cr.vy > 4) this._spawnFx(cr.x, crB * ts, [175, 165, 145], 8, 2.8);
      cr.y  = crB * ts - cr.h / 2 - 0.01;
      cr.vy = 0;
    }
  }

  for (let pl of this.plates) {
    let playerOn = (p.onGround && abs(p.x - pl.x) < (pl.w / 2 + hw) && abs((p.y + hh) - pl.y) < 8);
    let crateOn  = this.crates.some(cr => abs(cr.x - pl.x) < (pl.w / 2 + cr.w / 2) && abs((cr.y + cr.h / 2) - pl.y) < 8);
    let wasPressed = pl.pressed;
    pl.pressed = (playerOn || crateOn);
    if (pl.targetDoor) pl.targetDoor.open = pl.pressed;
    if (pl.targetLift) pl.targetLift.powered = pl.pressed;
    if (pl.pressed && !wasPressed) {
      this._spawnFx(pl.x, pl.y - 3, [180, 235, 195], 8, 2.2);
    }
  }

  // ── 6. Hazards: Sunken Acid, Tidal Surges & Blackthorne Searchlights ───
  if (p.invincibleTimer > 0) p.invincibleTimer--;
  if (p.digCooldown     > 0) p.digCooldown--;
  if (p.digAnimTimer    > 0) p.digAnimTimer--;

  let pc = Math.floor(p.x / ts);
  let pr = Math.floor((p.y + hh - 2) / ts);
  if (!p.standingCrate && this._getTile(pc, pr) === SSV_ACID) {
    this._damagePlayer(true);
    // If falling into a small pit during an active Beast chase, reset cleanly in front of the closed cage!
    if (this.chaseGator && (this.chaseGator.state === 'chase' || this.chaseGator.state === 'roar')) {
      this._resetBeastChase(false);
      p.x = this.chaseGator.respawnX;
      p.y = this.chaseGator.respawnY;
      p.vx = 0; p.vy = 0;
    }
  }
  for (let z of this.surgeZones) {
    if (pc >= z.c1 && pc <= z.c2 && !p.standingCrate) {
      if (p.y + hh - 2 >= this._getSurgeWaterY(z)) {
        this._damagePlayer(true);
        break;
      }
    }
  }

  // Searchlight Sentinels (completely ignore Mole Rat when tucked in a Shadow Niche!)
  for (let sn of this.sentinels) {
    sn.x += sn.dir * sn.speed;
    if (sn.x <= sn.minX) { sn.x = sn.minX; sn.dir =  1; }
    if (sn.x >= sn.maxX) { sn.x = sn.maxX; sn.dir = -1; }
    if (sn.alertFlash > 0) sn.alertFlash--;

    if (!p.hiddenInShadow && p.y > sn.y && p.y < sn.floorY + 6 && abs(p.x - sn.x) < 18) {
      sn.alertFlash = 25;
      this._damagePlayer(false);
    }
  }

  // ── 7. Valves, Doors, Coins, Key, Exit & Enemies ───────────────────────
  for (let v of this.valves) {
    if (v.flipped && v.spinAngle < TWO_PI) v.spinAngle = min(TWO_PI, v.spinAngle + 0.14);
  }
  for (let d of this.doors) {
    let target = d.open ? 1 : 0;
    d.openAnim = lerp(d.openAnim, target, 0.14);
  }
  if (this.pingTarget) {
    this.pingTarget.timer--;
    if (this.pingTarget.timer <= 0) this.pingTarget = null;
  }

  for (let c of this.coins) {
    if (!c.collected && dist(p.x, p.y, c.x, c.y) < 18) {
      c.collected = true;
      coins++;
      score += 25;
      if (typeof JungleSFX !== 'undefined') JungleSFX.coinPickup();
      this._spawnFx(c.x, c.y, [255, 225, 65], 6, 2.4);
      this._spawnPopup(c.x, c.y - 10, '+1', [255, 225, 65], 11);
    }
  }

  if (this.keyObj && !this.keyObj.collected && dist(p.x, p.y, this.keyObj.x, this.keyObj.y) < 22) {
    this.keyObj.collected = true;
    hasKey = true;
    this._spawnFx(this.keyObj.x, this.keyObj.y, [255, 220, 45], 16, 3.8);
    this._spawnPopup(this.keyObj.x, this.keyObj.y - 18, 'SEWER KEY ACQUIRED!', [255, 225, 70], 14);
  }

  // Freed Baby Mole Rat Companion joins the player!
  if (this.babyHeartTimer > 0) this.babyHeartTimer--;
  if (this.babyRescue && !this.babyRescue.rescued && dist(p.x, p.y, this.babyRescue.x, this.babyRescue.y) < 28) {
    this.babyRescue.rescued = true;
    babyMoleRat = (babyMoleRat === true ? 1 : (babyMoleRat || 0)) + 1;
    this.babyHeartTimer = 210;
    score += 150;
    if (typeof JungleSFX !== 'undefined') JungleSFX.coinPickup();
    this._spawnFx(this.babyRescue.x, this.babyRescue.y, [255, 185, 215], 18, 3.6);
    this._spawnPopup(this.babyRescue.x, this.babyRescue.y - 22, 'BABY MOLE RAT JOINED YOU! ♥', [255, 190, 220], 14);
  }

  if (this.exitObj && dist(p.x, p.y, this.exitObj.x, this.exitObj.y) < 28) {
    if (hasKey) {
      finalTime = int((millis() - startTime) / 1000);
      timeBonus = 0;
      score    += 600;
      gameState = 'levelComplete';
      return;
    } else if (simFrame % 45 === 0) {
      this._spawnPopup(this.exitObj.x, this.exitObj.y - 24, 'SEALED — FIND THE SEWER KEY', [255, 115, 95], 12);
    }
  }

  // Secret Extra Heart pickups (capped at MAX_HEARTS = 7!)
  for (let hp of this.heartPickups) {
    if (!hp.collected && dist(p.x, p.y, hp.x, hp.y) < 22) {
      hp.collected = true;
      if (bonusHeartsEarned < 4) {
        bonusHeartsEarned++;
        lives = min(lives + 1, 7);
        this._spawnPopup(hp.x, hp.y - 18, '+1 EXTRA HEART! (' + (3 + bonusHeartsEarned) + '/7)', [255, 95, 125], 14);
      } else {
        lives = min(lives + 1, 3 + bonusHeartsEarned);
        score += 250;
        this._spawnPopup(hp.x, hp.y - 18, 'MAX HEARTS! +250', [255, 130, 155], 13);
      }
      if (typeof JungleSFX !== 'undefined') JungleSFX.coinPickup();
      this._spawnFx(hp.x, hp.y, [255, 85, 120], 18, 3.8);
    }
  }

  // SewerRats (trapped rats respect dirt walls & gravity until freed!)
  for (let r of this.rats) {
    if (r.dead) continue;
    let nx = r.x + r.dir * r.vx;
    if (r.trapped) {
      // Gravity so freed rat drops onto newly dug floor below
      r.vy = min((r.vy || 0) + 0.35, 7.5);
      let ny = r.y + r.vy;
      let footR = Math.floor((ny + r.h / 2) / ts);
      let midC  = Math.floor(r.x / ts);
      if (this._isSolidTile(midC, footR)) {
        r.y = footR * ts - r.h / 2;
        r.vy = 0;
      } else {
        r.y = ny;
      }
      // Turn around if hitting any solid wall or dirt tile
      let frontC = Math.floor((nx + r.dir * (r.w / 2 + 2)) / ts);
      let bodyR  = Math.floor(r.y / ts);
      if (this._isSolidTile(frontC, bodyR)) {
        r.dir = -r.dir;
      } else {
        r.x = nx;
      }
    } else {
      r.x = nx;
    }
    if (r.x <= r.minX) { r.x = r.minX; r.dir =  1; }
    if (r.x >= r.maxX) { r.x = r.maxX; r.dir = -1; }

    if (!p.hiddenInShadow && abs(p.x - r.x) < (hw + r.w / 2 - 2) && abs(p.y - r.y) < (hh + r.h / 2 - 1)) {
      if (p.vy > 0 && p.y < r.y - 2) {
        r.dead = true;
        p.vy   = -6.5;
        this._spawnFx(r.x, r.y, [255, 210, 70], 9, 3.0);
        this._awardStomp(r.x, r.y, 100);
      } else if (hasHedgehogSuit && p.vy < 0 && p.y > r.y) {
        r.dead = true;
        p.vy   = 1.8;
        this._spawnFx(r.x, r.y, [225, 175, 105], 10, 3.2);
        this._awardStomp(r.x, r.y, 100);
      } else {
        this._damagePlayer(false);
      }
    }
  }

  // Periodic Green Toxic Fume Vents (wait until fume disappears before passing!)
  for (let fv of this.fumeVents) {
    let t = (simFrame + fv.phase) % fv.cycleLen;
    let dormantDur = fv.cycleLen - fv.telegraphDur - fv.activeDur;
    if (t < dormantDur) {
      fv.state = 'dormant';
      fv.intensity = max(0, fv.intensity - 0.12);
    } else if (t < dormantDur + fv.telegraphDur) {
      fv.state = 'telegraph';
      fv.intensity = lerp(fv.intensity, 0.22, 0.15);
    } else {
      fv.state = 'active';
      fv.intensity = min(1.0, fv.intensity + 0.18);
    }
    if (fv.state === 'active' && fv.intensity > 0.55 && !p.hiddenInShadow) {
      let topY = fv.floorY - fv.heightPx * fv.intensity;
      if (abs(p.x - fv.x) < (hw + 9) && (p.y + hh) > topY && (p.y - hh) < fv.floorY) {
        this._damagePlayer(false);
        p.vx = (p.x < fv.x) ? -3.8 : 3.8;
        p.vy = -4.2;
      }
    }
  }

  // Bandit Raccoons (patrol back & forth, scratch periodically; 2 head stomps free Baby Mole Rat!)
  for (let rc of this.raccoons) {
    if (rc.dead) continue;
    if (rc.hurtTimer > 0) rc.hurtTimer--;
    let rageMul = (rc.hp === 1) ? 1.25 : 1.0;

    if (rc.state === 'patrol') {
      rc.x += rc.dir * rc.vx * rageMul;
      if (rc.x <= rc.minX) { rc.x = rc.minX; rc.dir =  1; }
      if (rc.x >= rc.maxX) { rc.x = rc.maxX; rc.dir = -1; }
      rc.stateTimer--;
      let playerAhead = (!p.hiddenInShadow && abs(p.y - rc.y) < 34 && (p.x - rc.x) * rc.dir > 6 && (p.x - rc.x) * rc.dir < 54);
      if (rc.stateTimer <= 0 || (playerAhead && rc.stateTimer < 75)) {
        rc.state = 'windup';
        rc.stateTimer = 20;
      }
    } else if (rc.state === 'windup') {
      rc.stateTimer--;
      if (rc.stateTimer <= 0) {
        rc.state = 'scratch';
        rc.stateTimer = 18;
        if (typeof JungleSFX !== 'undefined' && JungleSFX.snakeHissBite) JungleSFX.snakeHissBite();
      }
    } else if (rc.state === 'scratch') {
      rc.stateTimer--;
      if (rc.stateTimer <= 0) {
        rc.state = 'patrol';
        rc.stateTimer = int(random(85, 130));
      }
    }

    // Player collision: Head stomp (2 hits!) vs side/scratch hit
    let dx = p.x - rc.x, dy = p.y - rc.y;
    let bodyHit = (!p.hiddenInShadow && abs(dx) < (hw + rc.w * 0.45) && abs(dy) < (hh + rc.h * 0.45));
    let scratchHit = (!p.hiddenInShadow && rc.state === 'scratch' &&
                      dx * rc.dir > 6 && dx * rc.dir < 34 && abs(dy) < 18);

    if (bodyHit && p.vy > 0 && p.y < rc.y - 4 && rc.hurtTimer === 0) {
      rc.hp--;
      rc.hurtTimer = 28;
      p.vy = -7.2;
      if (rc.hp > 0) {
        this._spawnFx(rc.x, rc.y - 10, [255, 225, 110], 10, 3.2);
        if (typeof JungleSFX !== 'undefined' && JungleSFX.tailStomp) JungleSFX.tailStomp(1);
        this._spawnPopup(rc.x, rc.y - 24, 'RACCOON HIT! (1/2)', [255, 220, 95], 13);
      } else {
        rc.dead = true;
        score += 250;
        babyMoleRat = (babyMoleRat === true ? 1 : (babyMoleRat || 0)) + 1;
        this.babyHeartTimer = 210;
        this._spawnFx(rc.x, rc.y, [255, 185, 215], 20, 4.0);
        if (typeof JungleSFX !== 'undefined') JungleSFX.coinPickup();
        this._spawnPopup(rc.x, rc.y - 26, 'BABY MOLE RAT FREED! ♥', [255, 180, 215], 14);
      }
    } else if ((bodyHit || scratchHit) && rc.hurtTimer === 0) {
      this._damagePlayer(false);
    }
  }

  // Horizontal-Corridor Spiders (with silk-twitch telegraph; vulnerable to Hedgehog Suit!)
  let spdMul = getDifficultyCfg().speedMul;
  for (let s of this.spiders) {
    if (s.dead) continue;
    if (s.state === 'pause') {
      s.timer--;
      if (s.timer <= 0) { s.state = 'twitch'; s.timer = 22; }
    } else if (s.state === 'twitch') {
      s.timer--;
      if (s.timer <= 0) { s.state = 'falling'; s.vy = 0.4; }
    } else if (s.state === 'falling') {
      s.vy = min(s.vy + 0.28 * spdMul, 4.0 * spdMul);
      s.threadLen += s.vy;
      if (s.threadLen >= s.maxThread) { s.threadLen = s.maxThread; s.state = 'climbing'; }
    } else if (s.state === 'climbing') {
      s.threadLen -= 1.15 * spdMul;
      if (s.threadLen <= 0) { s.threadLen = 0; s.state = 'pause'; s.timer = int(random(30, 60)); }
    }
    s.y = s.anchorY + 9 + s.threadLen;

    if (!p.hiddenInShadow && dist(p.x, p.y, s.x, s.y) < (hw + 10)) {
      if (hasHedgehogSuit && p.vy < 0 && p.y > s.y) {
        s.dead = true;
        p.vy   = 1.8;
        this._spawnFx(s.x, s.y, [225, 175, 105], 12, 3.6);
        this._awardStomp(s.x, s.y, 150);
      } else {
        this._damagePlayer(false);
      }
    }
  }

  // Sunken-Basin SewerGators
  for (let g of this.gators) {
    let nearOverhead = (p.x >= g.minX - 24 && p.x <= g.maxX + 24 && p.y < g.baseY && g.baseY - p.y < 115);
    if (g.state === 'swim') {
      g.y  = lerp(g.y, g.baseY, 0.14);
      g.x += g.dir * 1.15 * spdMul;
      if (g.x <= g.minX) { g.x = g.minX; g.dir =  1; }
      if (g.x >= g.maxX) { g.x = g.maxX; g.dir = -1; }
      if (nearOverhead && abs(p.x - g.x) < 78) {
        g.state = 'telegraph';
        g.timer = 26;
        g.dir   = (p.x >= g.x) ? 1 : -1;
      }
    } else if (g.state === 'telegraph') {
      g.timer--;
      if (g.timer <= 0) {
        g.state   = 'lunge';
        g.vy      = -7.4;
        g.lungeVx = g.dir * 2.4 * spdMul;
      }
    } else if (g.state === 'lunge') {
      g.x  = constrain(g.x + g.lungeVx, g.minX, g.maxX);
      g.vy += 0.36;
      g.y  += g.vy;
      if (g.y >= g.baseY) {
        g.y = g.baseY; g.vy = 0; g.state = 'recover'; g.timer = 45;
      }
    } else if (g.state === 'recover') {
      g.timer--;
      if (g.timer <= 0) g.state = 'swim';
    }
    if (abs(p.x - g.x) < (hw + g.w * 0.38) && abs(p.y - g.y) < (hh + g.h * 0.42)) {
      this._damagePlayer(true);
    }
  }

  // Giant Sleeping Alligator Head (bottom-left ambush -> wakes -> lunges & eats -> restarts level!)
  for (let gg of this.giantGators) {
    let dxFront = (p.x - gg.baseX) * gg.dir;
    let sameFloor = abs(p.y - gg.y) < 58;

    if (gg.state === 'sleep') {
      gg.x = lerp(gg.x, gg.baseX, 0.1);
      gg.jawAnim = lerp(gg.jawAnim, 0, 0.12);
      if (sameFloor && dxFront > -20 && dxFront < gg.wakeDist) {
        gg.state = 'awake';
        if (typeof JungleSFX !== 'undefined') JungleSFX.snakeHissBite();
      }
    } else if (gg.state === 'awake') {
      gg.jawAnim = lerp(gg.jawAnim, 0.32, 0.15);
      if (!sameFloor || dxFront > gg.wakeDist + 45) {
        gg.state = 'sleep';
      } else if (dxFront > -20 && dxFront < gg.lungeDist) {
        gg.state = 'lunge';
        gg.jawAnim = 1.0;
        if (typeof JungleSFX !== 'undefined') JungleSFX.tailStomp(2);
      }
    } else if (gg.state === 'lunge') {
      gg.x += gg.dir * 11.5;
      gg.jawAnim = 1.0;
      // Eats the mole rat on contact -> waits 2 full seconds (120 frames) before showing overlay, then restarts!
      if ((gg.dir > 0 && gg.x + 36 >= p.x) || (gg.dir < 0 && gg.x - 36 <= p.x) || abs(gg.x - gg.baseX) > 220) {
        gg.state      = 'eaten';
        gg.eatenTimer = 200; // 120 frames (2.0s) dramatic chomp + 80 frames overlay before Level 7 restart
        gg.jawAnim    = 0.85;
        return;
      }
    }
  }

  // Lv 9 & 9b: Beast chase, Mind Leeches, Jaw Traps, Levers, Organ Pipes & Color-Raft Shaft Plants
  this._updateLv9Extras();
  if (this.colorShaft && typeof this._updateLv9bPostPlayer === 'function') this._updateLv9bPostPlayer();
  if (this.chaseGator && this.chaseGator.state === 'caught') return;

  // ── 8. Fog, Smooth Camera, FX & Game Over ──────────────────────────────
  this._revealFog(p.x, p.y, 11);
  let tCamX = constrain(p.x - width / 2, 0, max(0, this.worldW - width));
  let tCamY = constrain(p.y - (height + 40) / 2, 0, max(0, this.worldH - height));
  this.camX = lerp(this.camX, tCamX, 0.14);
  this.camY = lerp(this.camY, tCamY, 0.14);

  for (let i = this.particles.length - 1; i >= 0; i--) {
    let pt = this.particles[i];
    pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.11; pt.life--;
    if (pt.life <= 0) this.particles.splice(i, 1);
  }
  for (let i = this.popups.length - 1; i >= 0; i--) {
    let pp = this.popups[i];
    pp.y -= 0.75; pp.life--;
    if (pp.life <= 0) this.popups.splice(i, 1);
  }

  if (lives <= 0) {
    lives     = 0;
    finalTime = int((millis() - startTime) / 1000);
    gameState = 'gameOver';
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('smr_highscore', str(highScore));
      newHighScoreSet = true;
    }
  }
};

SewerSideviewStage.prototype._moveCrateX = function (cr, dx) {
  let ts = this.tileSize;
  let nx = cr.x + dx;
  let cEdge = (dx > 0) ? Math.floor((nx + cr.w / 2) / ts) : Math.floor((nx - cr.w / 2) / ts);
  let rT = Math.floor((cr.y - cr.h / 2 + 2) / ts);
  let rB = Math.floor((cr.y + cr.h / 2 - 2) / ts);
  if (!this._isSolidTile(cEdge, rT) && !this._isSolidTile(cEdge, rB)) {
    cr.x = nx;
  }
};

// ══════════════════════════════════════════════════════════════════
//  ATMOSPHERIC LIMBO × BLACKTHORNE RENDERER
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype.show = function () {
  let ts = this.tileSize;
  background(5, 8, 10);

  push();
  translate(-Math.round(this.camX), -Math.round(this.camY));

  let c0 = max(0, Math.floor(this.camX / ts) - 1);
  let c1 = min(this.cols - 1, Math.ceil((this.camX + width) / ts) + 1);
  let r0 = max(0, Math.floor(this.camY / ts) - 1);
  let r1 = min(this.rows - 1, Math.ceil((this.camY + height) / ts) + 1);

  // 1. Tiles & Atmospheric Brick/Pipe Architecture
  noStroke();
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      let x = c * ts, y = r * ts;
      if (!this.explored[r][c]) {
        fill(3, 5, 7);
        rect(x, y, ts + 1, ts + 1);
        continue;
      }
      let t = this.grid[r][c];
      if (t === SSV_EMPTY || t === SSV_BRIDGE) {
        fill(((c + r) % 2 === 0) ? color(17, 25, 26) : color(14, 21, 22));
        rect(x, y, ts, ts);
        if ((c % 6 === 0) && (r % 4 === 0)) {
          fill(23, 34, 34);
          rect(x + 3, y + 5, ts - 6, 6, 1);
        }
      } else if (t === SSV_BRICK) {
        fill(38, 48, 46);
        rect(x, y, ts, ts);
        fill(48, 60, 56);
        rect(x + 1, y + 1, ts - 2, ts / 2 - 2);
        rect(x + 1, y + ts / 2 + 1, ts / 2 - 2, ts / 2 - 2);
        rect(x + ts / 2 + 1, y + ts / 2 + 1, ts / 2 - 2, ts / 2 - 2);
        if (r > 0 && this.grid[r - 1][c] === SSV_EMPTY) {
          fill(52, 118, 68, 175);
          rect(x, y, ts, 3);
        }
      } else if (t === SSV_PIPE) {
        fill(50, 64, 72);
        rect(x, y, ts, ts);
        fill(74, 92, 104);
        rect(x, y + 3, ts, 5);
        fill(32, 42, 48);
        rect(x, y + ts - 4, ts, 4);
      } else if (t === SSV_DIRT) {
        fill(96, 70, 44);
        rect(x, y, ts, ts);
        fill(124, 90, 58);
        rect(x + 2, y + 2, 8, 7, 1);
        rect(x + 12, y + 11, 9, 8, 1);
        stroke(46, 30, 16);
        strokeWeight(1.3);
        line(x + 3, y + 6, x + 13, y + 13);
        line(x + 13, y + 13, x + 21, y + 9);
        noStroke();
      } else if (t === SSV_ACID) {
        // Sunken glowing acid inside recessed trench!
        fill(28, 128, 48);
        rect(x, y, ts, ts);
        if (r > 0 && this.grid[r - 1][c] !== SSV_ACID) {
          fill(115, 255, 95, 200);
          rect(x, y, ts, 4);
          let bub = sin(frameCount * 0.14 + c * 1.3) * 2;
          ellipse(x + 8, y + 6 + bub, 4.5, 4.5);
          ellipse(x + 18, y + 11 - bub, 3.5, 3.5);
        }
      } else if (t === SSV_ONEWAY) {
        fill(15, 22, 24);
        rect(x, y, ts, ts);
        fill(88, 110, 120);
        rect(x, y, ts, 5, 1);
      }
    }
  }

  // 2. Volumetric Light Shafts & Mysterious Wall Glyphs
  noStroke();
  for (let lb of this.lightBeams) {
    let lc = Math.floor(lb.x / ts), lr = Math.floor(lb.y1 / ts);
    if (!this.explored[lr] || !this.explored[lr][lc]) continue;
    fill(170, 225, 215, 18);
    quad(lb.x - 16, lb.y1, lb.x + 16, lb.y1, lb.x + 48, lb.y2, lb.x - 8, lb.y2);
    fill(210, 250, 235, 110);
    ellipse(lb.x + 14 + sin(frameCount * 0.03) * 8, lerp(lb.y1, lb.y2, (frameCount * 0.004) % 1), 3, 3);
  }

  for (let gl of this.glyphs) {
    let gc = Math.floor(gl.x / ts), gr = Math.floor(gl.y / ts);
    if (!this.explored[gr] || !this.explored[gr][gc]) continue;
    textAlign(CENTER, BOTTOM);
    fill(120, 220, 175, 185);
    textStyle(BOLD);
    textSize(10);
    text(gl.text, gl.x, gl.y - 10);
    if (gl.sub) {
      fill(155, 195, 185, 150);
      textStyle(NORMAL);
      textSize(8.5);
      text(gl.sub, gl.x, gl.y + 1);
    }
    textStyle(NORMAL);
  }

  // 3. Blackthorne Dark Wall Shadow Niches
  for (let n of this.niches) {
    let nc = Math.floor(n.x / ts), nr = Math.floor((n.y - 12) / ts);
    if (!this.explored[nr] || !this.explored[nr][nc]) continue;
    fill(5, 7, 10);
    stroke(42, 58, 62);
    strokeWeight(1.5);
    rect(n.x - n.w / 2, n.y - n.h, n.w, n.h, 12, 12, 0, 0);
    noStroke();
    // Subtle stealth chevron cue
    fill(95, 165, 155, 130);
    textAlign(CENTER, BOTTOM);
    textSize(8.5);
    text('[S]', n.x, n.y - n.h - 3);
  }

  // 4. Floodable Water Cisterns & Buoyant Timber Rafts
  for (let pool of this.waterPools) {
    if (pool.bottomY > pool.curY + 2) {
      fill(32, 95, 138, 155);
      rect(pool.x1, pool.curY, pool.w, pool.bottomY - pool.curY);
      fill(120, 210, 250, 195);
      rect(pool.x1, pool.curY, pool.w, 3);
    }
  }
  for (let rf of this.rafts) {
    push();
    translate(rf.x, rf.y);
    fill(118, 78, 42);
    stroke(58, 36, 18);
    strokeWeight(1.5);
    rect(-rf.w / 2, -rf.h / 2, rf.w, rf.h, 3);
    line(-rf.w / 6, -rf.h / 2, -rf.w / 6, rf.h / 2);
    line( rf.w / 6, -rf.h / 2,  rf.w / 6, rf.h / 2);
    noStroke();
    pop();
  }

  // 5. Chain-Hoist Vertical Elevators (with taut ceiling chains!)
  for (let lf of this.lifts) {
    let lc = Math.floor(lf.x / ts), lr = Math.floor(lf.y / ts);
    if (!this.explored[lr] || !this.explored[lr][lc]) {
      // Still draw if endpoints are explored
      if (!this.explored[Math.floor(lf.minY / ts)][lc] && !this.explored[Math.floor(lf.maxY / ts)][lc]) continue;
    }
    stroke(72, 86, 94, 210);
    strokeWeight(2);
    line(lf.x - lf.w * 0.34, lf.ceilingY, lf.x - lf.w * 0.34, lf.y - lf.h / 2);
    line(lf.x + lf.w * 0.34, lf.ceilingY, lf.x + lf.w * 0.34, lf.y - lf.h / 2);
    noStroke();
    fill(lf.powered ? color(88, 108, 118) : color(52, 58, 64));
    rect(lf.x - lf.w / 2, lf.y - lf.h / 2, lf.w, lf.h, 2);
    fill(lf.powered ? color(130, 235, 175) : color(215, 75, 65));
    ellipse(lf.x, lf.y, 5, 5);
  }

  // 6. Pressure Plates, Heavy Iron Crates, Doors & Valves
  for (let pl of this.plates) {
    let pc = Math.floor(pl.x / ts), pr = Math.floor((pl.y - 6) / ts);
    if (!this.explored[pr] || !this.explored[pr][pc]) continue;
    fill(pl.pressed ? color(85, 235, 145) : color(195, 140, 65));
    rect(pl.x - pl.w / 2, pl.y - (pl.pressed ? 2 : 5), pl.w, pl.pressed ? 2 : 5, 2);
  }

  for (let cr of this.crates) {
    let cc = Math.floor(cr.x / ts), crR = Math.floor(cr.y / ts);
    if (!this.explored[crR] || !this.explored[crR][cc]) continue;
    push();
    translate(cr.x, cr.y);
    // Chunky brown wooden crate with diagonal cross-bracing
    fill(138, 86, 42);
    stroke(68, 38, 16);
    strokeWeight(2);
    rect(-cr.w / 2, -cr.h / 2, cr.w, cr.h, 3);
    noStroke();
    fill(168, 110, 56);
    rect(-cr.w / 2 + 3, -cr.h / 2 + 3, cr.w - 6, 5, 1);
    stroke(76, 44, 18);
    strokeWeight(1.8);
    line(-cr.w / 2 + 3, -cr.h / 2 + 3, cr.w / 2 - 3, cr.h / 2 - 3);
    line( cr.w / 2 - 3, -cr.h / 2 + 3, -cr.w / 2 + 3, cr.h / 2 - 3);
    noStroke();
    pop();
  }

  for (let d of this.doors) {
    let vc = SSV_VALVE_COLORS[d.color] || SSV_VALVE_COLORS.IRON;
    let dx = d.col * ts;
    let hTotal = (d.rBot - d.rTop + 1) * ts;
    let drawH  = hTotal * (1 - d.openAnim);
    if (drawH > 2) {
      fill(44, 52, 58);
      rect(dx + 2, d.rTop * ts, ts - 4, drawH, 2);
      fill(vc.fill[0], vc.fill[1], vc.fill[2]);
      rect(dx + 6, d.rTop * ts + 3, ts - 12, max(0, drawH - 6), 1);
    }
  }

  for (let v of this.valves) {
    if (!this.explored[v.row] || !this.explored[v.row][v.col]) continue;
    let vc = SSV_VALVE_COLORS[v.color] || SSV_VALVE_COLORS.RED;
    // Wordless carved wall pictogram above Chime Valves (Baby / Adult / Elder with Stick)
    if (v.pictogram) {
      this._drawAgePictogram(v.x, v.y - 44, v.pictogram, v.flipped);
    }
    push();
    translate(v.x, v.y);
    if (!v.flipped) {
      let pulse = (sin(frameCount * 0.12) + 1) * 0.5;
      fill(vc.glow[0], vc.glow[1], vc.glow[2], int(38 + pulse * 50));
      ellipse(0, 0, 28 + pulse * 5, 28 + pulse * 5);
    }
    rotate(v.spinAngle);
    stroke(vc.fill[0], vc.fill[1], vc.fill[2]);
    strokeWeight(3);
    noFill();
    ellipse(0, 0, 16, 16);
    line(-8, 0, 8, 0);
    line(0, -8, 0, 8);
    noStroke();
    pop();
  }

  // 7. Recessed Tidal Acid Surges (Lv 9)
  for (let z of this.surgeZones) {
    let wy = this._getSurgeWaterY(z);
    let x1 = z.c1 * ts, w = (z.c2 - z.c1 + 1) * ts;
    let botY = (z.baseRow + 2) * ts;
    if (botY > wy) {
      fill(40, 178, 58, 155);
      rect(x1, wy, w, botY - wy);
      fill(145, 255, 110, 215);
      rect(x1, wy, w, 4);
    }
  }

  // 7b. Periodic Green Toxic Fume Vents (drawn before enemies & player!)
  for (let fv of this.fumeVents) {
    let fc = Math.floor(fv.x / ts), fr = Math.floor((fv.floorY - 6) / ts);
    if (!this.explored[fr] || !this.explored[fr][fc]) continue;
    push();
    translate(fv.x, fv.floorY);
    // Cast-iron floor grate with bright green hazard trim
    fill(42, 52, 56);
    stroke(95, 210, 110);
    strokeWeight(1.2);
    rect(-12, -5, 24, 5, 1);
    noStroke();
    fill(18, 28, 24);
    for (let sx = -8; sx <= 6; sx += 5) rect(sx, -4, 3, 4);

    // Telegraph warning wisps before eruption
    if (fv.state === 'telegraph') {
      for (let i = 0; i < 4; i++) {
        let rise = ((frameCount * 1.4 + i * 7) % 20);
        let sway = sin(frameCount * 0.25 + i * 1.7) * 5;
        fill(105, 255, 115, map(rise, 0, 20, 210, 35));
        ellipse(sway, -6 - rise, 7, 7);
      }
    }

    // Active tall billowing green toxic fume jet (cannot be passed!)
    if (fv.intensity > 0.25) {
      let curH = fv.heightPx * fv.intensity;
      // Outer toxic fume plume
      fill(42, 205, 72, 165);
      rect(-9, -curH, 18, curH - 4, 8, 8, 2, 2);
      // Brighter inner toxic core
      fill(135, 255, 118, 205);
      rect(-4.5, -curH + 6, 9, max(4, curH - 10), 4);
      // Billowing rising fume clouds
      for (let i = 0; i < 6; i++) {
        let frac = ((frameCount * 0.045 + i / 6) % 1);
        let py   = -6 - frac * (curH - 4);
        let px   = sin(frameCount * 0.16 + i * 2.1) * 5.5;
        let sz   = lerp(9, 17, frac);
        fill(82, 245, 98, map(frac, 0, 1, 215, 70));
        ellipse(px, py, sz, sz * 0.85);
      }
      // Crisp bright cap at top of plume
      fill(175, 255, 155, 190);
      ellipse(sin(frameCount * 0.2) * 3, -curH, 16, 10);
    }
    pop();
  }

  // 8. Coins, Key & Exit Hatch
  for (let c of this.coins) {
    if (c.collected) continue;
    let cc = Math.floor(c.x / ts), rr = Math.floor(c.y / ts);
    if (!this.explored[rr] || !this.explored[rr][cc]) continue;
    push();
    translate(c.x, c.y + sin(frameCount * 0.08 + c.phase) * 2.2);
    scale(0.62);
    drawCoinShape(frameCount * 0.07 + c.phase);
    pop();
  }

  if (this.keyObj && !this.keyObj.collected) {
    let kc = Math.floor(this.keyObj.x / ts), kr = Math.floor(this.keyObj.y / ts);
    if (this.explored[kr] && this.explored[kr][kc]) {
      push();
      translate(this.keyObj.x, this.keyObj.y + sin(frameCount * 0.08) * 3);
      fill(255, 220, 40, 75);
      ellipse(0, 0, 30, 30);
      scale(0.68);
      drawKeyShape();
      pop();
    }
  }

  if (this.exitObj) {
    let ec = Math.floor(this.exitObj.x / ts), er = Math.floor(this.exitObj.y / ts);
    if (this.explored[er] && this.explored[er][ec]) {
      push();
      translate(this.exitObj.x, this.exitObj.y);
      let unlocked = hasKey;
      fill(unlocked ? color(40, 185, 95, 85) : color(180, 60, 50, 55));
      ellipse(0, 0, 52, 52);
      fill(52, 66, 72);
      stroke(unlocked ? color(95, 245, 130) : color(220, 90, 75));
      strokeWeight(2);
      rect(-this.exitObj.w / 2, -this.exitObj.h / 2, this.exitObj.w, this.exitObj.h, 5);
      noStroke();
      fill(unlocked ? color(145, 255, 165) : color(255, 175, 155));
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      textSize(8.5);
      text(this.exitObj.isFloorHatch ? 'ABYSS' : 'EXIT', 0, 0);
      textStyle(NORMAL);
      pop();
    }
  }

  // 9. Enemies: Rats, Corridor Spiders, Sunken-Basin Gators & Sweeping Searchlight Sentinels!
  //    (All given crisp rim-highlights & luminous eyes so they stand out clearly in the sewer gloom!)
  for (let s of this.spiders) {
    if (s.dead) continue;
    let sc = Math.floor(s.x / ts), sr = Math.floor(s.y / ts);
    if (!this.explored[sr] || !this.explored[sr][sc]) continue;
    let twitchX = (s.state === 'twitch') ? sin(frameCount * 1.8) * 3 : 0;
    stroke(235, 248, 255, 235);
    strokeWeight(1.8);
    line(s.x, s.anchorY, s.x + twitchX, s.y - 6);
    noStroke();
    push();
    translate(s.x + twitchX, s.y);
    // Subtle luminous halo so hanging spiders are always clearly readable
    fill(215, 135, 255, 62);
    ellipse(0, 0, 32, 26);
    scale(0.72);
    drawSpider(28, 24);
    // Bright carapace sheen & glowing crimson eyes
    noStroke();
    fill(185, 175, 210, 145);
    ellipse(0, -3, 14, 9);
    fill(255, 70, 70);
    ellipse(-5, 3, 5, 5);
    ellipse( 5, 3, 5, 5);
    fill(255, 235, 235);
    ellipse(-5.5, 2, 2, 2);
    ellipse( 4.5, 2, 2, 2);
    pop();
  }

  for (let r of this.rats) {
    if (r.dead) continue;
    let rc = Math.floor(r.x / ts), rr = Math.floor(r.y / ts);
    if (!this.explored[rr] || !this.explored[rr][rc]) continue;
    push();
    translate(r.x, r.y);
    if (r.dir < 0) scale(-1, 1); // drawn facing right cleanly at 1:1 sharpness!
    let step = sin(frameCount * 0.28 + r.phase) * 2.2;
    // Long scaly brownish-pink rat tail
    noFill();
    stroke(162, 112, 92);
    strokeWeight(1.8);
    bezier(-10, 1, -16, 0, -19, -5, -15, -7);
    // Sharp animated little dark-brown paws
    stroke(58, 36, 20);
    strokeWeight(1.6);
    line(-5, 5, -5 + step, 7.5);
    line( 4, 5,  4 - step, 7.5);
    // Crisp outlined rich chestnut-brown sewer rat body & pointed snout
    stroke(42, 24, 12);
    strokeWeight(1.4);
    fill(134, 86, 48);
    ellipse(-1, 1, 21, 11.5);
    ellipse( 8.5, 0.2, 11.5, 8.2);
    noStroke();
    // Warm lighter brown fur highlight along back
    fill(168, 114, 68);
    ellipse(-1, -1.8, 13.5, 4.5);
    // Rounded brown ears with warm tan inner ear
    stroke(42, 24, 12);
    strokeWeight(1.1);
    fill(118, 72, 38);
    ellipse( 5, -4.8, 5.4, 5.4);
    ellipse( 8.8, -4.4, 4.4, 4.4);
    noStroke();
    fill(188, 132, 96);
    ellipse( 5, -4.8, 2.8, 2.8);
    // Bright glowing red rat eye with crisp white glint & dark-pink twitching nose
    fill(255, 34, 34);
    ellipse(10.8, -1, 3.6, 3.6);
    fill(255, 220, 220);
    ellipse(11.4, -1.6, 1.3, 1.3);
    fill(195, 115, 115);
    ellipse(14.2, 0.6, 3, 2.4);
    pop();
  }

  // Bandit Raccoons (carrying a captured Baby Mole Rat in a small back-cage!)
  for (let rc of this.raccoons) {
    if (rc.dead) continue;
    let rcc = Math.floor(rc.x / ts), rcr = Math.floor(rc.y / ts);
    if (!this.explored[rcr] || !this.explored[rcr][rcc]) continue;
    if (rc.hurtTimer > 0 && frameCount % 4 < 2) continue;
    push();
    translate(rc.x, rc.y);
    if (rc.dir < 0) scale(-1, 1);
    let stride = (rc.state === 'patrol') ? sin(frameCount * 0.22 + rc.phase) * 3 : 0;

    // Ringed bushy raccoon tail
    noStroke();
    fill(158, 164, 172);
    ellipse(-16, 4, 15, 8);
    fill(32, 36, 42);
    rect(-21, 1, 3, 6, 1);
    rect(-15, 1, 3, 6, 1);

    // Small iron cage strapped to raccoon's back holding the captured Baby Mole Rat!
    fill(30, 38, 44, 210);
    stroke(175, 188, 196);
    strokeWeight(1.3);
    rect(-15, -18, 14, 13, 2);
    noStroke();
    // Tiny pink Baby Mole Rat peeking out of the cage!
    fill(245, 185, 188);
    ellipse(-8, -10, 8, 6.5);
    fill(255, 240, 240);
    ellipse(-5, -11, 2, 2);
    fill(25);
    ellipse(-5, -11, 1.2, 1.2);
    // Cage bars in front of baby
    stroke(185, 198, 206);
    strokeWeight(1.1);
    line(-11, -18, -11, -5);
    line( -7, -18,  -7, -5);
    line( -3, -18,  -3, -5);
    noStroke();

    // Raccoon legs
    fill(52, 56, 64);
    rect(-7 + stride, 8, 5, 7, 2);
    rect( 3 - stride, 8, 5, 7, 2);

    // Plump silver-gray raccoon body & head
    stroke(24, 28, 32);
    strokeWeight(1.5);
    fill(168, 174, 184);
    ellipse(0, 2, 24, 18);
    ellipse(8, -6, 16, 13);
    noStroke();
    // Pointed ears with white tips
    fill(74, 80, 88);
    triangle(3, -12, 6, -18, 9, -12);
    triangle(9, -12, 12, -17, 14, -11);
    fill(235, 240, 245);
    ellipse(6, -16, 2.5, 2.5);
    ellipse(12, -15.5, 2.5, 2.5);
    // Iconic dark bandit eye mask & glowing amber eye
    fill(24, 28, 34);
    rect(6, -9, 10, 5, 2);
    fill(255, 215, 65);
    ellipse(11, -6.5, 3.8, 3.8);
    fill(20);
    ellipse(11.6, -6.5, 1.6, 1.6);
    // Snout & black nose
    fill(222, 226, 232);
    ellipse(15, -4, 6, 4.5);
    fill(20);
    ellipse(17.5, -4.5, 3, 2.5);

    // Raised paw during windup / bright 3-claw swipe arcs during scratch!
    if (rc.state === 'windup') {
      stroke(255, 240, 170);
      strokeWeight(1.8);
      line(10, -2, 18, -12);
      noStroke();
      fill(255, 245, 180);
      ellipse(18, -12, 4.5, 4.5);
    } else if (rc.state === 'scratch') {
      noFill();
      stroke(255, 245, 200, 235);
      strokeWeight(2.2);
      arc(14, -2, 26, 22, -HALF_PI, HALF_PI * 0.7);
      stroke(255, 190, 95, 215);
      strokeWeight(1.6);
      arc(17,  0, 28, 22, -HALF_PI * 0.8, HALF_PI * 0.8);
      arc(20,  2, 26, 20, -HALF_PI * 0.6, HALF_PI * 0.9);
      noStroke();
    }

    // 2 small HP pips above raccoon head
    for (let h = 0; h < rc.maxHp; h++) {
      fill(h < rc.hp ? color(255, 85, 85) : color(55, 62, 68));
      ellipse(-4 + h * 8, -23, 5, 5);
    }
    pop();
  }

  for (let g of this.gators) {
    let gc = Math.floor(g.x / ts), gr = Math.floor(g.baseY / ts);
    if (!this.explored[gr] || !this.explored[gr][gc]) continue;
    push();
    translate(g.x, g.y);
    if (g.dir < 0) scale(-1, 1);
    scale(0.78);
    noStroke();
    // Bright chartreuse rim-glow in the acid basin
    fill(120, 255, 110, 50);
    ellipse(4, 2, 64, 28);
    if (g.state === 'telegraph') {
      stroke(185, 255, 140, 235); strokeWeight(2.2); noFill();
      ellipse(0, 5, 40, 12);
      noStroke();
    }
    fill(68, 188, 84);
    ellipse(0, 2, 52, 20);
    fill(118, 232, 124, 150);
    ellipse(-2, -3, 38, 7);
    let jawOpen = (g.state === 'telegraph' || g.state === 'lunge') ? 8 : 1;
    fill(88, 218, 98);
    rect(12, -6 - jawOpen * 0.5, 20, 7, 2);
    rect(12,  1 + jawOpen * 0.5, 18, 6, 2);
    fill(255, 248, 230);
    triangle(16, 0 - jawOpen * 0.4, 20, 0 - jawOpen * 0.4, 18, 4 - jawOpen * 0.2);
    triangle(24, 0 - jawOpen * 0.4, 28, 0 - jawOpen * 0.4, 26, 4 - jawOpen * 0.2);
    fill(255, 242, 75);
    ellipse(9, -7, 8, 7);
    fill(235, 35, 35);
    ellipse(10, -7, 4, 4);
    pop();
  }

  // Secret Extra Heart Pickups (bobbing glowing crimson heart!)
  for (let hp of this.heartPickups) {
    if (hp.collected) continue;
    let hc = Math.floor(hp.x / ts), hr = Math.floor(hp.y / ts);
    if (!this.explored[hr] || !this.explored[hr][hc]) continue;
    push();
    let bob = sin(frameCount * 0.1 + hp.phase) * 3;
    translate(hp.x, hp.y + bob);
    noStroke();
    fill(255, 65, 105, 55);
    ellipse(0, 0, 24, 24);
    fill(245, 52, 92);
    // Crisp heart silhouette
    ellipse(-4, -2, 9, 9);
    ellipse( 4, -2, 9, 9);
    triangle(-8.5, 0, 8.5, 0, 0, 9.5);
    fill(255, 195, 210, 210);
    ellipse(-4.5, -3.5, 3, 2.2);
    pop();
  }

  // Lv 9 & 9b world layer: cocoons, scale mural, organ pipes, levers, jaw traps, leeches, color-raft shaft & plants
  this._drawLv9World();
  if (this.colorShaft && typeof this._drawLv9bWorld === 'function') this._drawLv9bWorld();

  // Mole Rat drawn BEFORE Searchlight beam (hidden once eaten by Giant Gator or caught by the Beast!)
  let wasEaten = this.giantGators.some(gg => gg.state === 'eaten') ||
                 (this.chaseGator && this.chaseGator.state === 'caught');
  if (!wasEaten) this._drawSewerPlayer();

  // Trapped Baby Mole Rat Companion waiting behind diggable dirt!
  if (this.babyRescue && !this.babyRescue.rescued) {
    let bc = Math.floor(this.babyRescue.x / ts), br = Math.floor(this.babyRescue.y / ts);
    if (this.explored[br] && this.explored[br][bc]) {
      push();
      let hop = abs(sin(frameCount * 0.14)) * 3.5;
      translate(this.babyRescue.x, this.babyRescue.y - hop);
      if (this.p.x < this.babyRescue.x) scale(-1, 1);
      scale(0.30, 0.30);
      drawMoleRat(sin(frameCount * 0.25) * 0.7, 'default', { jetpack: false, hedgehog: false });
      pop();
      // Gentle pulsing pink heart above the trapped baby mole rat
      push();
      noStroke();
      let pulse = 1 + sin(frameCount * 0.12) * 0.15;
      fill(255, 155, 195, 215);
      textAlign(CENTER, CENTER);
      textSize(11 * pulse);
      text('♥', this.babyRescue.x, this.babyRescue.y - 18 - sin(frameCount * 0.08) * 2.5);
      pop();
    }
  }

  // Giant Sleeping Alligator Head(s) lurking in bottom-left shadows!
  let gatorsToDraw = this.chaseGator ? this.giantGators.concat([this.chaseGator]) : this.giantGators;
  for (let gg of gatorsToDraw) {
    let gc = Math.floor(gg.x / ts), gr = Math.floor(gg.y / ts);
    if (!this.explored[gr] || !this.explored[gr][gc]) continue;
    push();
    let breath = (gg.state === 'sleep') ? sin(frameCount * 0.04) * 1.8 : 0;
    translate(gg.x, gg.y + breath);
    if (gg.dir < 0) scale(-1, 1);
    noStroke();

    // Giant scaly alligator BODY, legs, dorsal ridges & heavy tail behind the head!
    let tailSwish = sin(frameCount * (gg.state === 'sleep' ? 0.03 : 0.14)) * (gg.state === 'sleep' ? 3 : 7);
    // Heavy tapering scaly tail extending far left
    fill(40, 102, 52);
    triangle(-110, -4, -110, 22, -210, 14 + tailSwish);
    // Massive muscular torso (brighter emerald-olive so it reads clearly in the gloom!)
    fill(48, 122, 60);
    ellipse(-76, 4, 134, 48);
    // Brighter dorsal sheen & lighter scaly underbelly
    fill(86, 168, 92, 165);
    ellipse(-76, -10, 104, 12);
    fill(84, 148, 86, 185);
    ellipse(-74, 18, 108, 16);
    // Row of dark jagged dorsal osteoderm ridges along back & tail
    fill(26, 72, 36);
    for (let rx = -155; rx <= -28; rx += 18) {
      let ry = (rx < -115) ? 0 : -18;
      triangle(rx - 6, ry + 4, rx, ry - 8, rx + 7, ry + 4);
    }
    // Muscular clawed front & rear legs resting on the sewer floor
    fill(42, 104, 54);
    ellipse(-38, 22, 26, 16);
    ellipse(-108, 22, 28, 16);
    fill(228, 224, 206);
    triangle(-28, 28, -24, 24, -21, 29);
    triangle(-34, 29, -30, 25, -27, 29);
    triangle(-98, 28, -94, 24, -91, 29);
    triangle(-104, 29, -100, 25, -97, 29);

    let open = gg.jawAnim * 20;
    // Giant scaly upper jaw & ridged brow
    fill(54, 134, 66);
    ellipse(-8, -10 - open * 0.35, 62, 34);
    rect(4, -18 - open * 0.45, 58, 20, 8);
    // Dark bumpy osteoderm scales along snout
    fill(32, 84, 42);
    ellipse(18, -19 - open * 0.45, 10, 6);
    ellipse(34, -18 - open * 0.45, 9, 5);
    ellipse(50, -16 - open * 0.45, 8, 5);

    // Giant lower jaw
    fill(46, 114, 58);
    rect(0, 4 + open * 0.45, 54, 15, 6);

    // Massive ivory fangs (visible when waking or lunging!)
    if (open > 2) {
      fill(245, 242, 224);
      for (let fx = 14; fx <= 52; fx += 12) {
        triangle(fx, 1 - open * 0.4, fx + 6, 1 - open * 0.4, fx + 3, 11 - open * 0.2);
        triangle(fx + 2, 5 + open * 0.4, fx + 8, 5 + open * 0.4, fx + 5, -3 + open * 0.25);
      }
      // Dark crimson throat inside open jaws
      fill(105, 18, 28, 210);
      ellipse(18, 3, 30, open * 0.9);
    }

    // Eye socket: CLOSED heavy eyelid while sleeping; GLOWING AMBER-RED SLIT EYE when awake/lunging!
    if (gg.state === 'sleep') {
      fill(24, 58, 30);
      ellipse(4, -22, 16, 13);
      stroke(10, 26, 14);
      strokeWeight(2.2);
      line(-3, -21, 11, -21);
      noStroke();
      // Subtle sleepy "z" drifting up
      if (frameCount % 90 < 60) {
        fill(150, 205, 175, 135);
        textSize(10);
        textAlign(CENTER, CENTER);
        text('z', 24 + sin(frameCount * 0.05) * 4, -34 - (frameCount % 90) * 0.25);
      }
    } else {
      fill(255, 195, 25);
      ellipse(4, -22 - open * 0.35, 16, 14);
      fill(235, 25, 25);
      ellipse(5, -22 - open * 0.35, 9, 9);
      fill(12);
      rect(4, -27 - open * 0.35, 2.4, 10, 1);
    }
    pop();
  }

  // Lv 9 front layer: acid in front of the trapped Beast, latched Mind Leech
  this._drawLv9Front();

  for (let sn of this.sentinels) {
    let sc = Math.floor(sn.x / ts), sr = Math.floor(sn.y / ts);
    if (!this.explored[sr] || !this.explored[sr][sc]) continue;
    // Red/Amber volumetric searchlight cone sweeping down to floor
    fill(sn.alertFlash > 0 ? color(255, 40, 40, 125) : color(235, 65, 50, 58));
    quad(sn.x - 5, sn.y + 4, sn.x + 5, sn.y + 4, sn.x + 22, sn.floorY, sn.x - 22, sn.floorY);
    // Ceiling Sentinel Drone Pod
    fill(48, 56, 66);
    rect(sn.x - 11, sn.y - 6, 22, 11, 3);
    fill(255, 60, 50);
    ellipse(sn.x, sn.y + 2, 7, 7);
  }

  // 10. Particles & Popups
  noStroke();
  for (let pt of this.particles) {
    let a = map(pt.life, 0, pt.maxLife, 0, 230);
    fill(pt.col[0], pt.col[1], pt.col[2], a);
    ellipse(pt.x, pt.y, pt.size, pt.size);
  }
  for (let pp of this.popups) {
    let a = constrain(map(pp.life, 0, 18, 0, 255), 0, 255);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(pp.sz);
    fill(0, 0, 0, a * 0.78);
    text(pp.txt, pp.x + 1, pp.y + 1);
    fill(pp.col[0], pp.col[1], pp.col[2], a);
    text(pp.txt, pp.x, pp.y);
    textStyle(NORMAL);
  }

  pop();

  // ── Moody Limbo/Blackthorne Headlamp Vignette ──────────────────────────
  let sx = this.p.x - this.camX;
  let sy = this.p.y - this.camY;
  let isCyber = (equippedSkin === 'cyber');
  let inColorShaft = (this.colorShaft && abs(this.p.x - this.colorShaft.cx) < 260);
  let rad = (this.p.hiddenInShadow ? 165 : (inColorShaft ? 345 : (isCyber ? 255 : 225))) + sin(frameCount * 0.1) * 6;
  let ctx = drawingContext;
  let grad = ctx.createRadialGradient(sx, sy, 22, sx, sy, rad);
  grad.addColorStop(0,   isCyber ? 'rgba(0,245,212,0.05)' : 'rgba(255,245,205,0.03)');
  grad.addColorStop(0.6, 'rgba(4,8,11,0.44)');
  grad.addColorStop(1,   'rgba(2,4,6,0.88)');
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Directional Valve/Elevator Ping Arrow
  if (this.pingTarget) {
    let ang = atan2(this.pingTarget.y - this.p.y, this.pingTarget.x - this.p.x);
    let vc  = SSV_VALVE_COLORS[this.pingTarget.color] || SSV_VALVE_COLORS.RED;
    push();
    translate(sx + cos(ang) * 46, sy + sin(ang) * 46);
    rotate(ang);
    fill(vc.glow[0], vc.glow[1], vc.glow[2], 235);
    noStroke();
    triangle(13, 0, -7, -8, -7, 8);
    pop();
  }

  // Corner Minimap & Tactile Control Bar
  this._drawMinimap();

  // Dramatic banner appears AFTER waiting 2 full seconds (eatenTimer <= 80) following capture!
  if (this.giantGators.some(gg => gg.state === 'eaten' && gg.eatenTimer <= 80)) {
    push();
    noStroke();
    fill(0, 0, 0, 165);
    rect(0, height / 2 - 46, width, 92);
    fill(245, 65, 55);
    textStyle(BOLD);
    textSize(32);
    textAlign(CENTER, CENTER);
    text('EATEN BY THE SEWER BEAST!', width / 2, height / 2 - 12);
    textStyle(NORMAL);
    fill(235, 225, 220);
    textSize(15);
    text('Restarting Level ' + this.levelNum + '...', width / 2, height / 2 + 22);
    pop();
  }

  this._drawLv9Hud();

  push();
  noStroke();
  fill(0, 0, 0, 140);
  rect(10, height - 28, 560, 20, 4);
  fill(168, 222, 198);
  textSize(10.5);
  textAlign(LEFT, CENTER);
  let hint = 'Move: A/D   |   Jump / Mantle: W/Space   |   Use / Dig / Pull Crate: [E]   |   Hide in Shadow: [S/Down]';
  text(hint, 16, height - 18);
  pop();
};

SewerSideviewStage.prototype._drawAgePictogram = function (x, y, kind, lit) {
  push();
  translate(x, y);
  // Subtle recessed stone plaque on the cavern wall
  noStroke();
  fill(14, 20, 22, 210);
  stroke(lit ? color(255, 225, 95, 220) : color(82, 130, 118, 170));
  strokeWeight(1.4);
  rect(-20, -24, 40, 44, 5);
  noStroke();

  let fg = lit ? color(255, 235, 115) : color(168, 225, 205, 225);
  fill(fg);
  stroke(fg);

  if (kind === 'baby') {
    // Crawling baby pictogram (small round head + tiny crawling torso & limbs)
    noStroke();
    ellipse(7, 2, 9, 9);          // round baby head
    ellipse(-3, 7, 13, 8);        // crawling body
    stroke(fg); strokeWeight(2.4);
    line(4, 9, 7, 15);            // little front hand on floor
    line(-8, 10, -11, 15);        // bent back knee/foot
    line(-11, 15, -6, 15);
  } else if (kind === 'adult') {
    // Upright grown-up person pictogram
    noStroke();
    ellipse(0, -14, 9, 9);        // head
    rect(-4.5, -8, 9, 13, 3);     // straight torso
    stroke(fg); strokeWeight(2.6);
    line(-4, -6, -9, 3);          // left arm
    line( 4, -6,  9, 3);          // right arm
    line(-2.5, 5, -4, 16);        // left leg
    line( 2.5, 5,  4, 16);        // right leg
  } else if (kind === 'elder') {
    // Hunched old person leaning on a walking stick / cane!
    noStroke();
    ellipse(3, -10, 8.5, 8.5);    // slightly forward-tilted head
    stroke(fg); strokeWeight(3.2);
    line(-3, 4, 2, -5);           // gently hunched back
    strokeWeight(2.4);
    line(-3, 4, -5, 16);          // back leg
    line(-1, 4,  3, 16);          // front leg
    line( 1, -4, 9, 1);           // arm reaching forward to cane
    // Curved walking stick / cane touching the ground!
    strokeWeight(2.0);
    line(10, 0, 10, 16);
    noFill();
    arc(8, 0, 4, 4, PI, TWO_PI);
  }

  noStroke();
  pop();
};

SewerSideviewStage.prototype._drawSewerPlayer = function () {
  let p = this.p;
  if (p.invincibleTimer > 0 && frameCount % 8 < 4) return;
  push();
  translate(p.x, p.y - 1);
  if (p.hiddenInShadow) {
    // Tucked flat into dark wall alcove: silhouette + glinting eyes (pure Blackthorne!)
    fill(8, 12, 15, 220);
    ellipse(0, 2, 14, 13);
    fill(equippedSkin === 'cyber' ? color(0, 245, 212) : color(255, 240, 180));
    ellipse(p.facingRight ? 3 : -3, -2, 2.6, 2.6);
    pop();
    return;
  }
  if (!p.facingRight) scale(-1, 1);
  scale(0.48, 0.48); // Small, atmospheric mole rat!
  let anim = (abs(p.vx) > 0.25) ? sin(frameCount * 0.34) : 0;
  drawMoleRat(anim, equippedSkin, {
    jetpack:   hasJetpack,
    hedgehog:  hasHedgehogSuit,
    jetFiring: p.jetpackFiring
  });
  if (p.digAnimTimer > 0) {
    stroke(255, 240, 175, 220); strokeWeight(2.5);
    line(28, -10, 42, 4);
    noStroke();
  }
  pop();

  let babyCount = (babyMoleRat === true) ? 1 : (babyMoleRat || 0);
  for (let b = 0; b < babyCount; b++) {
    let bx = p.x + (p.facingRight ? (-18 - b * 14) : (18 + b * 14));
    let by = p.y + 3;
    push();
    translate(bx, by);
    if (!p.facingRight) scale(-1, 1);
    scale(0.28, 0.28);
    drawMoleRat(sin(frameCount * 0.28 + b * 0.9) * 0.6, 'default', { jetpack: false, hedgehog: false });
    pop();
    // Small pink heart appears above the newly freed Baby Mole Rat and fades away after ~3.5 seconds!
    if (this.babyHeartTimer > 0 && b === babyCount - 1) {
      let alpha = constrain(map(this.babyHeartTimer, 0, 35, 0, 245), 0, 245);
      push();
      let bob = sin(frameCount * 0.16) * 2.2;
      let sc  = 1.05 + sin(frameCount * 0.24) * 0.12;
      translate(bx, by - 13 + bob);
      scale(sc);
      noStroke();
      fill(255, 105, 155, alpha);
      ellipse(-2.2, -1, 4.6, 4.6);
      ellipse( 2.2, -1, 4.6, 4.6);
      triangle(-4.6, 0, 4.6, 0, 0, 5.2);
      fill(255, 225, 238, alpha * 0.9);
      ellipse(-2.4, -1.8, 1.5, 1.2);
      pop();
    }
  }
};

SewerSideviewStage.prototype._drawMinimap = function () {
  const mw = 152, mh = 105;
  const mx = width - mw - 12;
  const my = 74;
  const sx = mw / this.cols;
  const sy = mh / this.rows;

  push();
  fill(6, 10, 15, 225);
  stroke(85, 165, 145, 200);
  strokeWeight(1.5);
  rect(mx, my, mw, mh, 5);
  noStroke();

  for (let r = 0; r < this.rows; r += 2) {
    for (let c = 0; c < this.cols; c += 2) {
      if (!this.explored[r][c]) continue;
      let t = this.grid[r][c];
      if (t === SSV_EMPTY || t === SSV_ONEWAY) fill(56, 82, 80);
      else if (t === SSV_DIRT) fill(145, 105, 62);
      else if (t === SSV_ACID) fill(65, 210, 82);
      else fill(22, 32, 36);
      rect(mx + c * sx, my + r * sy, max(1.4, sx * 2.1), max(1.4, sy * 2.1));
    }
  }

  for (let lf of this.lifts) {
    let lc = Math.floor(lf.x / this.tileSize), lr = Math.floor(lf.y / this.tileSize);
    if (this.explored[lr] && this.explored[lr][lc]) {
      fill(140, 235, 200);
      rect(mx + lc * sx - 2, my + lr * sy - 1, 4, 2);
    }
  }

  for (let d of this.doors) {
    if (d.open || !this.explored[d.rTop][d.col]) continue;
    let vc = SSV_VALVE_COLORS[d.color] || SSV_VALVE_COLORS.IRON;
    fill(vc.fill[0], vc.fill[1], vc.fill[2]);
    rect(mx + d.col * sx - 1, my + d.rTop * sy, 3, max(3, (d.rBot - d.rTop + 1) * sy));
  }

  if (this.keyObj && !this.keyObj.collected) {
    let kc = Math.floor(this.keyObj.x / this.tileSize), kr = Math.floor(this.keyObj.y / this.tileSize);
    if (this.explored[kr] && this.explored[kr][kc]) {
      fill(255, 225, 50);
      ellipse(mx + kc * sx, my + kr * sy, 5, 5);
    }
  }
  if (this.exitObj) {
    let ec = Math.floor(this.exitObj.x / this.tileSize), er = Math.floor(this.exitObj.y / this.tileSize);
    if (this.explored[er] && this.explored[er][ec]) {
      fill(90, 255, 130);
      rect(mx + ec * sx - 2.5, my + er * sy - 2.5, 5, 5);
    }
  }

  if (frameCount % 20 < 14) {
    fill(255);
    ellipse(mx + (this.p.x / this.tileSize) * sx, my + (this.p.y / this.tileSize) * sy, 4.5, 4.5);
  }
  pop();
};

SewerSideviewStage.prototype.getObjectiveText = function () {
  let openCount = this.doors.filter(d => d.open).length;
  return 'LVL ' + this.levelNum + ' LABYRINTH  |  LOCKS: ' + openCount + '/' + this.doors.length + '  |  KEY: ' + (hasKey ? '1/1' : '0/1');
};
