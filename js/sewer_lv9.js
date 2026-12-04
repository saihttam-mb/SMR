// Super Mole Rat – Lab Escape
// Level 9: "THE DROWNED CATHEDRAL" (360 x 195 tiles = 8640 x 4680 px — double the old Abyssal Sluice)
// Limbo-inspired additions for the Side-View Sewer engine:
//   - Riddle 1 "The Three Sleepers": three 3-position sluice levers (UP / MID / DOWN) must rest exactly
//     as three silk cocoons hang in the vault above (HIGH / LOW / MID).
//   - Riddle 2 "The Organ Pipe Choir": five organ pipes of different lengths, struck in rising scale
//     order (DO -> RE -> MI -> FA -> SOL, deepest/longest first) to raise the Choir Gate.
//   - The Beast Gallery: a giant alligator caged behind a barrier hunts you along a long floor.
//     Hide in the last alcove and it charges blindly into the wide acid pit — its back becomes a bridge!
//     If it catches you: -1 heart and you restart in front of the closed cage.
//   - New enemies: Mind Leeches (drop from ceilings, reverse your controls, burned away by light beams)
//     and rusty Jaw Traps (snap shut on mole rats AND sewer rats).

const LV9_NOTES = [
  { name: 'DO',  freq: 261.63 },
  { name: 'RE',  freq: 293.66 },
  { name: 'MI',  freq: 329.63 },
  { name: 'FA',  freq: 349.23 },
  { name: 'SOL', freq: 392.00 }
];
const LV9_PIPE_HEIGHTS = [184, 156, 132, 112, 94]; // longer pipe = deeper voice

// ══════════════════════════════════════════════════════════════════
//  State & Entity Helpers
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._initLv9State = function () {
  this.levers        = [];
  this.leverPuzzle   = null;
  this.organPipes    = [];
  this.scaleProgress = 0;
  this.scaleSolved   = false;
  this.choirDoor     = null;
  this.scaleMural    = null;
  this.cocoons       = [];
  this.leeches       = [];
  this.jawTraps      = [];
  this.chaseGator    = null;
  this.leechTimer    = 0;
  this.inPipeRoom    = false; // pauses background music inside the Organ Pipe Choir so notes ring clear!
};

SewerSideviewStage.prototype._addLever = function (col, floorRow, startPos, targetPos) {
  let lv = {
    col: col,
    x: (col + 0.5) * SSV_TILE,
    floorY: (floorRow + 1) * SSV_TILE,
    pos: startPos,     // 0 = UP, 1 = MID, 2 = DOWN
    target: targetPos,
    anim: startPos,
    flash: 0
  };
  this.levers.push(lv);
  return lv;
};

SewerSideviewStage.prototype._addCocoon = function (col, anchorRow, lenPx) {
  this.cocoons.push({ x: (col + 0.5) * SSV_TILE, anchorY: anchorRow * SSV_TILE, len: lenPx, phase: col * 0.7 });
};

SewerSideviewStage.prototype._addOrganPipe = function (col, floorRow, noteIdx) {
  let op = {
    col: col,
    x: (col + 0.5) * SSV_TILE,
    floorY: (floorRow + 1) * SSV_TILE,
    note: noteIdx,
    freq: LV9_NOTES[noteIdx].freq,
    h: LV9_PIPE_HEIGHTS[noteIdx],
    lit: false,
    flash: 0
  };
  this.organPipes.push(op);
  return op;
};

// Mind Leech crawling along the ceiling of a horizontal tunnel (never in vertical shafts!)
SewerSideviewStage.prototype._addLeech = function (c1, c2, floorRow, heightTiles) {
  let ceilY = (floorRow - heightTiles + 1) * SSV_TILE;
  this.leeches.push({
    x: ((c1 + c2 + 1) * 0.5) * SSV_TILE,
    y: ceilY + 5,
    ceilY: ceilY,
    floorY: (floorRow + 1) * SSV_TILE,
    minX: (c1 + 0.5) * SSV_TILE,
    maxX: (c2 + 0.5) * SSV_TILE,
    dir: (c1 % 2 === 0) ? 1 : -1,
    state: 'crawl', // crawl | wiggle | drop | floor | climb | latched
    timer: 0,
    vy: 0,
    cooldown: 60,
    phase: c1 * 0.37,
    dead: false
  });
};

SewerSideviewStage.prototype._addJawTrap = function (col, floorRow) {
  this.jawTraps.push({
    x: (col + 0.5) * SSV_TILE,
    y: (floorRow + 1) * SSV_TILE,
    state: 'armed',
    timer: 0,
    snapAnim: 0
  });
};

SewerSideviewStage.prototype._addChaseGator = function (cageCol, floorRow, door, valve, respawnCol, hideCol, pitC1, pitC2) {
  const T = SSV_TILE;
  let floorY = (floorRow + 1) * T;
  let cg = {
    cageX: (cageCol + 0.5) * T,
    x: (cageCol + 0.5) * T,
    y: floorY - 26,
    floorY: floorY,
    floorRow: floorRow,
    dir: 1,
    state: 'caged', // caged | roar | chase | return | caught | falling | trapped
    speed: 0,
    vy: 0,
    jawAnim: 0,
    timer: 0,
    lostTimer: 0,
    chaseFrames: 0,
    door: door,
    valve: valve,
    respawnX: (respawnCol + 0.5) * T,
    respawnY: floorY - 8,
    hideX: (hideCol + 0.5) * T,
    pitC1: pitC1,
    pitC2: pitC2,
    pitCX: ((pitC1 + pitC2 + 1) * 0.5) * T,
    pitRestX: ((pitC1 + pitC2 + 1) * 0.5) * T + 56,
    trappedY: floorY + 22
  };
  valve.cageRef = cg;
  this.chaseGator = cg;
  return cg;
};

// ══════════════════════════════════════════════════════════════════
//  LEVEL 9 ARCHITECTURE: THE DROWNED CATHEDRAL
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._buildLevel9 = function () {
  const T = SSV_TILE;

  // ── Tier 1 (row 20): The Hollow Entry & Vault of the Three Sleepers ──
  this._carveTunnel(4, 20, 180, 4, true);
  this._addGlyph(11, 20, 'SECTOR IX', 'THE DROWNED CATHEDRAL');
  // A lone rusty Jaw Trap glinting in a light shaft teaches the new hazard
  this._addLightBeam(23, 17, 20);
  this._addJawTrap(24, 20);
  this._addRat(30, 46, 20, 1.7);
  this._addCoins(29, 45, 19, 4);
  this._addSunkenAcidPit(50, 58, 20, false, [[53, 3]]);
  this._addCoins(51, 57, 18, 3);
  // First Mind Leech — with a light shaft right behind it to burn it away
  this._addLeech(62, 80, 20, 4);
  this._addLightBeam(83, 17, 20);

  // Vault of the Three Sleepers (riddle hint: HIGH, LOW, MID from left to right)
  this._fillRect(88, 10, 108, 20, SSV_EMPTY);
  for (let c = 88; c <= 108; c++) if (this.grid[9][c] === SSV_BRICK) this.grid[9][c] = SSV_PIPE;
  this._addLightBeam(98, 10, 20);
  this._addCocoon(92, 10, 30);   // hangs HIGH
  this._addCocoon(98, 10, 150);  // hangs LOW
  this._addCocoon(104, 10, 90);  // hangs in the MIDDLE
  this._addGlyph(98, 20, 'THE THREE SLEEPERS', '');
  this._addCoins(90, 106, 19, 4);

  this._addSpider(116, 16, 2.6);
  this._addFumeVent(110, 20, 2.8, 15);
  this._addJawTrap(124, 20);
  this._addSpider(134, 16, 2.6);
  this._addJawTrap(142, 20);
  this._addRat(145, 156, 20, 1.8);
  this._addCoins(112, 150, 19, 5);

  // Lift A (cols 160..163): Tier 1 (20) -> Tier 2 (52)
  this._addElevatorShaft(160, 4, 20, 52, { speed: 1.55 });
  // Secret crumbled-mortar coin nook east of Lift A
  this._fillRect(166, 17, 167, 20, SSV_DIRT);
  this._addCoins(169, 178, 19, 2);

  // ── Tier 2 (row 52): Sluice Hall — Riddle 1 (Three Levers) & Secret Baby Burrow ──
  this._carveTunnel(18, 52, 262, 5, true);
  // West wing: big diggable mound hiding a Baby Mole Rat companion at the very end!
  this._fillRect(30, 48, 41, 52, SSV_DIRT);
  this._addLightBeam(24, 48, 52);
  this.babyRescue = { x: 24.5 * T, y: 52.45 * T, rescued: false };
  this._addCoins(20, 28, 51, 4);
  this._addRat(46, 80, 52, 1.7);
  this._addRaccoon(50, 78, 52, 1.3); // Bandit Raccoon carrying captured Baby Mole Rat!
  this._addJawTrap(66, 52);
  this._addLeech(84, 108, 52, 5);
  this._addLightBeam(96, 48, 52);
  this._addFumeVent(114, 52, 3.2, 80);
  this._addSunkenAcidPit(120, 128, 52, true, [[123, 3]]);
  this._addSpider(136, 47, 3.0);
  this._addJawTrap(144, 52);
  this._addCoins(84, 150, 51, 5);

  // Riddle 1: Three 3-position Sluice Levers (start DOWN / UP / DOWN; solution UP / DOWN / MID)
  let sluiceGate = this._addDoor('sluice_gate9', 'IRON', 198, 48, 52);
  let lvA = this._addLever(174, 52, 2, 0);
  let lvB = this._addLever(181, 52, 0, 2);
  let lvC = this._addLever(188, 52, 2, 1);
  this.leverPuzzle = { levers: [lvA, lvB, lvC], door: sluiceGate, solved: false };
  this._addGlyph(181, 50, 'AS THE SLEEPERS HANG', 'SO SHALL THE LEVERS REST');

  // East Gallery: Blackthorne Searchlight Sentinel + Shadow Alcoves
  this._addShadowNiche(210, 52);
  this._addShadowNiche(221, 52);
  this._addShadowNiche(232, 52);
  this._addSentinel(204, 236, 48, 52, 1.45);
  this._addCoins(206, 234, 51, 4);
  // Lift B (cols 240..243): Tier 2 (52) -> Tier 3 (86)
  this._addElevatorShaft(240, 4, 52, 86, { speed: 1.6 });
  this._addCoins(248, 260, 51, 3);

  // ── Tier 3 (row 86): The Drowned Nave — Counterweight Gate & Leech Colony ──
  this._carveTunnel(48, 86, 262, 4, true);
  this._addCoins(247, 260, 85, 3);
  this._addJawTrap(254, 86);
  this._addLeech(212, 236, 86, 4);
  this._addLightBeam(222, 83, 86);
  this._addSunkenAcidPit(197, 205, 86, true, [[200, 3]]);
  this._addSpider(186, 82, 2.6);
  this._addFumeVent(172, 86, 2.8, 145);
  this._addRat(150, 190, 86, 1.75);
  this._addSpider(160, 82, 2.6);
  // Counterweight: push the crate west onto the Plate to hold the Iron Gate open
  this._addCrate(140, 86);
  let gate9 = this._addDoor('counterweight9', 'IRON', 108, 83, 86);
  this._addPlate(120, 86, gate9, null);
  this._addGlyph(120, 84, '[ COUNTERWEIGHT ]', 'THE GATE REMEMBERS ONLY WEIGHT');
  this._addCoins(124, 136, 85, 4);
  // Leech Colony west of the gate (light shafts at both ends!)
  this._addLightBeam(63, 83, 86);
  this._addLeech(68, 84, 86, 4);
  this._addJawTrap(78, 86);
  this._addLeech(88, 102, 86, 4);
  this._addJawTrap(94, 86);
  this._addLightBeam(103, 83, 86);
  this._addCoins(60, 104, 85, 5);
  // Lift C (cols 52..55): Tier 3 (86) -> Beast Gallery (140)
  this._addElevatorShaft(52, 4, 86, 140, { speed: 1.6 });

  // ── Tier 4 (row 140): The Beast Gallery — caged giant alligator chase ──
  this._carveTunnel(26, 140, 175, 5, true);
  let cageDoor  = this._addDoor('beast_cage9', 'RED', 46, 136, 140);
  let cageWheel = this._addValve('RED', 49, 140, {});
  this._addGlyph(50, 137, 'THE BEAST HUNGERS', 'IT NEVER STOPS — NOT EVEN AT THE EDGE');
  // Smaller sunken acid pits along the long chase floor (2–3 tile hops) + 1 hanging Spider mid-corridor!
  for (let [a, b] of [[64, 66], [80, 81], [95, 97], [110, 111], [124, 126], [138, 139]]) {
    this._addSunkenAcidPit(a, b, 140, false, null);
    this._addCoins(a, b, 137, 2);
  }
  this._addSpider(103, 135, 3.0);
  // The last alcove before the abyss: the ONLY place to hide from the Beast
  this._addShadowNiche(150, 140);
  // The wide Beast Pit (10 tiles = 240 px: impossible to jump across!)
  this._addSunkenAcidPit(153, 162, 140, false, null);
  this._addChaseGator(38, 140, cageDoor, cageWheel, 50, 150, 153, 162);

  // ── Tier 4 East: The Organ Pipe Choir — Riddle 2 (rising scale) ──
  this._carveTunnel(163, 140, 270, 5, true);
  this._fillRect(168, 127, 216, 140, SSV_EMPTY);
  for (let c = 168; c <= 216; c++) if (this.grid[126][c] === SSV_BRICK) this.grid[126][c] = SSV_PIPE;
  this._addLightBeam(192, 127, 140);
  // Pipes placed out of order: MI, SOL, DO, FA, RE
  const pipeOrder = [2, 4, 0, 3, 1];
  [176, 184, 192, 200, 208].forEach((c, i) => this._addOrganPipe(c, 140, pipeOrder[i]));
  this.scaleMural = { x: 192.5 * T, y: 130 * T };
  this._addGlyph(192, 133, 'CLIMB THE STAIRS OF SOUND', 'FROM THE DEEPEST VOICE TO THE HIGHEST');
  this.choirDoor = this._addDoor('choir_gate9', 'YELLOW', 222, 136, 140);
  this._addFumeVent(236, 140, 3.2, 50);
  this._addRat(228, 250, 140, 1.8);
  this._addCoins(226, 252, 139, 4);
  // Lift D (cols 256..259): Tier 4 (140) -> Undercroft (176)
  this._addElevatorShaft(256, 4, 140, 176, { speed: 1.6 });

  // ── Tier 5 (row 176): The Abyssal Undercroft — Key (west) & Exit Hatch (east) ──
  this._carveTunnel(150, 176, 352, 4, true);
  this._addLightBeam(170, 173, 176);
  this._addJawTrap(166, 176);
  this._addJawTrap(175, 176);
  // Tidal Acid Basin B (cols 186..204) with stepping piers
  this._fillRect(186, 174, 204, 178, SSV_EMPTY);
  this._fillRect(186, 179, 204, 181, SSV_ACID);
  for (let pc of [189, 194, 199]) this._fillRect(pc, 177, pc + 1, 181, SSV_PIPE);
  this.surgeZones.push({ c1: 186, c2: 204, baseRow: 179.2, maxRisePx: 36, phase: 0 });
  this._addCoins(189, 200, 175, 5);
  this._addLeech(206, 224, 176, 4);
  this._addLightBeam(214, 173, 176);
  // Tidal Acid Basin A (cols 226..244)
  this._fillRect(226, 174, 244, 178, SSV_EMPTY);
  this._fillRect(226, 179, 244, 181, SSV_ACID);
  for (let pc of [229, 234, 239]) this._fillRect(pc, 177, pc + 1, 181, SSV_PIPE);
  this.surgeZones.push({ c1: 226, c2: 244, baseRow: 179.2, maxRisePx: 36, phase: PI });
  this._addCoins(229, 240, 175, 5);
  // East: final Sentinel gallery towards the Floor Hatch
  this._addLightBeam(265, 173, 176);
  this._addJawTrap(266, 176);
  this._addShadowNiche(282, 176);
  this._addShadowNiche(296, 176);
  this._addShadowNiche(310, 176);
  this._addSentinel(274, 318, 173, 176, 1.5);
  this._addCoins(278, 316, 175, 5);
  this._addRat(322, 338, 176, 1.8);
  this._addSpider(330, 172, 2.4);

  // Spawn, Key (far west of Undercroft), Floor Hatch (far east, into Level 10!)
  this.p.x = 7 * T;
  this.p.y = 20 * T;
  this.keyObj  = { x: 156 * T, y: 175 * T, collected: false };
  this.exitObj = { x: 347 * T, y: 175.5 * T, w: 46, h: 26, isFloorHatch: true };
};

// ══════════════════════════════════════════════════════════════════
//  Interaction ([E]): Levers & Organ Pipes
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._tryInteractLv9 = function () {
  let p = this.p;
  let foot = p.y + p.h / 2;
  for (let lv of this.levers) {
    if (abs(p.x - lv.x) < 16 && abs(foot - lv.floorY) < 30) {
      this._pullLever(lv);
      return true;
    }
  }
  for (let op of this.organPipes) {
    if (abs(p.x - op.x) < 18 && abs(foot - op.floorY) < 30) {
      this._strikeOrganPipe(op);
      return true;
    }
  }
  return false;
};

SewerSideviewStage.prototype._pullLever = function (lv) {
  let pz = this.leverPuzzle;
  if (pz && pz.solved) {
    this._spawnPopup(lv.x, lv.floorY - 66, 'IT WILL NOT MOVE.', [170, 190, 185], 11);
    return;
  }
  lv.pos   = (lv.pos + 1) % 3;
  lv.flash = 14;
  if (typeof JungleSFX !== 'undefined' && JungleSFX.leverClunk) JungleSFX.leverClunk(lv.pos);
  this._spawnFx(lv.x, lv.floorY - 30, [190, 180, 150], 5, 1.8);

  if (pz && pz.levers.every(l => l.pos === l.target)) {
    pz.solved = true;
    pz.door.open = true;
    score += 300;
    let dx = (pz.door.col + 0.5) * this.tileSize;
    let dy = ((pz.door.rTop + pz.door.rBot) * 0.5 + 0.5) * this.tileSize;
    this.pingTarget = { x: dx, y: dy, color: 'IRON', timer: 150 };
    this._revealFog(dx, dy, 6);
    if (typeof JungleSFX !== 'undefined' && JungleSFX.gateRumble) JungleSFX.gateRumble();
    this._spawnPopup(lv.x, lv.floorY - 70, 'THE SLUICE GATE GRINDS OPEN...', [205, 230, 240], 14);
  }
};

SewerSideviewStage.prototype._strikeOrganPipe = function (op) {
  op.flash = 34;
  if (typeof JungleSFX !== 'undefined' && JungleSFX.organNote) JungleSFX.organNote(op.freq);
  if (this.scaleSolved || op.lit) return;

  if (op.note === this.scaleProgress) {
    op.lit = true;
    this.scaleProgress++;
    this._spawnFx(op.x, op.floorY - op.h, [255, 220, 120], 8, 2.4);
    if (this.scaleProgress >= LV9_NOTES.length) {
      this.scaleSolved = true;
      score += 400;
      if (this.choirDoor) {
        this.choirDoor.open = true;
        let dx = (this.choirDoor.col + 0.5) * this.tileSize;
        let dy = ((this.choirDoor.rTop + this.choirDoor.rBot) * 0.5 + 0.5) * this.tileSize;
        this.pingTarget = { x: dx, y: dy, color: 'YELLOW', timer: 150 };
        this._revealFog(dx, dy, 6);
      }
      if (typeof JungleSFX !== 'undefined' && JungleSFX.organTriumph) JungleSFX.organTriumph();
      this._spawnPopup(op.x, op.floorY - op.h - 26, 'THE CHOIR GATE RISES...', [255, 228, 130], 15);
    }
  } else {
    // Wrong voice -> dissonant echo, every pipe falls silent (no spoilers!)
    this.scaleProgress = 0;
    for (let o of this.organPipes) o.lit = false;
    if (typeof JungleSFX !== 'undefined' && JungleSFX.organDissonance) JungleSFX.organDissonance();
    this._spawnFx(op.x, op.floorY - op.h, [150, 120, 170], 8, 2.2);
    this._spawnPopup(op.x, op.floorY - op.h - 22, 'THE ECHO FALLS SILENT...', [190, 170, 205], 12);
  }
};

SewerSideviewStage.prototype._openBeastCage = function (v) {
  let cg = v.cageRef;
  if (!cg || cg.state !== 'caged') return;
  v.flipped = true;
  cg.door.open = true;
  this._spawnFx(v.x, v.y, [255, 115, 115], 14, 3.5);
  this._spawnPopup(v.x, v.y - 26, 'THE CAGE CREAKS OPEN...', [255, 140, 120], 14);
};

// Is a point standing inside one of the atmospheric light shafts? (burns Mind Leeches away)
SewerSideviewStage.prototype._inLightBeam = function (x, y) {
  for (let lb of this.lightBeams) {
    if (y < lb.y1 - 10 || y > lb.y2 + 10) continue;
    let t = constrain((y - lb.y1) / max(1, lb.y2 - lb.y1), 0, 1);
    let l = lerp(lb.x - 16, lb.x - 8, t) - 6;
    let r = lerp(lb.x + 16, lb.x + 48, t) + 6;
    if (x >= l && x <= r) return true;
  }
  return false;
};

// ══════════════════════════════════════════════════════════════════
//  60 Hz Update: Beast Chase, Mind Leeches, Jaw Traps, Levers & Pipes
// ══════════════════════════════════════════════════════════════════

// Called at the top of update(): freezes play while the Beast devours the mole rat.
SewerSideviewStage.prototype._updateChaseGatorFreeze = function () {
  let cg = this.chaseGator;
  if (!cg || cg.state !== 'caught') return false;
  cg.timer--;
  cg.jawAnim = (cg.timer > 70) ? (0.5 + abs(sin(cg.timer * 0.35)) * 0.5) : max(0.1, cg.jawAnim - 0.04);
  for (let i = this.particles.length - 1; i >= 0; i--) {
    let pt = this.particles[i];
    pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.11; pt.life--;
    if (pt.life <= 0) this.particles.splice(i, 1);
  }
  if (cg.timer <= 0) {
    this._resetBeastChase(true);
    return false; // continue this frame so the regular lives/game-over check runs
  }
  return true;
};

SewerSideviewStage.prototype._resetBeastChase = function (afterCatch) {
  let cg = this.chaseGator;
  let p  = this.p;
  if (afterCatch) {
    lives--;
    p.x  = cg.respawnX;
    p.y  = cg.respawnY;
    p.vx = 0;
    p.vy = 0;
    p.hiddenInShadow  = false;
    p.invincibleTimer = 70;
    p.safeX = p.x;
    p.safeY = p.y;
    this.camX = constrain(p.x - width / 2, 0, max(0, this.worldW - width));
    this.camY = constrain(p.y - (height + 40) / 2, 0, max(0, this.worldH - height));
    this.leechTimer = 0;
    for (let lc of this.leeches) if (lc.state === 'latched') lc.dead = true;
    this._spawnPopup(p.x, p.y - 26, 'CAUGHT!  -1 HEART', [255, 105, 95], 15);
  } else if (p.x < (cg.door.col + 1) * this.tileSize) {
    // Never lock the mole rat inside the cage with the Beast
    p.x = cg.respawnX; p.y = cg.respawnY; p.vx = 0; p.vy = 0;
  }
  cg.state   = 'caged';
  cg.x       = cg.cageX;
  cg.y       = cg.floorY - 26;
  cg.dir     = 1;
  cg.speed   = 0;
  cg.jawAnim = 0;
  cg.lostTimer   = 0;
  cg.chaseFrames = 0;
  cg.door.open   = false;
  cg.valve.flipped   = false;
  cg.valve.spinAngle = 0;
};

SewerSideviewStage.prototype._updateLv9Extras = function () {
  let p  = this.p;
  let ts = this.tileSize;
  let hw = p.w / 2, hh = p.h / 2;
  let foot = p.y + hh;

  // ── Levers & Pipes visual timers + Pause music inside the Organ Pipe Choir! ──
  for (let lv of this.levers) if (lv.flash > 0) lv.flash--;
  for (let op of this.organPipes) if (op.flash > 0) op.flash--;

  if (this.organPipes.length > 0) {
    let nowInPipeRoom = (p.x >= 165 * ts && p.x <= 224 * ts && p.y >= 125 * ts && p.y <= 143 * ts);
    if (nowInPipeRoom && !this.inPipeRoom) {
      this.inPipeRoom = true;
      if (typeof MusicEngine !== 'undefined') MusicEngine.stop();
    } else if (!nowInPipeRoom && this.inPipeRoom) {
      this.inPipeRoom = false;
      if (typeof syncMusic === 'function') syncMusic();
    }
  }

  // ── The Beast (caged giant alligator chase) ──
  let cg = this.chaseGator;
  if (cg) {
    let front = cg.x + 62;
    let playerOnFloor = (foot > cg.floorY - 100 && foot < cg.floorY + 80 && p.x > (cg.door.col + 1) * ts);

    if (cg.state === 'caged') {
      cg.x = cg.cageX + sin(simFrame * 0.02) * 26;
      cg.y = cg.floorY - 26;
      cg.jawAnim = (simFrame % 240 < 16) ? 0.6 : lerp(cg.jawAnim, 0.08, 0.1);
      if (cg.door.open) {
        cg.state = 'roar';
        cg.timer = 48;
        cg.speed = 0;
        if (typeof JungleSFX !== 'undefined' && JungleSFX.beastRoar) JungleSFX.beastRoar();
      }
    } else if (cg.state === 'roar') {
      cg.timer--;
      cg.jawAnim = lerp(cg.jawAnim, 1.0, 0.2);
      if (cg.timer <= 0) { cg.state = 'chase'; cg.chaseFrames = 0; }
    } else if (cg.state === 'chase') {
      cg.chaseFrames++;
      // Mole rat runs at 3.15 px/frame: Easy = 2.45 (relaxed), Normal = 2.88 (tense, still slower), Hard = 3.04 (just barely slower!)
      let base = (difficulty === 'easy') ? 2.45 : (difficulty === 'hard' ? 3.04 : 2.88);
      let gap  = p.x - front;
      let behind = p.x < cg.x - 200;
      let target;
      if (!playerOnFloor || behind) {
        // Lost its prey (rode a lift / slipped behind): lurk, then slink back into the cage
        target = 0;
        cg.lostTimer++;
      } else {
        cg.lostTimer = 0;
        if (p.hiddenInShadow && p.x >= cg.hideX - 20) target = base + 0.6; // blind charge past the alcove!
        else if (gap > 420) target = base + 0.55;
        else if (gap < 120) target = base - (difficulty === 'hard' ? 0.06 : 0.18);
        else target = base;
      }
      cg.speed = lerp(cg.speed, target, 0.06);
      cg.x += cg.speed;
      front = cg.x + 62;
      cg.jawAnim = 0.35 + abs(sin(simFrame * 0.18)) * 0.55;
      if (cg.speed > 1.5 && simFrame % 7 === 0) this._spawnFx(cg.x - 60, cg.floorY - 2, [120, 110, 90], 3, 1.6);
      if (simFrame % 75 === 0 && typeof JungleSFX !== 'undefined' && JungleSFX.beastRoar) JungleSFX.beastRoar(0.5);

      if (cg.lostTimer > 240) {
        cg.state = 'return';
        cg.dir   = -1;
      } else if (!p.hiddenInShadow && playerOnFloor && p.x < front + 6 && p.x > cg.x - 200 && foot > cg.floorY - 52) {
        // CAUGHT!
        cg.state   = 'caught';
        cg.timer   = 110;
        cg.jawAnim = 1.0;
        cg.x       = p.x - 52;
        if (typeof JungleSFX !== 'undefined' && JungleSFX.jawSnap) JungleSFX.jawSnap();
        return;
      } else if (front > cg.pitC1 * ts + 40) {
        // Charges blindly over the edge into the wide acid pit!
        cg.state = 'falling';
        cg.vy    = -2.2;
        if (typeof JungleSFX !== 'undefined' && JungleSFX.beastRoar) JungleSFX.beastRoar(1.2);
      }
    } else if (cg.state === 'return') {
      cg.x -= 2.0;
      cg.jawAnim = lerp(cg.jawAnim, 0.1, 0.1);
      if (cg.x <= cg.cageX) this._resetBeastChase(false);
    } else if (cg.state === 'falling') {
      cg.x  = lerp(cg.x, cg.pitRestX, 0.14);
      cg.vy += 0.45;
      cg.y  += cg.vy;
      if (cg.y >= cg.trappedY) {
        cg.y     = cg.trappedY;
        cg.x     = cg.pitRestX;
        cg.state = 'trapped';
        // Its scaly back now bridges the acid pit, flush with the floor
        for (let c = cg.pitC1; c <= cg.pitC2; c++) this.grid[cg.floorRow + 1][c] = SSV_BRIDGE;
        this._revealFog(cg.pitCX, cg.floorY, 9);
        this._spawnFx(cg.pitCX, cg.floorY + 20, [120, 255, 100], 26, 5.0);
        if (typeof JungleSFX !== 'undefined' && JungleSFX.gateRumble) JungleSFX.gateRumble();
        score += 500;
        this._spawnPopup(cg.pitCX, cg.floorY - 40, 'THE BEAST IS STUCK IN THE ACID!', [175, 255, 140], 15);
        this._spawnPopup(cg.pitCX, cg.floorY - 20, 'WALK ACROSS ITS BACK...', [210, 235, 200], 12);
      }
    } else if (cg.state === 'trapped') {
      // Alive, thrashing feebly — but harmless
      cg.x = cg.pitRestX + sin(simFrame * 0.05) * 2.5;
      cg.jawAnim = (simFrame % 200 < 14) ? 0.65 : lerp(cg.jawAnim, 0.1, 0.08);
      if (simFrame % 200 === 0 && abs(p.x - cg.pitCX) < 360 && typeof JungleSFX !== 'undefined' && JungleSFX.beastRoar) {
        JungleSFX.beastRoar(0.35);
      }
    }
  }

  // ── Mind Leeches ──
  if (this.leechTimer > 0) this.leechTimer--;
  for (let lc of this.leeches) {
    if (lc.dead) continue;
    if (lc.cooldown > 0) lc.cooldown--;

    if (lc.state === 'crawl') {
      lc.x += lc.dir * 0.55;
      if (lc.x <= lc.minX) { lc.x = lc.minX; lc.dir =  1; }
      if (lc.x >= lc.maxX) { lc.x = lc.maxX; lc.dir = -1; }
      lc.y = lc.ceilY + 5;
      let below = (p.y > lc.ceilY && foot < lc.floorY + 6);
      if (below && abs(p.x - lc.x) < 30 && lc.cooldown === 0 && this.leechTimer === 0 && !p.hiddenInShadow) {
        lc.state = 'wiggle';
        lc.timer = 16;
      }
    } else if (lc.state === 'wiggle') {
      lc.timer--;
      if (lc.timer <= 0) { lc.state = 'drop'; lc.vy = 0.6; }
    } else if (lc.state === 'drop') {
      lc.vy = min(lc.vy + 0.38, 7.5);
      lc.y += lc.vy;
      if (lc.y >= lc.floorY - 4) { lc.y = lc.floorY - 4; lc.state = 'floor'; lc.timer = 300; }
    } else if (lc.state === 'floor') {
      lc.timer--;
      if (abs(p.y - lc.y) < 34 && abs(p.x - lc.x) < 200) lc.dir = (p.x > lc.x) ? 1 : -1;
      let nx = lc.x + lc.dir * 0.75;
      let aheadC = Math.floor((nx + lc.dir * 7) / ts);
      let rowC   = Math.floor((lc.y - 3) / ts);
      let belowR = Math.floor((lc.floorY + 3) / ts);
      if (!this._isSolidTile(aheadC, rowC) && this._isSolidTile(aheadC, belowR)) lc.x = nx;
      else lc.dir = -lc.dir;
      if (lc.timer <= 0) lc.state = 'climb';
    } else if (lc.state === 'climb') {
      lc.y -= 1.3;
      if (lc.y <= lc.ceilY + 5) {
        lc.y = lc.ceilY + 5;
        lc.x = constrain(lc.x, lc.minX, lc.maxX);
        lc.state = 'crawl';
        lc.cooldown = 90;
      }
    } else if (lc.state === 'latched') {
      lc.x = p.x;
      lc.y = p.y - hh - 3;
      if (this._inLightBeam(p.x, p.y)) {
        lc.dead = true;
        this.leechTimer = 0;
        this._spawnFx(lc.x, lc.y, [255, 240, 190], 14, 3.0);
        this._spawnPopup(p.x, p.y - 26, 'THE LIGHT BURNS IT AWAY!', [255, 240, 190], 13);
      } else if (this.leechTimer <= 0) {
        lc.dead = true;
        this._spawnFx(lc.x, lc.y, [140, 90, 160], 8, 2.0);
        this._spawnPopup(p.x, p.y - 24, 'THE LEECH SHRIVELS...', [200, 170, 215], 12);
      }
      continue;
    }

    // Contact with a falling / crawling / climbing leech
    if ((lc.state === 'drop' || lc.state === 'floor' || lc.state === 'climb') &&
        !p.hiddenInShadow && dist(p.x, p.y, lc.x, lc.y) < 13) {
      if (lc.state === 'floor' && p.vy > 0 && p.y < lc.y - 3) {
        lc.dead = true;
        p.vy = -6.0;
        this._spawnFx(lc.x, lc.y, [150, 95, 175], 10, 2.8);
        this._awardStomp(lc.x, lc.y, 120);
      } else if (hasHedgehogSuit) {
        lc.dead = true;
        this._spawnFx(lc.x, lc.y, [225, 175, 105], 10, 3.0);
        this._awardStomp(lc.x, lc.y, 120);
      } else if (this.leechTimer === 0 && p.invincibleTimer === 0) {
        lc.state = 'latched';
        this.leechTimer = 230;
        if (typeof JungleSFX !== 'undefined' && JungleSFX.leechSquelch) JungleSFX.leechSquelch();
        this._spawnPopup(p.x, p.y - 28, 'MIND LEECH!  SEEK THE LIGHT', [215, 150, 255], 13);
      }
    }
  }

  // ── Rusty Jaw Traps ──
  for (let jt of this.jawTraps) {
    if (jt.state === 'armed') {
      jt.snapAnim = max(0, jt.snapAnim - 0.08);
      let snap = false;
      if (p.onGround && !p.hiddenInShadow && abs(p.x - jt.x) < 9 && abs(foot - jt.y) < 5) {
        snap = true;
        if (p.invincibleTimer === 0) {
          this._damagePlayer(false);
          p.vx = 0;
        }
      }
      for (let r of this.rats) {
        if (!r.dead && abs(r.x - jt.x) < 8 && abs((r.y + r.h / 2) - jt.y) < 7) {
          snap = true;
          r.dead = true;
          this._spawnFx(r.x, r.y, [190, 60, 50], 10, 2.6);
        }
      }
      for (let lc of this.leeches) {
        if (!lc.dead && lc.state === 'floor' && abs(lc.x - jt.x) < 8 && abs(lc.floorY - jt.y) < 4) {
          snap = true;
          lc.dead = true;
        }
      }
      if (snap) {
        jt.state = 'snapped';
        jt.timer = 150;
        this._spawnFx(jt.x, jt.y - 6, [215, 210, 200], 8, 2.6);
        if (typeof JungleSFX !== 'undefined' && JungleSFX.jawSnap) JungleSFX.jawSnap();
      }
    } else {
      jt.snapAnim = min(1, jt.snapAnim + 0.35);
      jt.timer--;
      let playerOn = abs(p.x - jt.x) < 14 && abs(foot - jt.y) < 6;
      if (jt.timer <= 0 && !playerOn) jt.state = 'armed';
    }
  }
};

// ══════════════════════════════════════════════════════════════════
//  Rendering
// ══════════════════════════════════════════════════════════════════
SewerSideviewStage.prototype._lv9Explored = function (x, y) {
  let c = Math.floor(x / this.tileSize), r = Math.floor(y / this.tileSize);
  return !!(this.explored[r] && this.explored[r][c]);
};

// World-space layer drawn BEFORE the mole rat
SewerSideviewStage.prototype._drawLv9World = function () {
  noStroke();

  // The Three Sleepers: silk cocoons swaying on threads
  for (let co of this.cocoons) {
    if (!this._lv9Explored(co.x, co.anchorY + 4)) continue;
    let sway = sin(frameCount * 0.02 + co.phase) * 3;
    stroke(205, 212, 215, 150);
    strokeWeight(1);
    line(co.x, co.anchorY, co.x + sway, co.anchorY + co.len);
    noStroke();
    push();
    translate(co.x + sway, co.anchorY + co.len + 11);
    rotate(sway * 0.02);
    fill(196, 190, 170);
    ellipse(0, 0, 13, 24);
    stroke(150, 140, 120);
    strokeWeight(1);
    line(-6, -6, 6, -2);
    line(-6, 0, 6, 4);
    line(-5, 6, 5, 9);
    noStroke();
    fill(70, 60, 52, 110 + 50 * sin(frameCount * 0.05 + co.phase));
    ellipse(0, 1, 5, 11);
    pop();
  }

  // Wall mural: five rising steps of sound (hint for the Organ Pipe Choir)
  if (this.scaleMural && this._lv9Explored(this.scaleMural.x, this.scaleMural.y)) {
    let mx = this.scaleMural.x, my = this.scaleMural.y;
    fill(14, 20, 22, 200);
    stroke(82, 130, 118, 170);
    strokeWeight(1.3);
    rect(mx - 72, my - 30, 144, 52, 5);
    noStroke();
    for (let i = 0; i < 5; i++) {
      let sx = mx - 60 + i * 24;
      let sh = 6 + i * 7;
      fill(150, 205, 185, 200);
      rect(sx, my + 16 - sh, 20, sh, 1);
      fill(255, 225, 130, 210);
      textAlign(CENTER, CENTER);
      textSize(11);
      text('♪', sx + 10, my + 6 - sh);
    }
  }

  // Organ Pipes
  for (let op of this.organPipes) {
    if (!this._lv9Explored(op.x, op.floorY - 10)) continue;
    push();
    translate(op.x, op.floorY);
    let w = 16, h = op.h;
    if (op.lit || op.flash > 0) {
      fill(255, 215, 110, op.lit ? 48 : op.flash * 3);
      ellipse(0, -h / 2, w + 24, h + 22);
    }
    fill(op.lit ? color(196, 160, 82) : color(118, 126, 126));
    rect(-w / 2, -h, w, h, 2);
    fill(op.lit ? color(232, 200, 122) : color(160, 168, 166));
    rect(-w / 2 + 2, -h + 3, 4, h - 6, 1);
    fill(op.lit ? color(150, 118, 60) : color(78, 84, 84));
    rect(-w / 2 - 1, -h - 3, w + 2, 4, 1);
    fill(70, 76, 76);
    quad(-w / 2, -10, w / 2, -10, 3, 0, -3, 0);
    fill(10, 12, 14);
    rect(-w / 2 + 3, -26, w - 6, 5, 1);
    if (op.flash > 0) {
      noFill();
      stroke(255, 230, 150, op.flash * 6);
      strokeWeight(1.5);
      let rr = (34 - op.flash) * 1.4;
      arc(0, -h, 20 + rr, 14 + rr * 0.6, PI + 0.4, TWO_PI - 0.4);
      noStroke();
    }
    pop();
  }

  // Sluice Levers (3 notches: UP / MID / DOWN)
  let solved = this.leverPuzzle && this.leverPuzzle.solved;
  for (let lv of this.levers) {
    if (!this._lv9Explored(lv.x, lv.floorY - 20)) continue;
    lv.anim = lerp(lv.anim, lv.pos, 0.25);
    push();
    translate(lv.x, lv.floorY);
    fill(26, 32, 34);
    stroke(solved ? color(110, 220, 150) : color(70, 84, 88));
    strokeWeight(1.2);
    rect(-9, -56, 18, 52, 3);
    noStroke();
    fill(8, 10, 12);
    rect(-1.5, -50, 3, 40, 1);
    for (let i = 0; i < 3; i++) {
      let ny = -46 + i * 16;
      fill(solved ? color(120, 235, 150) : color(110, 130, 135));
      rect(-8, ny - 1, 4, 2);
      rect(4, ny - 1, 4, 2);
    }
    let ky = -46 + lv.anim * 16;
    if (lv.flash > 0) {
      fill(255, 230, 160, lv.flash * 12);
      ellipse(0, ky, 22, 14);
    }
    fill(150, 110, 60);
    rect(-6, ky - 3, 12, 6, 2);
    stroke(190, 170, 120);
    strokeWeight(2);
    line(4, ky, 13, ky - 4);
    noStroke();
    fill(solved ? color(110, 225, 140) : color(200, 62, 52));
    ellipse(13, ky - 4, 5, 5);
    pop();
  }

  // Rusty Jaw Traps (bright gleaming steel so they're clearly readable on the floor!)
  for (let jt of this.jawTraps) {
    if (!this._lv9Explored(jt.x, jt.y - 6)) continue;
    push();
    translate(jt.x, jt.y);
    // Subtle pale danger rim on floor
    if (jt.state === 'armed') {
      fill(255, 150, 95, 42);
      ellipse(0, -3, 30, 10);
    }
    fill(46, 52, 58);
    ellipse(0, -1, 26, 5);
    let cl = jt.snapAnim;
    stroke(214, 224, 234);
    strokeWeight(2.0);
    for (let side of [-1, 1]) {
      let a = (side < 0) ? lerp(PI, PI * 1.5 - 0.28, cl) : lerp(0, -HALF_PI + 0.28, cl);
      let hx = side * 2, hy = -2;
      let ex = hx + cos(a) * 13, ey = hy + sin(a) * 13;
      line(hx, hy, ex, ey);
      for (let k = 1; k <= 4; k++) {
        let t  = k / 4.6;
        let px = lerp(hx, ex, t), py = lerp(hy, ey, t);
        // Teeth point perpendicular to the jaw, towards the opposite jaw
        line(px, py, px + side * sin(a) * 3.5, py - side * cos(a) * 3.5);
      }
    }
    noStroke();
    if (jt.state === 'armed' && (frameCount + Math.floor(jt.x)) % 85 < 14) {
      fill(255, 255, 240, 240);
      ellipse(5, -5, 4, 4);
    }
    pop();
  }

  // Mind Leeches (on ceilings & floors)
  for (let lc of this.leeches) {
    if (lc.dead || lc.state === 'latched') continue;
    if (!this._lv9Explored(lc.x, lc.y)) continue;
    this._drawLeech(lc.x, lc.y, lc.state === 'crawl' || lc.state === 'wiggle', lc.state === 'wiggle', lc.phase);
  }
};

SewerSideviewStage.prototype._drawLeech = function (x, y, onCeiling, wiggling, phase) {
  push();
  let jit = wiggling ? sin(frameCount * 1.6) * 2.2 : 0;
  translate(x + jit, y);
  if (onCeiling) scale(1, -1);
  let squish = 1 + sin(frameCount * 0.16 + phase) * 0.12;
  noStroke();
  // Luminous violet-magenta bioluminescent aura so ceiling leeches are easy to spot!
  fill(205, 115, 255, 76);
  ellipse(0, 0, 26 * squish, 16 / squish);
  fill(112, 52, 158);
  ellipse(0, 0, 17 * squish, 9 / squish);
  ellipse(-7 * squish, 1, 8, 6);
  fill(146, 78, 198);
  for (let i = -1; i <= 1; i++) ellipse(i * 4 * squish, -1.2, 4, 6.5);
  // Bright glowing bioluminescent spots
  fill(245, 200, 255, 225 + 30 * sin(frameCount * 0.2 + phase));
  ellipse(-3.5, -1.8, 3.0, 3.0);
  ellipse( 3.0, -1.5, 2.8, 2.8);
  // Feelers
  stroke(210, 145, 255);
  strokeWeight(1.4);
  line(7 * squish, -1, 11 * squish, -4);
  line(7 * squish, 0, 11 * squish, 2);
  noStroke();
  pop();
};

// World-space layer drawn AFTER the giant gators (latched leech, acid in front of the trapped Beast)
SewerSideviewStage.prototype._drawLv9Front = function () {
  let ts = this.tileSize;
  let cg = this.chaseGator;
  if (cg && (cg.state === 'trapped' || cg.state === 'falling')) {
    let ax = cg.pitC1 * ts, aw = (cg.pitC2 - cg.pitC1 + 1) * ts;
    let ay = (cg.floorRow + 2) * ts;
    noStroke();
    fill(40, 175, 62, 150);
    rect(ax, ay + 4, aw, ts * 2 - 4);
    fill(140, 255, 110, 190);
    rect(ax, ay + 2, aw, 3);
    for (let i = 0; i < 5; i++) {
      let bx = ax + ((i * 53 + frameCount * 0.6) % aw);
      ellipse(bx, ay + 6 + sin(frameCount * 0.15 + i) * 2, 4, 4);
    }
  }
  for (let lc of this.leeches) {
    if (!lc.dead && lc.state === 'latched') {
      push();
      let pulse = (sin(frameCount * 0.3) + 1) * 0.5;
      noStroke();
      fill(170, 90, 240, 50 + pulse * 60);
      ellipse(lc.x, lc.y, 22, 14);
      pop();
      this._drawLeech(lc.x, lc.y, false, true, lc.phase);
    }
  }
};

// Screen-space HUD overlays
SewerSideviewStage.prototype._drawLv9Hud = function () {
  if (this.leechTimer > 0) {
    push();
    noStroke();
    let a = 34 + 22 * sin(frameCount * 0.2);
    fill(110, 35, 150, a);
    rect(0, 0, width, height);
    fill(0, 0, 0, 150);
    rect(width / 2 - 190, 58, 380, 34, 6);
    fill(225, 165, 255);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(13);
    text('MIND LEECH — CONTROLS REVERSED!  SEEK THE LIGHT', width / 2, 69);
    textStyle(NORMAL);
    fill(70, 40, 90);
    rect(width / 2 - 160, 81, 320, 5, 2);
    fill(200, 130, 255);
    rect(width / 2 - 160, 81, 320 * (this.leechTimer / 230), 5, 2);
    pop();
  }

  let cg = this.chaseGator;
  if (cg && (cg.state === 'roar' || (cg.state === 'chase' && cg.chaseFrames < 80))) {
    push();
    noStroke();
    let a = 170 + 80 * sin(frameCount * 0.4);
    fill(255, 70, 55, a);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(30);
    text('RUN!', width / 2, 110);
    textStyle(NORMAL);
    pop();
  }
  if (cg && cg.state === 'caught' && cg.timer < 80) {
    push();
    noStroke();
    fill(0, 0, 0, 165);
    rect(0, height / 2 - 46, width, 92);
    fill(245, 65, 55);
    textStyle(BOLD);
    textSize(30);
    textAlign(CENTER, CENTER);
    text('THE BEAST CAUGHT YOU!', width / 2, height / 2 - 12);
    textStyle(NORMAL);
    fill(235, 225, 220);
    textSize(15);
    text('-1 HEART  ·  back in front of the cage...', width / 2, height / 2 + 22);
    pop();
  }
};
