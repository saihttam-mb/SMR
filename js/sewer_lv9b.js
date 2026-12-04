// Super Mole Rat – Lab Escape
// Level 9b: "THE DROWNED SHAFT" (415 x 195 tiles = 9960 x 4680 px)
// Extended copy of Level 9 featuring:
//   - Extended top-level tunnel (Tier 1) packed with brown rats & spiders leading to a huge unjumpable chasm
//     overlooking the Exit Hatch on the far right.
//   - At the bottom-right end (replacing Lv 9's floor hatch), a Grand Rising Shaft (cols 356..373) holding a
//     wide Floating Raft with THREE colored valves (RED, YELLOW, BLUE) in the center.
//   - Three color-mixing riddles that flood the shaft with GREEN, VIOLET, and BLUE water, slowly lifting the
//     raft all the way up to the top-level Exit Chamber while Flesh-Eating Plants on the right & left shaft
//     walls lunge out to snap at the mole rat!

const LV9B_RIDDLES = [
  {
    title:  'RIDDLE I / III',
    prompt: 'IF YOU SEE ME YOU CAN WALK!',
    answer: { RED: false, YELLOW: true, BLUE: true },
    colorName: 'GREEN',
    rgb:    [52, 215, 96],
    glow:   [130, 255, 160],
    targetRow: 124
  },
  {
    title:  'RIDDLE II / III',
    prompt: 'THIS IS THE WRONG WAY: TELOIV!',
    answer: { RED: true, YELLOW: false, BLUE: true },
    colorName: 'VIOLET',
    rgb:    [155, 78, 232],
    glow:   [215, 155, 255],
    targetRow: 72
  },
  {
    title:  'RIDDLE III / III',
    prompt: 'SOMETHING OLD, SOMETHING NEW, SOMETHING BORROWED, SOMETHING ...?',
    answer: { RED: false, YELLOW: false, BLUE: true },
    colorName: 'BLUE',
    rgb:    [52, 158, 248],
    glow:   [130, 215, 255],
    targetRow: 20
  }
];

// ══════════════════════════════════════════════════════════════════
//  State Initialization
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._initLv9bState = function () {
  this.colorShaft    = null;
  this.wallPlants    = [];
  this.shaftPiranhas = [];
};

// ══════════════════════════════════════════════════════════════════
//  LEVEL 9b ARCHITECTURE: EXTENDED LEVEL 9 + GRAND COLOR-RAFT SHAFT
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._buildLevel9b = function () {
  const T = SSV_TILE;

  // 1. Start with a complete copy of Level 9!
  this._buildLevel9();

  // 2. Extend Tier 1 (row 20) to the right all the way to the Grand Shaft chasm (cols 166..355)!
  //    Remove the dirt plug at cols 166..167 so the upper tunnel flows seamlessly eastward.
  this._carveTunnel(165, 20, 355, 4, true);
  this._addGlyph(186, 20, 'UPPER GALLERY', 'THE HIGH ROAD TO THE ABYSS');
  this._addRat(192, 218, 20, 1.75);
  this._addSpider(204, 16, 2.7);
  this._addSpider(226, 16, 2.7);
  this._addSunkenAcidPit(234, 242, 20, false, [[237, 3]]);
  this._addCoins(194, 224, 19, 4);
  this._addRat(248, 276, 20, 1.8);
  this._addSpider(262, 16, 2.7);
  this._addJawTrap(282, 20);
  this._addSpider(296, 16, 2.7);
  this._addRat(306, 334, 20, 1.8);
  this._addSpider(322, 16, 2.7);
  this._addSpider(342, 16, 2.7);
  this._addCoins(252, 344, 19, 5);
  this._addLightBeam(348, 17, 20);
  this._addGlyph(344, 19, 'TOO WIDE TO JUMP', 'RIDE THE RAFT FROM THE BOTTOM');

  // 3. Carve the Grand Vertical Raft Shaft (cols 356..368 = 13 tiles = 312 px wide — narrower, still unjumpable!)
  //    Runs from top level (row 12) all the way down to the bottom pool basin (row 180)!
  const shC1 = 356, shC2 = 368;
  this._fillRect(shC1, 12, shC2, 180, SSV_EMPTY);
  // Crisp pipe-rimmed shaft walls left (355) & right (369), leaving Tier 1 & Tier 5 openings clear
  for (let r = 12; r <= 181; r++) {
    if (r > 20 && r < 173) this.grid[r][shC1 - 1] = SSV_PIPE;
    if (r > 20)            this.grid[r][shC2 + 1] = SSV_PIPE;
  }
  this._fillRect(shC1 - 1, 11, shC2 + 1, 11, SSV_PIPE);
  this._fillRect(shC1 - 1, 181, shC2 + 1, 181, SSV_PIPE);

  // Connect Tier 5 Undercroft (row 176) right into the bottom of the Grand Shaft!
  this._carveTunnel(340, 176, shC1, 4, true);

  // 4. Carve the Top-Right Exit Chamber (cols 369..399, row 20) — reachable ONLY by rising on the raft!
  this._carveTunnel(shC2 + 1, 20, 399, 5, true);
  this._addLightBeam(386, 16, 20);
  this._addGlyph(379, 19, 'UPPER EXIT', 'WELL PLAYED!');
  this._addCoins(373, 381, 19, 3);

  // Relocate Exit Hatch from Tier 5 bottom-right to the Top-Right Exit Chamber!
  this.exitObj = { x: 388 * T, y: 19.5 * T, w: 42, h: 46, isFloorHatch: false };

  // 5. Initialize the Color-Mixing Floating Raft & Rising Water Shaft
  const shCX    = ((shC1 + shC2 + 1) * 0.5) * T; // center X of shaft
  const startY  = (176 + 1) * T;                 // bottom floorY (flush with Tier 5!)
  const poolBot = 181 * T;

  this.colorShaft = {
    c1: shC1,
    c2: shC2,
    x1: shC1 * T,
    w:  (shC2 - shC1 + 1) * T,
    cx: shCX,
    poolBotY: poolBot,
    waterY:   startY + 4,
    targetWaterY: startY + 4,
    waterRGB: [44, 118, 152],
    targetRGB: [44, 118, 152],
    stageIdx: 0,       // 0 -> Riddle 1 (Green), 1 -> Riddle 2 (Violet), 2 -> Riddle 3 (Blue), 3 -> Done!
    state: 'riddle',   // 'riddle' | 'confirm' | 'rising' | 'done'
    confirmTimer: 0,
    wrongCooldown: 0,
    riseSpeed: 0.72,   // Slow, fair ascent (~43 px/sec) so dodging wall plants left/right feels great!
    piranhasSpawned: false,
    stillTimer: 0,
    lastPlayerX: shCX,
    raft: {
      x:     shCX,
      y:     startY - 3,
      prevY: startY - 3,
      dy:    0,
      w:     256,      // ~10.7 tiles wide inside 13-tile shaft
      h:     14
    },
    valves: [
      { id: 'RED',    offsetX: -36, open: false, spin: 0, col: [235, 62, 62],  glow: [255, 115, 115] },
      { id: 'YELLOW', offsetX:   0, open: false, spin: 0, col: [242, 202, 52], glow: [255, 236, 128] },
      { id: 'BLUE',   offsetX:  36, open: false, spin: 0, col: [56, 158, 248], glow: [125, 210, 255] }
    ]
  };

  // 6. Place Flesh-Eating Plants on the RIGHT wall and higher up on the LEFT wall for each of the 3 rises!
  //    (6 on the right + 6 on the left = 12 alternating plants total, 4 per rise!)
  //    Each plant reaches 212 px into the 312 px shaft — reaching past the center valves so the mole rat
  //    is ONLY safe at the far opposite edge (~72 px safe zone)!
  const plantDefs = [
    // Rise 1 (row 176 -> row 124)
    { side:  1, row: 165 }, // Right wall -> safe ONLY at far LEFT of raft!
    { side: -1, row: 154 }, // Left wall  -> safe ONLY at far RIGHT of raft!
    { side:  1, row: 143 }, // Right wall -> safe ONLY at far LEFT!
    { side: -1, row: 133 }, // Left wall  -> safe ONLY at far RIGHT!
    // Rise 2 (row 124 -> row 72)
    { side:  1, row: 114 },
    { side: -1, row: 103 },
    { side:  1, row:  92 },
    { side: -1, row:  82 },
    // Rise 3 (row 72 -> row 20)
    { side:  1, row:  63 },
    { side: -1, row:  52 },
    { side:  1, row:  41 },
    { side: -1, row:  31 }
  ];
  for (let pd of plantDefs) {
    let anchorX = (pd.side > 0) ? (shC2 + 1) * T : shC1 * T;
    this.wallPlants.push({
      side:     pd.side, // +1 = anchored on RIGHT wall (lunges LEFT); -1 = anchored on LEFT wall (lunges RIGHT)
      anchorX:  anchorX,
      y:        (pd.row + 0.5) * T,
      maxReach: 212,
      extend:   0.20,
      headX:    anchorX - pd.side * 42,
      state:    'idle', // 'idle' | 'telegraph' | 'snap' | 'retract'
      timer:    0,
      jawOpen:  0.2,
      cooldown: 0,
      phase:    pd.row * 0.41
    });
  }
};

// ══════════════════════════════════════════════════════════════════
//  Raft Valve Interaction ([E])
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._tryInteractLv9b = function () {
  let cs = this.colorShaft;
  if (!cs || cs.state === 'rising' || cs.state === 'done') return false;
  let p = this.p;
  let rf = cs.raft;
  // Must be standing near the raft deck
  if (abs(p.y - (rf.y - rf.h / 2 - p.h / 2)) > 34) return false;

  // Find closest of the 3 colored valves (RED / YELLOW / BLUE) in the middle of the raft
  let best = null, bestD = 30;
  for (let v of cs.valves) {
    let vx = rf.x + v.offsetX;
    let vy = rf.y - rf.h / 2 - 14;
    let d  = dist(p.x, p.y, vx, vy);
    if (d < bestD) { bestD = d; best = v; }
  }
  if (!best) return false;

  best.open = !best.open;
  if (typeof JungleSFX !== 'undefined' && JungleSFX.leverClunk) JungleSFX.leverClunk(best.open ? 0 : 2);
  let vx = rf.x + best.offsetX;
  let vy = rf.y - rf.h / 2 - 14;
  this._spawnFx(vx, vy, best.glow, 10, 2.8);
  this._spawnPopup(vx, vy - 20, best.id + (best.open ? ' OPEN' : ' CLOSED'), best.glow, 12);

  // Check valve combination against current riddle
  this._checkColorShaftRiddle();
  return true;
};

SewerSideviewStage.prototype._checkColorShaftRiddle = function () {
  let cs = this.colorShaft;
  if (!cs || cs.stageIdx >= LV9B_RIDDLES.length) return;
  let rid = LV9B_RIDDLES[cs.stageIdx];
  let st = {};
  for (let v of cs.valves) st[v.id] = v.open;

  let matches = (st.RED === rid.answer.RED && st.YELLOW === rid.answer.YELLOW && st.BLUE === rid.answer.BLUE);
  if (matches) {
    cs.state = 'confirm';
    cs.confirmTimer = 38; // ~0.63s grace pause before water rushes in so the mix feels clear
    this._spawnPopup(cs.raft.x, cs.raft.y - 54, 'MIXING ' + rid.colorName + ' WATER...', rid.glow, 14);
  } else {
    cs.state = 'riddle';
    cs.confirmTimer = 0;
    // Give playful color-mixing feedback if 2+ wrong valves are opened!
    let openCount = (st.RED ? 1 : 0) + (st.YELLOW ? 1 : 0) + (st.BLUE ? 1 : 0);
    if (openCount >= 2) {
      let mixName = (st.RED && st.YELLOW && st.BLUE) ? 'MUDDY BROWN'
                  : (st.RED && st.YELLOW) ? 'ORANGE'
                  : (st.YELLOW && st.BLUE) ? 'GREEN'
                  : 'VIOLET';
      this._spawnPopup(cs.raft.x, cs.raft.y - 54, mixName + '? TRY ANOTHER COLOR!', [235, 190, 155], 12);
    }
  }
};

// ══════════════════════════════════════════════════════════════════
//  60 Hz Update: Raft Motion, Player Landing, Colored Water & Plants
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._updateLv9bPrePlayer = function () {
  let cs = this.colorShaft;
  if (!cs) return;
  let rf = cs.raft;
  rf.prevY = rf.y;

  // Smoothly animate valve wheel rotations
  for (let v of cs.valves) {
    let targetSpin = v.open ? PI * 1.5 : 0;
    v.spin = lerp(v.spin, targetSpin, 0.16);
  }

  // Smoothly blend water color toward current target RGB
  for (let i = 0; i < 3; i++) {
    cs.waterRGB[i] = lerp(cs.waterRGB[i], cs.targetRGB[i], 0.06);
  }

  if (cs.state === 'confirm') {
    cs.confirmTimer--;
    if (cs.confirmTimer <= 0) {
      let rid = LV9B_RIDDLES[cs.stageIdx];
      cs.state        = 'rising';
      cs.targetRGB    = rid.rgb.slice();
      cs.targetWaterY = (rid.targetRow + 1) * this.tileSize + 4;
      score          += 250;
      if (typeof JungleSFX !== 'undefined' && JungleSFX.gateRumble) JungleSFX.gateRumble();
      this._spawnPopup(rf.x, rf.y - 58, rid.colorName + ' WATER RISING — WATCH THE WALLS!', rid.glow, 14);
    }
  } else if (cs.state === 'rising') {
    if (cs.waterY > cs.targetWaterY + 0.5) {
      cs.waterY = max(cs.targetWaterY, cs.waterY - cs.riseSpeed);
    } else {
      cs.waterY = cs.targetWaterY;
      cs.stageIdx++;
      // Close all 3 valves cleanly for the next riddle!
      for (let v of cs.valves) v.open = false;
      if (cs.stageIdx >= LV9B_RIDDLES.length) {
        cs.state = 'done';
        score   += 400;
        if (typeof JungleSFX !== 'undefined' && JungleSFX.organTriumph) JungleSFX.organTriumph();
        this._spawnPopup(rf.x, rf.y - 56, 'TOP REACHED — EXIT IS TO THE RIGHT!', [135, 255, 165], 15);
      } else {
        cs.state = 'riddle';
        this._spawnPopup(rf.x, rf.y - 56, 'NEXT RIDDLE ON THE WALL!', [240, 235, 185], 14);
      }
    }
  }

  rf.y  = cs.waterY - 7 + sin(simFrame * 0.05) * 1.1;
  rf.dy = rf.y - rf.prevY;

  // Carry player smoothly upward with the rising raft!
  if (this.p.standingColorRaft) {
    this.p.y += rf.dy;
  }
};

SewerSideviewStage.prototype._updateLv9bPostPlayer = function () {
  let cs = this.colorShaft;
  if (!cs) return;
  let p  = this.p;
  let rf = cs.raft;
  let hw = p.w / 2, hh = p.h / 2;

  // Keep the shaft illuminated around the raft so riddles & flesh-eating plants are always readable
  if (abs(p.x - rf.x) < cs.w * 0.75) {
    this._revealFog(rf.x, rf.y - 48, 15);
  }

  // Soft rescue: if player slips off the raft into the colored water below, bob them back up onto the raft edge!
  if (p.x >= cs.x1 && p.x <= cs.x1 + cs.w && p.y > cs.waterY + 14) {
    p.x  = constrain(p.x, rf.x - rf.w / 2 + 16, rf.x + rf.w / 2 - 16);
    p.y  = rf.y - rf.h / 2 - hh - 2;
    p.vy = -4.2;
    this._spawnFx(p.x, cs.waterY, cs.waterRGB, 10, 3.0);
  }

  // Update Flesh-Eating Wall Plants!
  for (let pl of this.wallPlants) {
    if (pl.cooldown > 0) pl.cooldown--;
    let playerInShaft = (p.x >= cs.x1 - 12 && p.x <= cs.x1 + cs.w + 12);
    let dy = abs(p.y - pl.y);

    if (pl.state === 'idle') {
      pl.extend  = lerp(pl.extend, 0.22 + sin(simFrame * 0.05 + pl.phase) * 0.04, 0.12);
      pl.jawOpen = lerp(pl.jawOpen, 0.22, 0.1);
      if (playerInShaft && dy < 108 && pl.cooldown <= 0) {
        pl.state = 'telegraph';
        pl.timer = 32; // generous 0.53s visual warning before snapping!
      }
    } else if (pl.state === 'telegraph') {
      pl.timer--;
      pl.extend  = lerp(pl.extend, 0.16, 0.18); // coils back slightly before lunging
      pl.jawOpen = lerp(pl.jawOpen, 1.0, 0.22); // opens crimson jaws wide!
      if (pl.timer <= 0) {
        pl.state = 'snap';
        pl.timer = 26;
        if (typeof JungleSFX !== 'undefined' && JungleSFX.jawSnap) JungleSFX.jawSnap();
      }
    } else if (pl.state === 'snap') {
      pl.timer--;
      pl.extend  = lerp(pl.extend, 1.0, 0.28);
      pl.jawOpen = (pl.timer > 14) ? 0.95 : 0.08; // CHOMPS shut at peak reach!
      if (pl.timer <= 0) {
        pl.state = 'retract';
        pl.timer = 28;
      }
    } else if (pl.state === 'retract') {
      pl.timer--;
      pl.extend  = lerp(pl.extend, 0.22, 0.14);
      pl.jawOpen = lerp(pl.jawOpen, 0.2, 0.14);
      if (pl.timer <= 0) {
        pl.state    = 'idle';
        pl.cooldown = 42;
      }
    }

    // Update live snapping head position
    pl.headX = pl.anchorX - pl.side * (pl.extend * pl.maxReach);

    // Bite collision during active lunge/snap!
    if (pl.state === 'snap' && pl.extend > 0.55 && !p.hiddenInShadow) {
      if (dist(p.x, p.y, pl.headX, pl.y) < (hw + 18)) {
        this._damagePlayer(false);
        // Push gently away from the biting wall toward the safe side of the raft
        p.vx = -pl.side * 3.6;
        p.vy = -4.2;
      }
    }
  }

  // ── Shaft Piranhas (Normal & Hard modes ONLY; appear before Riddle 2!) ──
  if (difficulty !== 'easy' && !cs.piranhasSpawned && cs.waterY <= 136 * this.tileSize) {
    cs.piranhasSpawned = true;
    let pCount = (difficulty === 'hard') ? 3 : 2;
    for (let i = 0; i < pCount; i++) {
      this.shaftPiranhas.push({
        x:        cs.x1 + 50 + i * 85,
        y:        cs.waterY + 26 + i * 11,
        depthOff: 26 + i * 11,
        dir:      (i % 2 === 0) ? 1 : -1,
        speed:    (1.45 + i * 0.25) * getDifficultyCfg().speedMul,
        state:    'swim', // 'swim' | 'aim' | 'snap' | 'return'
        timer:    0,
        targetX:  cs.cx,
        vy:       0,
        cooldown: 40 + i * 25,
        phase:    i * 2.1
      });
    }
    this._spawnPopup(rf.x, rf.y - 52, 'PIRANHAS UNDER THE RAFT — KEEP MOVING!', [255, 130, 120], 14);
  }

  // Track if the mole rat stays in one position on the raft too long
  let onRaft = (p.standingColorRaft || (abs(p.x - rf.x) < rf.w / 2 && abs(p.y - (rf.y - rf.h / 2 - hh)) < 26));
  if (this.shaftPiranhas.length > 0 && onRaft && cs.state !== 'done') {
    if (abs(p.x - cs.lastPlayerX) < 18) {
      cs.stillTimer++;
    } else {
      cs.lastPlayerX = p.x;
      cs.stillTimer  = 0;
    }
  } else {
    cs.stillTimer  = 0;
    cs.lastPlayerX = p.x;
  }

  let triggerStillFrames = (difficulty === 'hard') ? 85 : 115; // ~1.9s Normal, ~1.4s Hard
  let anyActiveHunter = this.shaftPiranhas.some(pi => pi.state === 'approach' || pi.state === 'aim' || pi.state === 'snap');

  // If player stayed in one place too long, pick the CLOSEST swimming piranha to swim smoothly underneath (never teleport!)
  if (!anyActiveHunter && cs.stillTimer >= triggerStillFrames && onRaft) {
    let best = null, bestD = 99999;
    for (let pi of this.shaftPiranhas) {
      if (pi.state === 'swim' && pi.cooldown <= 0) {
        let d = abs(pi.x - p.x);
        if (d < bestD) { bestD = d; best = pi; }
      }
    }
    if (best) {
      best.state   = 'approach';
      best.targetX = constrain(p.x, rf.x - rf.w / 2 + 12, rf.x + rf.w / 2 - 12);
    }
  }

  for (let pi of this.shaftPiranhas) {
    if (pi.cooldown > 0) pi.cooldown--;
    let swimY = cs.waterY + pi.depthOff + sin(simFrame * 0.1 + pi.phase) * 3;

    if (pi.state === 'swim') {
      pi.x += pi.dir * pi.speed;
      if (pi.x <= cs.x1 + 24)        { pi.x = cs.x1 + 24;        pi.dir =  1; }
      if (pi.x >= cs.x1 + cs.w - 24) { pi.x = cs.x1 + cs.w - 24; pi.dir = -1; }
      pi.y = lerp(pi.y, swimY, 0.18);
    } else if (pi.state === 'approach') {
      // Smooth realistic swim toward the player's spot — NO sudden jumping across the raft!
      if (!onRaft || abs(p.x - pi.targetX) > 28) {
        pi.state = 'swim';
        continue;
      }
      let dx = pi.targetX - pi.x;
      let appSpd = min(2.6, pi.speed * 1.45);
      pi.dir = (dx >= 0) ? 1 : -1;
      pi.y   = lerp(pi.y, cs.waterY + 18, 0.12);
      if (abs(dx) <= appSpd + 3) {
        pi.x     = pi.targetX;
        pi.state = 'aim';
        pi.timer = 34; // clear visual "looking up & bubbling" telegraph!
      } else {
        pi.x += Math.sign(dx) * appSpd;
      }
    } else if (pi.state === 'aim') {
      pi.timer--;
      pi.y = lerp(pi.y, cs.waterY + 14, 0.2);
      if (pi.timer <= 0) {
        pi.state = 'snap';
        pi.timer = 24;
        pi.vy    = -6.8;
        if (typeof JungleSFX !== 'undefined' && JungleSFX.jawSnap) JungleSFX.jawSnap();
      }
    } else if (pi.state === 'snap') {
      pi.timer--;
      pi.vy += 0.44;
      pi.y  += pi.vy;
      // Snap bite check against mole rat!
      if (!p.hiddenInShadow && abs(p.x - pi.x) < (hw + 14) && abs(p.y - pi.y) < (hh + 14)) {
        this._damagePlayer(false);
        cs.stillTimer = 0;
      }
      if (pi.y >= swimY && pi.vy > 0) {
        pi.y        = swimY;
        pi.vy       = 0;
        pi.state    = 'swim';
        pi.cooldown = 60;
        cs.stillTimer = 0;
      }
    }
  }
};

// ══════════════════════════════════════════════════════════════════
//  Rendering: Riddle Plaques, Colored Water, 3-Valve Raft & Plants
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._drawLv9bWorld = function () {
  let cs = this.colorShaft;
  if (!cs) return;
  let ts = this.tileSize;
  let rf = cs.raft;

  // 1. Carved Riddle Wall Plaques at each of the 3 raft stops (rows 176, 124, 72)
  const plaqueRows = [173, 121, 69];
  for (let i = 0; i < LV9B_RIDDLES.length; i++) {
    let rid = LV9B_RIDDLES[i];
    let px  = cs.cx;
    let py  = plaqueRows[i] * ts;
    if (!this._lv9Explored(px, py)) continue;

    let solved = (i < cs.stageIdx) || (i === cs.stageIdx && cs.state === 'rising');
    let active = (i === cs.stageIdx && cs.state !== 'done');
    let boxW   = max(280, rid.prompt.length * 7.2 + 34);

    push();
    translate(px, py);
    noStroke();
    fill(10, 16, 20, 225);
    stroke(solved ? color(rid.glow[0], rid.glow[1], rid.glow[2], 235)
                  : (active ? color(175, 225, 210, 225) : color(75, 95, 102, 160)));
    strokeWeight(active ? 2 : 1.3);
    rect(-boxW / 2, -26, boxW, 50, 7);
    noStroke();

    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(10);
    fill(solved ? color(rid.glow[0], rid.glow[1], rid.glow[2]) : color(140, 215, 195));
    text(rid.title + (solved ? ('  ✓  ' + rid.colorName) : ''), 0, -13);

    textSize(12);
    fill(245, 248, 240);
    text('"' + rid.prompt + '"', 0, 8);
    textStyle(NORMAL);
    pop();
  }

  // 2. Cascading Colored Waterfalls pouring into the shaft while rising!
  if (cs.state === 'rising' || cs.state === 'confirm') {
    let c = cs.targetRGB;
    noStroke();
    for (let sx of [cs.x1 + 14, cs.x1 + cs.w - 14]) {
      let topY = cs.waterY - 260;
      fill(c[0], c[1], c[2], 145);
      rect(sx - 6, topY, 12, cs.waterY - topY);
      fill(min(255, c[0] + 75), min(255, c[1] + 75), min(255, c[2] + 75), 185);
      for (let k = 0; k < 6; k++) {
        let fy = topY + ((frameCount * 5 + k * 44) % max(10, cs.waterY - topY));
        rect(sx - 3, fy, 6, 16, 2);
      }
      // Foam splash at water surface
      fill(min(255, c[0] + 95), min(255, c[1] + 95), min(255, c[2] + 95), 205);
      ellipse(sx, cs.waterY, 22 + sin(frameCount * 0.3) * 5, 8);
    }
  }

  // 3. Rising Colored Water Column inside the Grand Shaft
  if (cs.poolBotY > cs.waterY + 2) {
    let wR = cs.waterRGB[0], wG = cs.waterRGB[1], wB = cs.waterRGB[2];
    noStroke();
    fill(wR, wG, wB, 165);
    rect(cs.x1, cs.waterY, cs.w, cs.poolBotY - cs.waterY);
    // Shimmering bright surface line
    fill(min(255, wR + 80), min(255, wG + 80), min(255, wB + 80), 220);
    rect(cs.x1, cs.waterY, cs.w, 4);
    for (let b = 0; b < 8; b++) {
      let bx = cs.x1 + 22 + ((b * 57 + frameCount * 0.7) % (cs.w - 44));
      let by = cs.waterY + 12 + ((b * 39 + frameCount * 0.5) % max(16, min(180, cs.poolBotY - cs.waterY - 16)));
      fill(min(255, wR + 100), min(255, wG + 100), min(255, wB + 100), 130);
      ellipse(bx, by, 5, 5);
    }
  }

  // 4. Wide Floating Timber-and-Iron Raft with RED, YELLOW, BLUE Valves in the Center!
  push();
  translate(rf.x, rf.y);
  // Timber deck planks
  fill(128, 82, 42);
  stroke(58, 34, 16);
  strokeWeight(2);
  rect(-rf.w / 2, -rf.h / 2, rf.w, rf.h, 4);
  for (let px = -rf.w / 2 + 28; px < rf.w / 2; px += 28) {
    line(px, -rf.h / 2, px, rf.h / 2);
  }
  // Iron corner cleats & center valve pedestal
  noStroke();
  fill(78, 92, 102);
  rect(-rf.w / 2 + 4, -rf.h / 2 - 3, 14, 4, 1);
  rect( rf.w / 2 - 18, -rf.h / 2 - 3, 14, 4, 1);
  fill(46, 56, 64);
  rect(-60, -rf.h / 2 - 6, 120, 6, 2);

  // Three Colored Valves mounted in the middle of the raft!
  for (let v of cs.valves) {
    push();
    translate(v.offsetX, -rf.h / 2 - 15);
    // Vertical brass stem
    noStroke();
    fill(84, 96, 106);
    rect(-2.5, 0, 5, 11);
    // Luminous glow when OPEN!
    if (v.open) {
      let pulse = (sin(frameCount * 0.16) + 1) * 0.5;
      fill(v.glow[0], v.glow[1], v.glow[2], int(65 + pulse * 65));
      ellipse(0, 0, 30 + pulse * 5, 30 + pulse * 5);
    }
    // Rotating valve wheel
    push();
    rotate(v.spin);
    noFill();
    stroke(v.open ? color(v.glow[0], v.glow[1], v.glow[2]) : color(v.col[0], v.col[1], v.col[2]));
    strokeWeight(3.2);
    ellipse(0, 0, 17, 17);
    line(-8.5, 0, 8.5, 0);
    line(0, -8.5, 0, 8.5);
    pop();
    // Crisp tiny color tag below/above wheel
    noStroke();
    fill(v.open ? color(255) : color(v.glow[0], v.glow[1], v.glow[2], 215));
    textAlign(CENTER, BOTTOM);
    textStyle(BOLD);
    textSize(8.5);
    text(v.id[0] + (v.open ? '●' : ''), 0, -12);
    textStyle(NORMAL);
    pop();
  }
  pop();

  // 5. Flesh-Eating Wall Plants along the Right & Left Shaft Walls!
  for (let pl of this.wallPlants) {
    if (!this._lv9Explored(pl.anchorX - pl.side * 36, pl.y)) continue;
    let dir = -pl.side; // +1 if pointing right (anchored on left wall), -1 if pointing left (anchored on right wall)
    let len = abs(pl.headX - pl.anchorX);

    push();
    // Wavy thorny green vine stalk anchoring head to shaft wall
    noFill();
    stroke(54, 152, 68);
    strokeWeight(5.5);
    let midX = (pl.anchorX + pl.headX) * 0.5;
    let midY = pl.y + sin(frameCount * 0.12 + pl.phase) * 8;
    bezier(pl.anchorX, pl.y, midX, midY - 6, midX, midY + 6, pl.headX, pl.y);
    // Brighter vine highlight & little leaves
    stroke(102, 212, 98);
    strokeWeight(1.8);
    bezier(pl.anchorX, pl.y - 1.5, midX, midY - 7, midX, midY + 4, pl.headX, pl.y - 1.5);
    noStroke();
    fill(68, 178, 78);
    ellipse(lerp(pl.anchorX, pl.headX, 0.35), midY - 7, 12, 6);
    ellipse(lerp(pl.anchorX, pl.headX, 0.65), midY + 7, 12, 6);
    // Wall root bulb
    fill(42, 118, 52);
    ellipse(pl.anchorX, pl.y, 18, 28);

    // Huge Snapping Venus-Flytrap Maw Head!
    translate(pl.headX, pl.y);
    if (dir < 0) scale(-1, 1); // draw facing +X cleanly
    let jit = (pl.state === 'telegraph') ? sin(frameCount * 1.8) * 2.5 : 0;
    translate(jit, 0);

    // Warning crimson aura during telegraph / snap!
    if (pl.state === 'telegraph' || pl.state === 'snap') {
      fill(255, 70, 75, pl.state === 'snap' ? 95 : 65);
      ellipse(6, 0, 46, 38);
    }

    let ang = pl.jawOpen * 0.58;
    // Glowing red-orange fleshy mouth throat
    if (pl.jawOpen > 0.25) {
      fill(215, 38, 62);
      ellipse(6, 0, 22, 18 * pl.jawOpen);
      fill(255, 195, 70);
      ellipse(2, 0, 7, 6);
    }
    // Upper hinged leafy-crimson jaw + sharp ivory teeth
    push();
    rotate(-ang);
    fill(68, 176, 76);
    stroke(28, 78, 36);
    strokeWeight(1.4);
    arc(4, -2, 34, 20, PI, TWO_PI);
    noStroke();
    fill(205, 42, 68);
    rect(-10, -4, 28, 4, 2);
    fill(250, 248, 232);
    for (let tx = -4; tx <= 16; tx += 6.5) triangle(tx, -1, tx + 4, -1, tx + 2, 6);
    pop();

    // Lower hinged leafy-crimson jaw + sharp ivory teeth
    push();
    rotate(ang);
    fill(68, 176, 76);
    stroke(28, 78, 36);
    strokeWeight(1.4);
    arc(4, 2, 34, 20, 0, PI);
    noStroke();
    fill(205, 42, 68);
    rect(-10, 0, 28, 4, 2);
    fill(250, 248, 232);
    for (let tx = -4; tx <= 16; tx += 6.5) triangle(tx, 1, tx + 4, 1, tx + 2, -6);
    pop();

    // Bulbous speckled base of head
    fill(86, 198, 88);
    ellipse(-8, 0, 15, 17);
    fill(245, 225, 110);
    ellipse(-9, -4, 3.5, 3.5);
    ellipse(-6,  4, 3, 3);
    pop();
  }

  // 6. Swimming & Upward-Snapping Piranhas under the Raft!
  for (let pi of this.shaftPiranhas) {
    push();
    translate(pi.x, pi.y);
    // Telegraph bubbles rising straight up to the raft planks when aiming!
    if (pi.state === 'aim') {
      noStroke();
      fill(255, 245, 220, 210);
      for (let b = 0; b < 3; b++) {
        let by = -8 - ((frameCount * 1.8 + b * 8) % 24);
        ellipse(sin(frameCount * 0.4 + b) * 4, by, 4.5, 4.5);
      }
    }
    if (pi.state === 'aim' || pi.state === 'snap') {
      rotate(-HALF_PI); // Look straight UP at the mole rat!
    } else if (pi.dir < 0) {
      scale(-1, 1);
    }
    noStroke();
    // Swishing forked crimson tail
    let sw = sin(frameCount * 0.35 + pi.phase) * 3;
    fill(195, 42, 54);
    triangle(-10, 0, -18, -6 + sw, -18, 6 + sw);
    // Silver-crimson armored piranha body
    stroke(34, 18, 22);
    strokeWeight(1.3);
    fill(222, 68, 74);
    ellipse(0, 0, 22, 14);
    noStroke();
    fill(195, 208, 218);
    ellipse(-1, -2.5, 16, 6);
    // Spiky dorsal fin
    fill(165, 32, 44);
    triangle(-4, -6, 2, -11, 5, -6);
    // Snapping underbite jaw + gleaming white fangs!
    let chomp = (pi.state === 'snap') ? 5 : (pi.state === 'aim' ? 3 : 1);
    fill(245, 248, 250);
    triangle(6, -1 - chomp * 0.4, 10, -1 - chomp * 0.4, 8, 3);
    triangle(7,  2 + chomp * 0.4, 11,  2 + chomp * 0.4, 9, -2);
    // Glowing fierce yellow-red eye
    fill(255, 232, 55);
    ellipse(5, -2.5, 4.8, 4.8);
    fill(220, 20, 20);
    ellipse(5.8, -2.5, 2.2, 2.2);
    pop();
  }
};
