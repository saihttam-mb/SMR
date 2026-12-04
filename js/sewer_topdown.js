// Super Mole Rat – Lab Escape
// Act 3 (Levels 10–12): Top-Down Sewer Chase ('SEWER_TOPDOWN')
// Features: 44px maze grid, 4/8-way movement + corner-sliding assist, 3-state Fog of War
// + 2D LOS raycasting + through-the-fog ripples & red eye glints, TopDownGator AI
// (PATROL/ALERT/CHARGE/STUNNED/FRIGHTENED), Mole Grates, Flush Valves, Stunning Sparks,
// Rampage Pills, Jetpack Hover-Dash, Hedgehog Parry, Skins (Cyber glows above fog).

const STD_TILE   = 44;
const STD_WALL   = 1;
const STD_FLOOR  = 0;
const STD_GRATE  = 2; // Mole-sized grate (mole rat passes, alligators blocked!)
const STD_SLUDGE = 3; // Sticky green sludge (slows walking; Jetpack Hover-Dash glides over)

function SewerTopdownStage(lvl) {
  this.levelNum = lvl; // 10, 11, or 12
  this.tileSize = STD_TILE;
  this.cols     = (lvl === 10) ? 23 : (lvl === 11 ? 27 : 31);
  this.rows     = (lvl === 10) ? 17 : (lvl === 11 ? 21 : 23);
  this.worldW   = this.cols * this.tileSize;
  this.worldH   = this.rows * this.tileSize;

  this.grid         = [];
  this.explored     = []; // 0 = unexplored, 1 = explored
  this.visible      = []; // 0 = out of LOS, 1 = in active LOS
  this.gators       = [];
  this.coins        = [];
  this.sparks       = []; // SparkItem pickups
  this.rampages     = []; // RampageItem pickups
  this.flushValves  = []; // { c, r, x, y, dirX, dirY, cooldown }
  this.waterWaves   = []; // active pressurized water jets
  this.sparkArcs    = []; // active electric arc flashes
  this.particles    = [];
  this.popups       = [];
  this.nestTiles    = []; // distant respawn nests for defeated gators
  this.floorTiles   = []; // cached floor coordinates for timed alligator spawns
  this.keyObj       = null;
  this.exitObj      = null;
  this.torchObj     = null; // Level 12 random Torch pickup -> reveals entire labyrinth!
  this.mapRevealed  = false;
  this.gatorSpawnTimer = 0; // timed alligator spawner (Normal: 20s, Hard: 15s)

  this.sidebarW = 164; // Dedicated right HUD sidebar so minimap NEVER covers the labyrinth!
  this.camX = 0;
  this.camY = 0;

  this.p = {
    x: 0, y: 0,
    w: 22, h: 22,
    facingAngle: 0, // radians
    moveAnim: 0,
    invincibleTimer: 0,
    sparkCharges: 1, // start with 1 spark charge on Act 3 so player can test immediately!
    maxSparks: 2,
    rampageTimer: 0,
    rampageCombo: 0,
    dashTimer: 0,    // Jetpack Hover-Dash burst (15 frames = 0.25s)
    dashCooldown: 0, // 240 frames = 4s
    dashDx: 1, dashDy: 0,
    hedgehogCd: 0    // 720 frames = 12s parry cooldown
  };

  this._buildMaze(lvl);
  let playW = width - this.sidebarW;
  this.camX = constrain(this.p.x - playW / 2, 0, max(0, this.worldW - playW));
  this.camY = constrain(this.p.y - (height + 66) / 2, -68, max(-68, this.worldH - height));
  this._computeLOS();
}

// ──────────────────────────────────
//  Deterministic Maze & Feature Placement (Levels 10, 11, 12)
// ──────────────────────────────────
SewerTopdownStage.prototype._buildMaze = function (lvl) {
  const rng = mulberry32(9000 + lvl * 313);
  this.grid     = [];
  this.explored = [];
  this.visible  = [];
  for (let r = 0; r < this.rows; r++) {
    let gRow = [], eRow = [], vRow = [];
    for (let c = 0; c < this.cols; c++) {
      gRow.push(STD_WALL);
      eRow.push(0);
      vRow.push(0);
    }
    this.grid.push(gRow);
    this.explored.push(eRow);
    this.visible.push(vRow);
  }

  // 1. Recursive backtracker on odd coordinates -> guaranteed fully connected maze
  const stack = [[1, 1]];
  this.grid[1][1] = STD_FLOOR;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];

  while (stack.length > 0) {
    let [cx, cy] = stack[stack.length - 1];
    let cands = [];
    for (let [dx, dy] of dirs) {
      let nx = cx + dx, ny = cy + dy;
      if (nx > 0 && nx < this.cols - 1 && ny > 0 && ny < this.rows - 1 && this.grid[ny][nx] === STD_WALL) {
        cands.push([nx, ny, cx + dx / 2, cy + dy / 2]);
      }
    }
    if (cands.length === 0) {
      stack.pop();
    } else {
      let pick = cands[Math.floor(rng() * cands.length)];
      this.grid[pick[3]][pick[2]] = STD_FLOOR;
      this.grid[pick[1]][pick[0]] = STD_FLOOR;
      stack.push([pick[0], pick[1]]);
    }
  }

  // 2. Braid extra loops (~18% of interior separating walls) for fair stealth & corner juking
  for (let r = 2; r < this.rows - 2; r++) {
    for (let c = 2; c < this.cols - 2; c++) {
      if (this.grid[r][c] !== STD_WALL) continue;
      let horizWall = (this.grid[r][c - 1] === STD_FLOOR && this.grid[r][c + 1] === STD_FLOOR &&
                       this.grid[r - 1][c] === STD_WALL  && this.grid[r + 1][c] === STD_WALL);
      let vertWall  = (this.grid[r - 1][c] === STD_FLOOR && this.grid[r + 1][c] === STD_FLOOR &&
                       this.grid[r][c - 1] === STD_WALL  && this.grid[r][c + 1] === STD_WALL);
      if ((horizWall || vertWall) && rng() < 0.19) {
        this.grid[r][c] = STD_FLOOR;
      }
    }
  }

  // 3. Punch Mole-Sized Grates through strategic dividing walls!
  let targetGrates = (lvl === 10) ? 7 : (lvl === 11 ? 9 : 12);
  let grateCands   = [];
  for (let r = 2; r < this.rows - 2; r++) {
    for (let c = 2; c < this.cols - 2; c++) {
      if (this.grid[r][c] !== STD_WALL) continue;
      let hSep = (this.grid[r][c - 1] === STD_FLOOR && this.grid[r][c + 1] === STD_FLOOR &&
                  this.grid[r - 1][c] === STD_WALL  && this.grid[r + 1][c] === STD_WALL);
      let vSep = (this.grid[r - 1][c] === STD_FLOOR && this.grid[r + 1][c] === STD_FLOOR &&
                  this.grid[r][c - 1] === STD_WALL  && this.grid[r][c + 1] === STD_WALL);
      if (hSep || vSep) grateCands.push([c, r]);
    }
  }
  for (let i = grateCands.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    let tmp = grateCands[i]; grateCands[i] = grateCands[j]; grateCands[j] = tmp;
  }
  let placedGrates = [];
  for (let [gc, gr] of grateCands) {
    if (placedGrates.length >= targetGrates) break;
    if (placedGrates.some(([oc, or]) => Math.hypot(oc - gc, or - gr) < 3.5)) continue;
    this.grid[gr][gc] = STD_GRATE;
    placedGrates.push([gc, gr]);
  }

  // Helper: collect all floor cells and dead-ends
  let floors   = [];
  let deadEnds = [];
  for (let r = 1; r < this.rows - 1; r++) {
    for (let c = 1; c < this.cols - 1; c++) {
      if (this.grid[r][c] !== STD_FLOOR) continue;
      floors.push([c, r]);
      let openN = 0;
      if (this.grid[r - 1][c] !== STD_WALL) openN++;
      if (this.grid[r + 1][c] !== STD_WALL) openN++;
      if (this.grid[r][c - 1] !== STD_WALL) openN++;
      if (this.grid[r][c + 1] !== STD_WALL) openN++;
      if (openN === 1 && !(c === 1 && r === 1)) deadEnds.push([c, r]);
    }
  }

  // 4. Spawn (top-left 1,1), Exit Hatch (bottom-right), Key (far corner/deep wing)
  let ts = this.tileSize;
  this.p.x = 1.5 * ts;
  this.p.y = 1.5 * ts;

  let exitC = this.cols - 2, exitR = this.rows - 2;
  this.grid[exitR][exitC] = STD_FLOOR;
  this.exitObj = { c: exitC, r: exitR, x: (exitC + 0.5) * ts, y: (exitR + 0.5) * ts };

  // Key placement:
  //   - Level 12: strictly on the LEFT side of the labyrinth (mid-left to bottom-left wing)
  //   - Levels 10–11: fresh location away from spawn, exit, and the old upper-right corner
  this.floorTiles = floors.slice();
  let keyCands = (lvl === 12)
    ? floors.filter(([c, r]) =>
        c <= Math.floor(this.cols * 0.35) &&
        r >= Math.floor(this.rows * 0.45) &&
        Math.hypot(c - 1, r - 1) > 7
      )
    : floors.filter(([c, r]) =>
        Math.hypot(c - 1, r - 1) > this.cols * 0.48 &&
        Math.hypot(c - exitC, r - exitR) > 6 &&
        !(c > this.cols * 0.70 && r < this.rows * 0.35)
      );
  if (keyCands.length === 0) {
    keyCands = floors.filter(([c, r]) => Math.hypot(c - 1, r - 1) > this.cols * 0.45 && Math.hypot(c - exitC, r - exitR) > 5);
  }
  let kCell = (keyCands.length > 0) ? keyCands[Math.floor(Math.random() * keyCands.length)] : [1, this.rows - 2];
  this.keyObj = { c: kCell[0], r: kCell[1], x: (kCell[0] + 0.5) * ts, y: (kCell[1] + 0.5) * ts, collected: false };

  // Level 12: Place a random Torch pickup that reveals the ENTIRE labyrinth when collected!
  if (lvl === 12) {
    let tCands = floors.filter(([c, r]) =>
      Math.hypot(c - 1, r - 1) >= 5 &&
      Math.hypot(c - exitC, r - exitR) >= 4 &&
      !(c === kCell[0] && r === kCell[1])
    );
    if (tCands.length > 0) {
      let tCell = tCands[Math.floor(Math.random() * tCands.length)];
      this.torchObj = { c: tCell[0], r: tCell[1], x: (tCell[0] + 0.5) * ts, y: (tCell[1] + 0.5) * ts, collected: false };
    }
  }

  // 5. Paired Sludge Puddles across Levels 10–12 (2 adjacent sludge tiles so slowdown is clearly felt!)
  let sludgePairTarget = (lvl === 10) ? 3 : (lvl === 11 ? 4 : 5);
  let pairCands = [];
  let isSludgeSafe = (c, r) => (
    this.grid[r] && this.grid[r][c] === STD_FLOOR &&
    Math.hypot(c - 1, r - 1) > 4 &&
    Math.hypot(c - exitC, r - exitR) > 3 &&
    !(c === kCell[0] && r === kCell[1]) &&
    !(this.torchObj && c === this.torchObj.c && r === this.torchObj.r)
  );
  for (let [sc, sr] of floors) {
    if (!isSludgeSafe(sc, sr)) continue;
    if (isSludgeSafe(sc + 1, sr)) pairCands.push([[sc, sr], [sc + 1, sr]]);
    if (isSludgeSafe(sc, sr + 1)) pairCands.push([[sc, sr], [sc, sr + 1]]);
  }
  for (let i = pairCands.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    let tmp = pairCands[i]; pairCands[i] = pairCands[j]; pairCands[j] = tmp;
  }
  let placedPairs = [];
  for (let [[c1, r1], [c2, r2]] of pairCands) {
    if (placedPairs.length >= sludgePairTarget) break;
    if (this.grid[r1][c1] !== STD_FLOOR || this.grid[r2][c2] !== STD_FLOOR) continue;
    if (placedPairs.some(([pc, pr]) => Math.hypot(pc - c1, pr - r1) < 5)) continue;
    this.grid[r1][c1] = STD_SLUDGE;
    this.grid[r2][c2] = STD_SLUDGE;
    placedPairs.push([c1, r1]);
  }

  // 6. Omnidirectional Flush Valves across Levels 10–12 (only 2–3 per labyrinth; blast in ALL open directions!)
  let valveTarget = (lvl === 10) ? 2 : 3;
  let vCands = floors.filter(([c, r]) => {
    if (Math.hypot(c - 1, r - 1) < 5) return false;
    if (this.grid[r][c] !== STD_FLOOR) return false;
    if (c === kCell[0] && r === kCell[1]) return false;
    let openDirs = 0;
    for (let [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (this.grid[r + dy] && this.grid[r + dy][c + dx] !== STD_WALL) openDirs++;
    }
    return openDirs >= 2;
  });
  for (let i = vCands.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    let tmp = vCands[i]; vCands[i] = vCands[j]; vCands[j] = tmp;
  }
  // Prefer 3-way / 4-way junctions first so the all-direction blast feels awesome!
  vCands.sort((a, b) => {
    let cnt = ([c, r]) => [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy]) => this.grid[r+dy] && this.grid[r+dy][c+dx] !== STD_WALL).length;
    return cnt(b) - cnt(a);
  });
  for (let [vc, vr] of vCands) {
    if (this.flushValves.length >= valveTarget) break;
    if (this.flushValves.some(v => Math.hypot(v.c - vc, v.r - vr) < 7)) continue;
    this.flushValves.push({
      c: vc, r: vr,
      x: (vc + 0.5) * ts, y: (vr + 0.5) * ts,
      cooldown: 0
    });
  }

  // 7. Stunning Spark Pickups (3–5 scattered across corridors)
  let sparkTarget = (lvl === 10) ? 4 : (lvl === 11 ? 5 : 6);
  let spCands = floors.filter(([c, r]) => Math.hypot(c - 1, r - 1) > 3 && !(c === kCell[0] && r === kCell[1]));
  for (let i = spCands.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    let tmp = spCands[i]; spCands[i] = spCands[j]; spCands[j] = tmp;
  }
  for (let [sc, sr] of spCands) {
    if (this.sparks.length >= sparkTarget) break;
    if (this.sparks.some(s => Math.hypot(s.c - sc, s.r - sr) < 5)) continue;
    this.sparks.push({ c: sc, r: sr, x: (sc + 0.5) * ts, y: (sr + 0.5) * ts, collected: false });
  }

  // 8. Rampage Pills (Lv 11: 2 pills, Lv 12: 3 pills, placed in risky dead-ends!)
  let rampTarget = (lvl === 10) ? 0 : (lvl === 11 ? 2 : 3);
  let rPool = deadEnds.filter(([c, r]) => Math.hypot(c - 1, r - 1) > 5 && !(c === kCell[0] && r === kCell[1]));
  if (rPool.length < rampTarget) rPool = rPool.concat(spCands);
  for (let [rc, rr] of rPool) {
    if (this.rampages.length >= rampTarget) break;
    if (this.rampages.some(rp => Math.hypot(rp.c - rc, rp.r - rr) < 6)) continue;
    this.rampages.push({ c: rc, r: rr, x: (rc + 0.5) * ts, y: (rr + 0.5) * ts, collected: false });
  }

  // 9. Collectible Coins (26–38 spread through corridors & dead-end stashes)
  let coinTarget = (lvl === 10) ? 26 : (lvl === 11 ? 32 : 38);
  let cPool = floors.filter(([c, r]) =>
    !(c === 1 && r === 1) && !(c === exitC && r === exitR) && !(c === kCell[0] && r === kCell[1])
  );
  for (let i = cPool.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    let tmp = cPool[i]; cPool[i] = cPool[j]; cPool[j] = tmp;
  }
  for (let [cc, cr] of cPool) {
    if (this.coins.length >= coinTarget) break;
    if (this.coins.some(cn => Math.hypot(cn.c - cc, cn.r - cr) < 2.1)) continue;
    this.coins.push({ c: cc, r: cr, x: (cc + 0.5) * ts, y: (cr + 0.5) * ts, collected: false, phase: rng() * TWO_PI });
  }

  // 10. Alligators (Lv 10: 2, Lv 11: 3, Lv 12: 5) placed safely far from spawn
  let gatorCount = (lvl === 10) ? 2 : (lvl === 11 ? 3 : 5);
  let gCands = floors.filter(([c, r]) => Math.hypot(c - 1, r - 1) > 8);
  for (let i = gCands.length - 1; i > 0; i--) {
    let j = Math.floor(rng() * (i + 1));
    let tmp = gCands[i]; gCands[i] = gCands[j]; gCands[j] = tmp;
  }
  for (let [gc, gr] of gCands) {
    if (this.gators.length >= gatorCount) break;
    if (this.gators.some(g => Math.hypot(g.x / ts - gc, g.y / ts - gr) < 5)) continue;
    this.nestTiles.push([gc, gr]);
    this.gators.push(this._makeGator(gc, gr));
  }
};

SewerTopdownStage.prototype._makeGator = function (c, r) {
  let ts = this.tileSize;
  return {
    x: (c + 0.5) * ts,
    y: (r + 0.5) * ts,
    dx: 1, dy: 0,
    angle: 0,
    state: 'PATROL', // 'PATROL' | 'ALERT' | 'CHARGE' | 'PAUSE' | 'STUNNED' | 'FRIGHTENED' | 'RESPAWNING'
    timer: 0,
    reAlertCd: 0,
    respawnTimer: 0,
    ripplePhase: random(TWO_PI)
  };
};

// ──────────────────────────────────
//  Collision, LOS Raycasting & Actions
// ──────────────────────────────────
SewerTopdownStage.prototype._isSolidForPlayer = function (c, r) {
  if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return true;
  return this.grid[r][c] === STD_WALL;
};

SewerTopdownStage.prototype._isSolidForGator = function (c, r) {
  if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return true;
  // Alligators CANNOT pass through walls OR Mole-Sized Grates!
  return (this.grid[r][c] === STD_WALL || this.grid[r][c] === STD_GRATE);
};

SewerTopdownStage.prototype._hasLineOfSight = function (x1, y1, x2, y2) {
  let d = Math.hypot(x2 - x1, y2 - y1);
  let steps = Math.ceil(d / 12);
  let ts = this.tileSize;
  for (let i = 1; i < steps; i++) {
    let t = i / steps;
    let c = Math.floor((x1 + (x2 - x1) * t) / ts);
    let r = Math.floor((y1 + (y2 - y1) * t) / ts);
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return false;
    if (this.grid[r][c] === STD_WALL) return false;
  }
  return true;
};

SewerTopdownStage.prototype._computeLOS = function () {
  for (let r = 0; r < this.rows; r++) {
    for (let c = 0; c < this.cols; c++) this.visible[r][c] = 0;
  }
  let p = this.p;
  let ts = this.tileSize;
  let rampMul = (p.rampageTimer > 0) ? 1.40 : 1.0;
  let ambRad  = 200 * rampMul;
  let coneRad = 285 * rampMul;
  const numRays = 72;

  for (let i = 0; i < numRays; i++) {
    let ang = (i / numRays) * TWO_PI;
    // Narrow difference to player facingAngle -> forward flashlight cone extends further!
    let diff = abs(atan2(sin(ang - p.facingAngle), cos(ang - p.facingAngle)));
    let maxDist = (diff < 0.62) ? coneRad : ambRad;
    let dx = cos(ang), dy = sin(ang);
    for (let distPx = 0; distPx <= maxDist; distPx += 14) {
      let wx = p.x + dx * distPx;
      let wy = p.y + dy * distPx;
      let c  = Math.floor(wx / ts);
      let r  = Math.floor(wy / ts);
      if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) break;
      this.visible[r][c]  = 1;
      this.explored[r][c] = 1;
      if (this.grid[r][c] === STD_WALL) break;
    }
  }
};

SewerTopdownStage.prototype._spawnFx = function (x, y, col, count, spread) {
  spread = spread || 3.2;
  for (let i = 0; i < count; i++) {
    if (this.particles.length >= 110) this.particles.shift();
    this.particles.push({
      x: x, y: y,
      vx: random(-spread, spread),
      vy: random(-spread, spread),
      col: col,
      size: random(3.5, 7.5),
      life: int(random(16, 32)),
      maxLife: 32
    });
  }
};

SewerTopdownStage.prototype._spawnPopup = function (x, y, txt, col, sz) {
  if (this.popups.length >= 20) this.popups.shift();
  this.popups.push({ x: x, y: y, txt: txt, col: col || [255, 230, 80], sz: sz || 15, life: 54 });
};

// Space -> Fire Stunning Spark (3.5-tile forward electric arc)
SewerTopdownStage.prototype.fireSpark = function () {
  let p = this.p;
  if (p.sparkCharges <= 0) {
    this._spawnPopup(p.x, p.y - 20, 'NO SPARKS!', [170, 190, 220], 12);
    return;
  }
  p.sparkCharges--;
  let range = 3.5 * this.tileSize; // 154 px
  let endX  = p.x + cos(p.facingAngle) * range;
  let endY  = p.y + sin(p.facingAngle) * range;
  this.sparkArcs.push({ x1: p.x, y1: p.y, x2: endX, y2: endY, life: 16 });
  this._spawnFx(p.x + cos(p.facingAngle) * 24, p.y + sin(p.facingAngle) * 24, [100, 225, 255], 12, 4.0);

  let hitAny = false;
  for (let g of this.gators) {
    if (g.state === 'RESPAWNING') continue;
    let d   = dist(p.x, p.y, g.x, g.y);
    if (d > range + 22) continue;
    let ang = atan2(g.y - p.y, g.x - p.x);
    let diff = abs(atan2(sin(ang - p.facingAngle), cos(ang - p.facingAngle)));
    if (diff < 0.72 && this._hasLineOfSight(p.x, p.y, g.x, g.y)) {
      g.state = 'STUNNED';
      g.timer = 240; // 4.0 seconds
      hitAny  = true;
      this._spawnFx(g.x, g.y, [90, 220, 255], 16, 4.5);
      this._spawnPopup(g.x, g.y - 20, 'STUNNED!', [100, 235, 255], 15);
    }
  }
  if (hitAny) score += 75;
};

// Shift -> Jetpack Hover-Dash (0.25s burst, 4s cooldown)
SewerTopdownStage.prototype.triggerHoverDash = function () {
  let p = this.p;
  if (!hasJetpack || p.dashCooldown > 0 || p.dashTimer > 0) return;
  p.dashTimer    = 15;  // 0.25s
  p.dashCooldown = 240; // 4s
  p.dashDx       = cos(p.facingAngle);
  p.dashDy       = sin(p.facingAngle);
  this._spawnFx(p.x, p.y, [255, 170, 50], 12, 4.0);
  this._spawnPopup(p.x, p.y - 22, 'HOVER-DASH!', [95, 225, 255], 13);
};

// E -> Trigger nearby Flush Valve manually
SewerTopdownStage.prototype.triggerNearbyValve = function () {
  let p = this.p;
  for (let v of this.flushValves) {
    if (v.cooldown <= 0 && dist(p.x, p.y, v.x, v.y) < 42) {
      this._activateFlushValve(v);
      return;
    }
  }
};

SewerTopdownStage.prototype._activateFlushValve = function (v) {
  v.cooldown = 900; // 15s cooldown
  // Fan pressurized water waves out in ALL open cardinal directions!
  for (let [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (!this._isSolidForPlayer(v.c + dx, v.r + dy)) {
      this.waterWaves.push({
        x: v.x, y: v.y,
        dx: dx, dy: dy,
        life: 28,
        distLeft: 5.5 * this.tileSize
      });
    }
  }
  this._spawnFx(v.x, v.y, [80, 200, 255], 20, 4.6);
  this._spawnPopup(v.x, v.y - 22, 'ALL-WAY FLUSH BLAST!', [95, 220, 255], 15);
};

SewerTopdownStage.prototype._damagePlayer = function () {
  let p = this.p;
  if (p.invincibleTimer > 0) return;
  if (babyMoleRat > 0) {
    babyMoleRat = max(0, babyMoleRat - 1);
    p.invincibleTimer = 85;
    this._spawnFx(p.x, p.y, [255, 180, 210], 14, 4.0);
    this._spawnPopup(p.x, p.y - 22, 'BABY SAVED YOU!', [255, 180, 210], 14);
  } else {
    lives--;
    p.invincibleTimer = 95;
    this._spawnFx(p.x, p.y, [255, 65, 65], 16, 4.5);
    if (hasJetpack) {
      hasJetpack = false;
      p.dashTimer = 0;
      this._spawnFx(p.x, p.y, [255, 220, 80], 16, 5.0);
      this._spawnPopup(p.x, p.y - 34, 'JETPACK DAMAGED!', [255, 95, 70], 16);
    }
  }
};

// ──────────────────────────────────
//  Update Loop (60 Hz)
// ──────────────────────────────────
SewerTopdownStage.prototype.update = function () {
  let p  = this.p;
  let ts = this.tileSize;
  let hw = p.w / 2, hh = p.h / 2;

  // ── Input & Corner-Sliding Movement ────────────────────────────────────
  let ix = (keyIsDown(RIGHT_ARROW) || keyIsDown(68) ? 1 : 0) -
           (keyIsDown(LEFT_ARROW)  || keyIsDown(65) ? 1 : 0);
  let iy = (keyIsDown(DOWN_ARROW)  || keyIsDown(83) ? 1 : 0) -
           (keyIsDown(UP_ARROW)    || keyIsDown(87) ? 1 : 0);

  let pillMul  = (speedPillLevel === 1) ? 1.15 : (speedPillLevel >= 2 ? 1.30 : 1.0);
  let rampSpd  = (p.rampageTimer > 0) ? 1.20 : 1.0;
  let curC     = Math.floor(p.x / ts), curR = Math.floor(p.y / ts);
  let onSludge = (this.grid[curR] && this.grid[curR][curC] === STD_SLUDGE);
  let spd      = 3.45 * pillMul * rampSpd * (onSludge && p.dashTimer <= 0 ? 0.52 : 1.0);

  let vx = 0, vy = 0;
  if (p.dashTimer > 0) {
    p.dashTimer--;
    vx = p.dashDx * (spd * 2.25);
    vy = p.dashDy * (spd * 2.25);
    if (simFrame % 2 === 0) this._spawnFx(p.x, p.y, [255, 165, 45], 2, 1.8);
  } else if (ix !== 0 || iy !== 0) {
    let mag = Math.hypot(ix, iy);
    vx = (ix / mag) * spd;
    vy = (iy / mag) * spd;
    p.facingAngle = atan2(vy, vx);
    p.moveAnim += 0.34;
  }

  // Axis-separated movement with smooth corner-sliding assist
  let canStand = (nx, ny) => {
    let c1 = Math.floor((nx - hw) / ts), c2 = Math.floor((nx + hw) / ts);
    let r1 = Math.floor((ny - hh) / ts), r2 = Math.floor((ny + hh) / ts);
    return !this._isSolidForPlayer(c1, r1) && !this._isSolidForPlayer(c2, r1) &&
           !this._isSolidForPlayer(c1, r2) && !this._isSolidForPlayer(c2, r2);
  };

  if (vx !== 0) {
    if (canStand(p.x + vx, p.y)) {
      p.x += vx;
    } else if (iy === 0) {
      // Corner-slide vertically toward open lane center
      let tileCenterY = (Math.floor(p.y / ts) + 0.5) * ts;
      let diffY = tileCenterY - p.y;
      if (abs(diffY) > 1 && abs(diffY) <= 15) {
        let nudge = Math.sign(diffY) * min(abs(diffY), 2.8);
        if (canStand(p.x, p.y + nudge)) p.y += nudge;
      }
    }
  }
  if (vy !== 0) {
    if (canStand(p.x, p.y + vy)) {
      p.y += vy;
    } else if (ix === 0) {
      // Corner-slide horizontally toward open lane center
      let tileCenterX = (Math.floor(p.x / ts) + 0.5) * ts;
      let diffX = tileCenterX - p.x;
      if (abs(diffX) > 1 && abs(diffX) <= 15) {
        let nudge = Math.sign(diffX) * min(abs(diffX), 2.8);
        if (canStand(p.x + nudge, p.y)) p.x += nudge;
      }
    }
  }

  // Cooldowns & Rampage Timer
  if (p.invincibleTimer > 0) p.invincibleTimer--;
  if (p.dashCooldown    > 0) p.dashCooldown--;
  if (p.hedgehogCd      > 0) p.hedgehogCd--;

  if (p.rampageTimer > 0) {
    p.rampageTimer--;
    if (simFrame % 3 === 0) {
      this._spawnFx(p.x + random(-10, 10), p.y + random(-10, 10),
        (p.rampageTimer < 120 && frameCount % 8 < 4) ? [255, 255, 255] : [255, 65, 165], 1, 1.8);
    }
    if (p.rampageTimer === 0) {
      p.rampageCombo = 0;
      for (let g of this.gators) {
        if (g.state === 'FRIGHTENED') g.state = 'PATROL';
      }
    }
  }

  // Skin cosmetic trails
  if ((vx !== 0 || vy !== 0) && simFrame % 5 === 0) {
    if (equippedSkin === 'cyber')  this._spawnFx(p.x, p.y, [0, 245, 212], 1, 1.2);
    if (equippedSkin === 'albino') this._spawnFx(p.x, p.y, [255, 200, 220], 1, 1.2);
  }

  // ── Pickups: Coins, Sparks, Rampage Pills, Key, Flush Valves, Exit ─────
  for (let c of this.coins) {
    if (!c.collected && dist(p.x, p.y, c.x, c.y) < 24) {
      c.collected = true;
      coins++;
      score += 25;
      if (typeof JungleSFX !== 'undefined') JungleSFX.coinPickup();
      this._spawnFx(c.x, c.y, [255, 225, 65], 6, 2.8);
      this._spawnPopup(c.x, c.y - 12, '+1', [255, 225, 65], 13);
    }
  }
  for (let s of this.sparks) {
    if (!s.collected && p.sparkCharges < p.maxSparks && dist(p.x, p.y, s.x, s.y) < 26) {
      s.collected = true;
      p.sparkCharges++;
      this._spawnFx(s.x, s.y, [95, 225, 255], 12, 3.8);
      this._spawnPopup(s.x, s.y - 16, '+1 SPARK [SPACE]', [100, 235, 255], 13);
    }
  }
  for (let rp of this.rampages) {
    if (!rp.collected && dist(p.x, p.y, rp.x, rp.y) < 26) {
      rp.collected    = true;
      p.rampageTimer  = 480; // 8 seconds!
      p.rampageCombo  = 0;
      this._spawnFx(rp.x, rp.y, [255, 65, 170], 22, 5.0);
      this._spawnPopup(rp.x, rp.y - 20, 'RAMPAGE MODE! HUNT GATORS!', [255, 95, 190], 17);
      for (let g of this.gators) {
        if (g.state !== 'RESPAWNING' && g.state !== 'STUNNED') g.state = 'FRIGHTENED';
      }
    }
  }
  for (let v of this.flushValves) {
    if (v.cooldown > 0) v.cooldown--;
    else if (dist(p.x, p.y, v.x, v.y) < 24) {
      this._activateFlushValve(v);
    }
  }
  if (this.keyObj && !this.keyObj.collected && dist(p.x, p.y, this.keyObj.x, this.keyObj.y) < 26) {
    this.keyObj.collected = true;
    hasKey = true;
    this._spawnFx(this.keyObj.x, this.keyObj.y, [255, 220, 45], 18, 4.5);
    this._spawnPopup(this.keyObj.x, this.keyObj.y - 20, 'EXIT KEY FOUND!', [255, 225, 70], 16);
  }
  if (this.torchObj && !this.torchObj.collected && dist(p.x, p.y, this.torchObj.x, this.torchObj.y) < 26) {
    this.torchObj.collected = true;
    this.mapRevealed = true;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) this.explored[r][c] = 1;
    }
    score += 250;
    if (typeof JungleSFX !== 'undefined') JungleSFX.coinPickup();
    this._spawnFx(this.torchObj.x, this.torchObj.y, [255, 195, 65], 24, 5.2);
    this._spawnPopup(this.torchObj.x, this.torchObj.y - 22, 'TORCH FOUND — WHOLE LABYRINTH REVEALED!', [255, 215, 85], 15);
  }
  if (this.exitObj && dist(p.x, p.y, this.exitObj.x, this.exitObj.y) < 30) {
    if (hasKey) {
      finalTime = int((millis() - startTime) / 1000);
      timeBonus = 0;
      score    += (this.levelNum === 12 ? 1500 : 750);
      if (score > highScore) {
        highScore = score;
        localStorage.setItem('smr_highscore', str(highScore));
        newHighScoreSet = true;
      }
      gameState = 'levelComplete';
      return;
    } else if (simFrame % 45 === 0) {
      this._spawnPopup(this.exitObj.x, this.exitObj.y - 24, 'NEED EXIT KEY!', [255, 110, 90], 14);
    }
  }

  // ── Pressurized Flush Water Waves ──────────────────────────────────────
  for (let i = this.waterWaves.length - 1; i >= 0; i--) {
    let w = this.waterWaves[i];
    let step = 9.5;
    let nx = w.x + w.dx * step, ny = w.y + w.dy * step;
    let nc = Math.floor(nx / ts), nr = Math.floor(ny / ts);
    if (this._isSolidForPlayer(nc, nr) || w.distLeft <= 0 || w.life <= 0) {
      this.waterWaves.splice(i, 1);
      continue;
    }
    w.x = nx; w.y = ny; w.distLeft -= step; w.life--;
    this._spawnFx(w.x, w.y, [110, 220, 255], 2, 2.5);

    for (let g of this.gators) {
      if (g.state === 'RESPAWNING') continue;
      if (dist(w.x, w.y, g.x, g.y) < 34) {
        // Shove alligator 4-5 tiles down the corridor and STUN for 2.5s!
        for (let k = 0; k < 5; k++) {
          let tx = g.x + w.dx * (ts * 0.85), ty = g.y + w.dy * (ts * 0.85);
          if (!this._isSolidForGator(Math.floor(tx / ts), Math.floor(ty / ts))) {
            g.x = tx; g.y = ty;
          } else break;
        }
        g.state = 'STUNNED';
        g.timer = 150; // 2.5s
        this._spawnPopup(g.x, g.y - 18, 'FLUSHED! 2.5s STUN', [110, 230, 255], 14);
      }
    }
  }

  // ── Alligator AI State Machine ─────────────────────────────────────────
  let diffSpd = (difficulty === 'easy') ? 0.78 : (difficulty === 'hard' ? 1.15 : 1.0);
  let baseGatorSpd = 3.45 * diffSpd;
  let turnPauseFrames = (this.levelNum === 12) ? 24 : 36; // faster alert recovery on Lv 12!

  for (let g of this.gators) {
    if (g.state === 'RESPAWNING') {
      g.respawnTimer--;
      if (g.respawnTimer <= 0) {
        // Respawn at nest furthest from player
        let bestNest = this.nestTiles[0] || [this.cols - 2, this.rows - 2];
        let bestD = -1;
        for (let n of this.nestTiles) {
          let d = Math.hypot((n[0] + 0.5) * ts - p.x, (n[1] + 0.5) * ts - p.y);
          if (d > bestD) { bestD = d; bestNest = n; }
        }
        g.x = (bestNest[0] + 0.5) * ts;
        g.y = (bestNest[1] + 0.5) * ts;
        g.state = (p.rampageTimer > 0) ? 'FRIGHTENED' : 'PATROL';
      }
      continue;
    }

    if (g.state === 'STUNNED') {
      g.timer--;
      if (g.timer <= 0) g.state = (p.rampageTimer > 0) ? 'FRIGHTENED' : 'PATROL';
      continue;
    }

    let dToP = dist(g.x, g.y, p.x, p.y);
    let seesP = (dToP < 270) && this._hasLineOfSight(g.x, g.y, p.x, p.y);
    if (g.reAlertCd > 0) g.reAlertCd--;

    if (p.rampageTimer > 0 && g.state !== 'FRIGHTENED') {
      g.state = 'FRIGHTENED';
    }

    let gc = Math.floor(g.x / ts), gr = Math.floor(g.y / ts);
    let laneX = (gc + 0.5) * ts, laneY = (gr + 0.5) * ts;

    if (g.state === 'FRIGHTENED') {
      this._moveGatorMaze(g, baseGatorSpd * 0.85, true); // flee away from player
    } else if (g.state === 'PATROL') {
      this._moveGatorMaze(g, baseGatorSpd * 0.75, false, seesP);
      if (seesP && g.reAlertCd <= 0) {
        // Pick an actually OPEN cardinal corridor direction toward player (never lock into a wall corner!)
        let prefX = (p.x >= g.x) ? 1 : -1;
        let prefY = (p.y >= g.y) ? 1 : -1;
        let candidates = (abs(p.x - g.x) >= abs(p.y - g.y))
          ? [[prefX, 0], [0, prefY]]
          : [[0, prefY], [prefX, 0]];
        let openDir = null;
        for (let [cdx, cdy] of candidates) {
          if (!this._isSolidForGator(gc + cdx, gr + cdy)) {
            openDir = [cdx, cdy];
            break;
          }
        }
        if (openDir) {
          g.state = 'ALERT';
          g.timer = 24; // 0.4s telegraph
          g.dx    = openDir[0];
          g.dy    = openDir[1];
          g.angle = atan2(g.dy, g.dx);
        }
      }
    } else if (g.state === 'ALERT') {
      // Smoothly center onto corridor lane during alert so charge never snags on corners
      if (g.dx !== 0) g.y = lerp(g.y, laneY, 0.25);
      if (g.dy !== 0) g.x = lerp(g.x, laneX, 0.25);
      g.timer--;
      if (g.timer <= 0) g.state = 'CHARGE';
    } else if (g.state === 'CHARGE') {
      // Keep centered in corridor lane so alligator glides cleanly past wall edges
      if (g.dx !== 0) g.y = lerp(g.y, laneY, 0.32);
      if (g.dy !== 0) g.x = lerp(g.x, laneX, 0.32);

      let cSpd = baseGatorSpd * 1.35;
      let nx = g.x + g.dx * cSpd;
      let ny = g.y + g.dy * cSpd;
      let leadC = Math.floor((nx + g.dx * 16) / ts);
      let leadR = Math.floor((ny + g.dy * 16) / ts);
      if (this._isSolidForGator(leadC, leadR)) {
        g.x = laneX; g.y = laneY;
        g.state = 'PAUSE';
        g.timer = turnPauseFrames;
      } else {
        g.x = nx; g.y = ny;
        // Lost LOS around a corner -> pause to turn
        if (!seesP && abs((g.x % ts) - ts * 0.5) < 5 && abs((g.y % ts) - ts * 0.5) < 5) {
          g.state = 'PAUSE';
          g.timer = turnPauseFrames;
        }
      }
    } else if (g.state === 'PAUSE') {
      g.timer--;
      if (g.timer <= 0) {
        g.state     = 'PATROL';
        g.reAlertCd = 42; // gives gator time to round the corner before re-charging
      }
    }

    // Player vs Gator Contact
    if (dist(p.x, p.y, g.x, g.y) < 25) {
      if (g.state === 'FRIGHTENED') {
        // Rampage Hunt KO! Escalating +200 -> +400 -> +600 + 3..5 Coins!
        p.rampageCombo++;
        let pts   = min(p.rampageCombo, 3) * 200;
        let bonusC = int(random(3, 6));
        score += pts;
        coins += bonusC;
        hitstopFrames = 2;
        g.state        = 'RESPAWNING';
        g.respawnTimer = 720; // 12s respawn at distant nest
        this._spawnFx(g.x, g.y, [100, 245, 255], 20, 5.0);
        this._spawnPopup(g.x, g.y - 16, 'CHOMPED! +' + pts + '  +' + bonusC + 'C', [255, 225, 70], 16);
      } else if (hasHedgehogSuit && g.state === 'CHARGE' && p.hedgehogCd <= 0) {
        // Hedgehog Suit Parry! Auto-deflects & stuns charging gator for 2.0s (12s CD)
        g.state      = 'STUNNED';
        g.timer      = 120;
        p.hedgehogCd = 720;
        this._spawnFx(g.x, g.y, [235, 185, 105], 18, 5.0);
        this._spawnPopup(p.x, p.y - 24, 'QUILL PARRY! 2s STUN', [245, 195, 110], 15);
      } else if (p.dashTimer <= 0) {
        this._damagePlayer();
      }
    }
  }

  // ── Timed Alligator Reinforcements (Normal: every 20s, Hard: every 15s) ──
  let spawnInterval = (difficulty === 'hard') ? (15 * 60) : (difficulty === 'normal' ? (20 * 60) : 0);
  let maxGators     = (difficulty === 'hard') ? 18 : 14;
  if (spawnInterval > 0 && this.gators.length < maxGators) {
    this.gatorSpawnTimer++;
    if (this.gatorSpawnTimer >= spawnInterval) {
      this.gatorSpawnTimer = 0;
      let pC = Math.floor(p.x / ts), pR = Math.floor(p.y / ts);
      let farPool = this.floorTiles.filter(([c, r]) => Math.hypot(c - pC, r - pR) >= 8);
      if (farPool.length === 0) farPool = this.nestTiles;
      if (farPool.length > 0) {
        let [sc, sr] = farPool[Math.floor(Math.random() * farPool.length)];
        let ng = this._makeGator(sc, sr);
        if (p.rampageTimer > 0) ng.state = 'FRIGHTENED';
        this.gators.push(ng);
        if (typeof JungleSFX !== 'undefined' && JungleSFX.beastRoar) JungleSFX.beastRoar(0.55);
        this._spawnPopup(p.x, p.y - 28, '⚠ NEW ALLIGATOR IN THE LABYRINTH!', [255, 110, 90], 14);
      }
    }
  }

  // ── LOS, Camera, FX & Game Over Check ──────────────────────────────────
  this._computeLOS();
  let playW = width - this.sidebarW;
  let tCamX = constrain(p.x - playW / 2, 0, max(0, this.worldW - playW));
  let tCamY = constrain(p.y - (height + 66) / 2, -68, max(-68, this.worldH - height));
  this.camX = lerp(this.camX, tCamX, 0.16);
  this.camY = lerp(this.camY, tCamY, 0.16);

  for (let i = this.sparkArcs.length - 1; i >= 0; i--) {
    this.sparkArcs[i].life--;
    if (this.sparkArcs[i].life <= 0) this.sparkArcs.splice(i, 1);
  }
  for (let i = this.particles.length - 1; i >= 0; i--) {
    let pt = this.particles[i];
    pt.x += pt.vx; pt.y += pt.vy; pt.vx *= 0.94; pt.vy *= 0.94; pt.life--;
    if (pt.life <= 0) this.particles.splice(i, 1);
  }
  for (let i = this.popups.length - 1; i >= 0; i--) {
    let pp = this.popups[i];
    pp.y -= 0.85; pp.life--;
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

SewerTopdownStage.prototype._moveGatorMaze = function (g, spd, fleePlayer, chasePlayer) {
  let ts = this.tileSize;
  let gc = Math.floor(g.x / ts), gr = Math.floor(g.y / ts);
  let cx = (gc + 0.5) * ts, cy = (gr + 0.5) * ts;
  let nearCenter = (abs(g.x - cx) <= spd + 1.5 && abs(g.y - cy) <= spd + 1.5);

  if (nearCenter) {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let valid = dirs.filter(([dx, dy]) => !this._isSolidForGator(gc + dx, gr + dy));
    if (valid.length > 1) {
      // Avoid immediate U-turn unless fleeing directly away or chasing around a corner
      let noBack = valid.filter(([dx, dy]) => !(dx === -g.dx && dy === -g.dy));
      if (noBack.length > 0 && !fleePlayer && !chasePlayer) valid = noBack;
    }
    if (valid.length > 0) {
      let chosen;
      if (fleePlayer) {
        // Choose corridor maximizing distance from player
        valid.sort((a, b) => {
          let da = Math.hypot((gc + a[0] + 0.5) * ts - this.p.x, (gr + a[1] + 0.5) * ts - this.p.y);
          let db = Math.hypot((gc + b[0] + 0.5) * ts - this.p.x, (gr + b[1] + 0.5) * ts - this.p.y);
          return db - da;
        });
        chosen = valid[0];
      } else if (chasePlayer) {
        // Steer cleanly around corners toward player
        valid.sort((a, b) => {
          let da = Math.hypot((gc + a[0] + 0.5) * ts - this.p.x, (gr + a[1] + 0.5) * ts - this.p.y);
          let db = Math.hypot((gc + b[0] + 0.5) * ts - this.p.x, (gr + b[1] + 0.5) * ts - this.p.y);
          return da - db;
        });
        chosen = valid[0];
      } else {
        // If current dir is blocked OR at intersection (3+ options), pick varied turn
        let curOk = valid.some(([dx, dy]) => dx === g.dx && dy === g.dy);
        if (!curOk || (valid.length >= 2 && random() < 0.45)) {
          chosen = valid[floor(random(valid.length))];
        } else {
          chosen = [g.dx, g.dy];
        }
      }
      if (chosen[0] !== g.dx || chosen[1] !== g.dy) {
        g.x = cx; g.y = cy; // snap cleanly onto corridor centerline
      }
      g.dx = chosen[0]; g.dy = chosen[1];
      g.angle = atan2(g.dy, g.dx);
    }
  }

  // Keep aligned to corridor centerline while patrolling so it never snags on corners
  if (g.dx !== 0) g.y = lerp(g.y, cy, 0.28);
  if (g.dy !== 0) g.x = lerp(g.x, cx, 0.28);

  let nx = g.x + g.dx * spd, ny = g.y + g.dy * spd;
  if (!this._isSolidForGator(Math.floor((nx + g.dx * 14) / ts), Math.floor((ny + g.dy * 14) / ts))) {
    g.x = nx; g.y = ny;
  } else {
    g.x = cx; g.y = cy;
    g.dx = -g.dx; g.dy = -g.dy;
    g.angle = atan2(g.dy, g.dx);
  }
};

// ──────────────────────────────────
//  Rendering (3-State Fog, Ripple/Eye Tells, Top-Down Skins, Minimap)
// ──────────────────────────────────
SewerTopdownStage.prototype.show = function () {
  let ts    = this.tileSize;
  let playW = width - this.sidebarW;
  background(4, 6, 10);

  // Clip labyrinth rendering strictly to the left playfield (x = 0..playW) so the top-right minimap NEVER covers the maze!
  let ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, playW, height);
  ctx.clip();

  push();
  translate(-Math.round(this.camX), -Math.round(this.camY));

  let c0 = max(0, Math.floor(this.camX / ts) - 1);
  let c1 = min(this.cols - 1, Math.ceil((this.camX + playW) / ts) + 1);
  let r0 = max(0, Math.floor(this.camY / ts) - 1);
  let r1 = min(this.rows - 1, Math.ceil((this.camY + height) / ts) + 1);

  // 1. Maze Tiles (Persistent Fog of War: unexplored = black, explored = permanently steady & visible!)
  noStroke();
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      let x = c * ts, y = r * ts;
      if (!this.explored[r][c]) {
        fill(3, 5, 8);
        rect(x, y, ts + 1, ts + 1);
        continue;
      }
      let t = this.grid[r][c];
      if (t === STD_WALL) {
        fill(48, 62, 74);
        rect(x, y, ts, ts);
        fill(64, 82, 96);
        rect(x + 2, y + 2, ts - 4, ts - 10, 2);
      } else if (t === STD_FLOOR) {
        fill(24, 36, 40);
        rect(x, y, ts, ts);
        // Subtle wet sewer grate tile seam
        stroke(34, 50, 54);
        strokeWeight(1);
        noFill();
        rect(x + 2, y + 2, ts - 4, ts - 4);
        noStroke();
      } else if (t === STD_GRATE) {
        // Mole-Sized Grate: narrow bars letting Mole Rat pass while blocking Gators!
        fill(30, 46, 50);
        rect(x, y, ts, ts);
        fill(128, 174, 190);
        for (let bx = x + 6; bx < x + ts - 4; bx += 9) {
          rect(bx, y + 2, 3, ts - 4, 1);
        }
        fill(95, 220, 185, 145);
        rect(x + 2, y + ts / 2 - 2, ts - 4, 4);
      } else if (t === STD_SLUDGE) {
        fill(40, 114, 46);
        rect(x, y, ts, ts);
        fill(108, 222, 86, 170);
        ellipse(x + 14, y + 16 + sin(frameCount * 0.1 + c) * 2, 10, 8);
        ellipse(x + 30, y + 28, 7, 7);
      }
    }
  }

  // 2. Flush Valves (stay steadily visible once explored)
  for (let v of this.flushValves) {
    if (!this.explored[v.r][v.c]) continue;
    push();
    translate(v.x, v.y);
    let ready = (v.cooldown <= 0);
    fill(ready ? color(60, 185, 250) : color(70, 76, 86));
    ellipse(0, 0, 22, 22);
    stroke(220, 245, 255, 225);
    strokeWeight(2.5);
    line(-7, 0, 7, 0);
    line(0, -7, 0, 7);
    noStroke();
    pop();
  }

  // 3. Coins, Sparks, Rampage Pills, Key, Exit Hatch (stay steadily visible once explored!)
  for (let c of this.coins) {
    if (c.collected || !this.explored[c.r][c.c]) continue;
    push();
    translate(c.x, c.y);
    scale(0.76);
    drawCoinShape(frameCount * 0.08 + c.phase);
    pop();
  }
  for (let s of this.sparks) {
    if (s.collected || !this.explored[s.r][s.c]) continue;
    push();
    translate(s.x, s.y);
    fill(70, 215, 255, 90);
    ellipse(0, 0, 28 + sin(frameCount * 0.16) * 4, 28 + sin(frameCount * 0.16) * 4);
    fill(130, 245, 255);
    triangle(3, -10, -5, 1, 1, 1);
    triangle(-3, 10, 5, -1, -1, -1);
    pop();
  }
  for (let rp of this.rampages) {
    if (rp.collected || !this.explored[rp.r][rp.c]) continue;
    push();
    translate(rp.x, rp.y);
    let pulse = (sin(frameCount * 0.18) + 1) * 0.5;
    fill(255, 50, 155, int(75 + pulse * 75));
    ellipse(0, 0, 32 + pulse * 6, 32 + pulse * 6);
    rotate(-0.45);
    fill(255, 45, 95);
    rect(-10, -5, 10, 10, 5, 0, 0, 5);
    fill(190, 65, 255);
    rect(0, -5, 10, 10, 0, 5, 5, 0);
    pop();
  }
  if (this.keyObj && !this.keyObj.collected && this.explored[this.keyObj.r][this.keyObj.c]) {
    push();
    translate(this.keyObj.x, this.keyObj.y);
    fill(255, 215, 40, 95);
    ellipse(0, 0, 34, 34);
    scale(0.8);
    drawKeyShape();
    pop();
  }
  // Level 12 Random Torch Pickup (reveals the entire labyrinth!)
  if (this.torchObj && !this.torchObj.collected && this.explored[this.torchObj.r][this.torchObj.c]) {
    push();
    translate(this.torchObj.x, this.torchObj.y);
    let fl = sin(frameCount * 0.25) * 2.5;
    noStroke();
    fill(255, 170, 45, 75);
    ellipse(0, -2, 34 + fl, 34 + fl);
    // Wooden torch handle
    fill(128, 76, 36);
    stroke(62, 34, 14);
    strokeWeight(1.4);
    rect(-3, -2, 6, 15, 2);
    noStroke();
    // Metal collar
    fill(160, 170, 180);
    rect(-4.5, -4, 9, 3.5, 1);
    // Flickering outer orange & inner yellow-white flame
    fill(255, 115, 25);
    ellipse(0, -10 + fl * 0.2, 11, 14);
    triangle(-5.5, -10, 5.5, -10, fl * 0.4, -21);
    fill(255, 235, 110);
    ellipse(0, -9, 6.5, 9);
    fill(255, 255, 235);
    ellipse(0, -8, 3, 4.5);
    pop();
  }
  if (this.exitObj && this.explored[this.exitObj.r][this.exitObj.c]) {
    push();
    translate(this.exitObj.x, this.exitObj.y);
    fill(hasKey ? color(40, 200, 95, 110) : color(200, 65, 55, 70));
    ellipse(0, 0, 44, 44);
    fill(56, 72, 78);
    stroke(hasKey ? color(100, 255, 140) : color(225, 85, 75));
    strokeWeight(2.5);
    ellipse(0, 0, 34, 34);
    noStroke();
    fill(hasKey ? color(155, 255, 175) : color(255, 175, 160));
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(9);
    text(this.levelNum === 12 ? 'UP!' : 'EXIT', 0, 0);
    textStyle(NORMAL);
    pop();
  }

  // 4. Alligators (Visible in LOS, OR Through-the-Fog Ripples + Red Eye Glints within 6 tiles!)
  for (let g of this.gators) {
    if (g.state === 'RESPAWNING') continue;
    let gc = Math.floor(g.x / ts), gr = Math.floor(g.y / ts);
    let inLOS = (this.visible[gr] && this.visible[gr][gc] === 1);
    let dToP  = dist(this.p.x, this.p.y, g.x, g.y);

    if (inLOS) {
      this._drawTopDownGator(g);
    } else if (dToP <= 6 * ts) {
      // Fair Through-the-Fog Sensory Tells: animated water ripple rings + brief red eye glints!
      push();
      translate(g.x, g.y);
      let cyc = (frameCount * 0.05 + g.ripplePhase) % 1;
      noFill();
      stroke(110, 195, 210, int((1 - cyc) * 145));
      strokeWeight(1.8);
      ellipse(0, 0, 14 + cyc * 34, 14 + cyc * 34);
      noStroke();
      if (sin(frameCount * 0.16 + g.ripplePhase) > 0.45) {
        fill(255, 42, 42, 225);
        ellipse(-4, -2, 4.5, 4.5);
        ellipse( 4, -2, 4.5, 4.5);
      }
      pop();
    }
  }

  // 5. Electric Spark Arcs & Pressurized Water Waves
  for (let a of this.sparkArcs) {
    stroke(120, 245, 255, map(a.life, 0, 16, 0, 255));
    strokeWeight(3);
    noFill();
    beginShape();
    for (let k = 0; k <= 6; k++) {
      let t = k / 6;
      let jx = (k === 0 || k === 6) ? 0 : random(-10, 10);
      let jy = (k === 0 || k === 6) ? 0 : random(-10, 10);
      vertex(lerp(a.x1, a.x2, t) + jx, lerp(a.y1, a.y2, t) + jy);
    }
    endShape();
    noStroke();
  }
  for (let w of this.waterWaves) {
    fill(90, 215, 255, 210);
    ellipse(w.x, w.y, 26, 26);
    fill(215, 248, 255, 220);
    ellipse(w.x, w.y, 13, 13);
  }

  // 6. Top-Down Mole Rat Player (with Skins, Rampage Aura, Jetpack, Hedgehog Quills!)
  this._drawTopDownPlayer(false);

  // 7. Particles & Popups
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
    text(pp.txt, pp.x + 1.5, pp.y + 1.5);
    fill(pp.col[0], pp.col[1], pp.col[2], a);
    text(pp.txt, pp.x, pp.y);
    textStyle(NORMAL);
  }

  pop();

  // ── Subtle Vignette around player + Cyber Skin Luminous Glow Pass ──────
  let sx = this.p.x - this.camX;
  let sy = this.p.y - this.camY;
  let vRad = this.mapRevealed ? 620 : (this.p.rampageTimer > 0 ? 340 : 265);
  let grad = ctx.createRadialGradient(sx, sy, 60, sx, sy, vRad);
  grad.addColorStop(0,   'rgba(0,0,0,0)');
  grad.addColorStop(0.7, this.mapRevealed ? 'rgba(2,5,10,0.08)' : 'rgba(2,5,10,0.32)');
  grad.addColorStop(1,   this.mapRevealed ? 'rgba(2,4,8,0.22)'  : 'rgba(2,4,8,0.74)');
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, playW, height);
  ctx.restore();

  // Cyber/Neon Rat luminous accents rendered ABOVE fog/vignette!
  if (equippedSkin === 'cyber') {
    push();
    translate(-Math.round(this.camX), -Math.round(this.camY));
    this._drawTopDownPlayer(true);
    pop();
  }

  // End playfield clip!
  ctx.restore();

  // ── Dedicated Right-Side Console Sidebar (keeps Minimap 100% off the labyrinth!) ──
  push();
  noStroke();
  fill(8, 12, 18);
  rect(playW, 0, this.sidebarW, height);
  stroke(65, 125, 155, 190);
  strokeWeight(2);
  line(playW, 66, playW, height);
  pop();

  // ── Corner Minimap (Top-Right inside dedicated sidebar) ────────────────
  this._drawMinimap();

  // ── High-Visibility Stunning Sparks HUD Widget (Top-Left below header) ─
  push();
  let spX = 12, spY = 74, spW = 192, spH = 34;
  fill(10, 20, 34, 215);
  stroke(this.p.sparkCharges > 0 ? color(95, 230, 255, 230) : color(75, 95, 120, 180));
  strokeWeight(1.8);
  rect(spX, spY, spW, spH, 7);
  noStroke();
  fill(this.p.sparkCharges > 0 ? color(135, 245, 255) : color(135, 155, 175));
  textStyle(BOLD);
  textSize(12);
  textAlign(LEFT, CENTER);
  text('SPARKS', spX + 10, spY + spH / 2);

  // Draw crisp glowing lightning-bolt slots (maxSparks = 2)
  for (let i = 0; i < this.p.maxSparks; i++) {
    let bx = spX + 82 + i * 28;
    let by = spY + spH / 2;
    let charged = (i < this.p.sparkCharges);
    fill(charged ? color(30, 125, 175, 190) : color(22, 30, 44, 200));
    stroke(charged ? color(120, 245, 255) : color(65, 80, 105));
    strokeWeight(1.3);
    rect(bx - 11, by - 11, 22, 22, 4);
    noStroke();
    if (charged) {
      fill(175, 252, 255);
      triangle(bx + 2, by - 8, bx - 5, by + 1, bx + 1, by + 1);
      triangle(bx - 2, by + 8, bx + 5, by - 1, bx - 1, by - 1);
    } else {
      fill(65, 80, 100);
      triangle(bx + 2, by - 7, bx - 4, by + 1, bx + 1, by + 1);
      triangle(bx - 2, by + 7, bx + 4, by - 1, bx - 1, by - 1);
    }
  }
  fill(170, 215, 235);
  textStyle(NORMAL);
  textSize(10.5);
  textAlign(RIGHT, CENTER);
  text('[SPACE]', spX + spW - 8, spY + spH / 2);
  pop();

  // ── Bottom-Left Controls & Gadget Cooldown Bar ─────────────────────────
  push();
  noStroke();
  fill(0, 0, 0, 135);
  rect(10, height - 30, 560, 22, 4);
  fill(170, 230, 240);
  textSize(11);
  textAlign(LEFT, CENTER);
  let extras = [];
  extras.push('[SPACE] Spark (' + this.p.sparkCharges + '/' + this.p.maxSparks + ')');
  if (this.flushValves.length > 0) extras.push('[E] Flush Valve');
  if (hasJetpack) {
    extras.push('[SHIFT] Dash: ' + (this.p.dashCooldown > 0 ? ceil(this.p.dashCooldown / 60) + 's' : 'READY'));
  }
  if (hasHedgehogSuit) {
    extras.push('Quill Parry: ' + (this.p.hedgehogCd > 0 ? ceil(this.p.hedgehogCd / 60) + 's' : 'READY'));
  }
  text(extras.join('   |   '), 18, height - 19);
  pop();

  // Rampage Countdown Bar (if active)
  if (this.p.rampageTimer > 0) {
    push();
    let frac = this.p.rampageTimer / 480;
    let flash = (this.p.rampageTimer < 120 && frameCount % 8 < 4);
    fill(0, 0, 0, 150);
    rect(width / 2 - 110, 74, 220, 20, 6);
    fill(flash ? color(255, 255, 255) : color(255, 55, 165));
    rect(width / 2 - 106, 78, 212 * frac, 12, 4);
    fill(255);
    textStyle(BOLD);
    textSize(10.5);
    textAlign(CENTER, CENTER);
    text('RAMPAGE MODE!  ' + ceil(this.p.rampageTimer / 60) + 's', width / 2, 84);
    textStyle(NORMAL);
    pop();
  }
};

SewerTopdownStage.prototype._drawTopDownPlayer = function (cyberGlowOnly) {
  let p = this.p;
  if (p.invincibleTimer > 0 && frameCount % 8 < 4) return;

  push();
  translate(p.x, p.y);
  rotate(p.facingAngle);
  let sc = (p.rampageTimer > 0) ? 1.22 : 1.0;
  scale(sc, sc);
  noStroke();

  if (cyberGlowOnly) {
    // Luminous cyan/magenta accents above darkness/fog!
    fill(0, 245, 212, 240);
    rect(6, -5, 5, 10, 2);
    stroke(0, 245, 212, 255); strokeWeight(1.8);
    line(-9, -4, 4, -4);
    stroke(255, 42, 133, 255); strokeWeight(1.6);
    line(-9, 4, 4, 4);
    noStroke();
    fill(0, 245, 212);
    ellipse(-22, 0, 5, 5);
    pop();
    return;
  }

  // Rampage fiery/neon aura
  if (p.rampageTimer > 0) {
    let fl = (p.rampageTimer < 120 && frameCount % 8 < 4);
    fill(fl ? color(255, 255, 255, 120) : color(255, 55, 165, 95));
    ellipse(0, 0, 42 + sin(frameCount * 0.4) * 5, 42 + sin(frameCount * 0.4) * 5);
  }

  let skin = equippedSkin || 'default';
  let bodyCol = [225, 178, 158], earCol = [208, 148, 140], tailCol = [190, 148, 132], eyeCol = [15, 10, 10];
  if (skin === 'hazmat') { bodyCol = [255, 214, 0]; earCol = [48, 54, 62]; tailCol = [225, 185, 0]; }
  if (skin === 'cyber')  { bodyCol = [30, 30, 48];  earCol = [255, 42, 133]; tailCol = [42, 46, 70]; eyeCol = [0, 245, 212]; }
  if (skin === 'albino') { bodyCol = [248, 249, 250]; earCol = [255, 143, 163]; tailCol = [255, 143, 163]; eyeCol = [225, 22, 68]; }

  // Tail wiggling behind
  stroke(tailCol[0], tailCol[1], tailCol[2]);
  strokeWeight(2.5);
  noFill();
  beginShape();
  vertex(-11, 0);
  quadraticVertex(-17, sin(p.moveAnim) * 6, -22, 0);
  endShape();
  noStroke();

  // Body oval (top-down back)
  fill(bodyCol[0], bodyCol[1], bodyCol[2]);
  ellipse(-1, 0, 26, 20);

  // Head + Snout pointing +X
  ellipse(10, 0, 15, 14);
  fill(skin === 'cyber' ? color(255, 42, 133) : color(196, 125, 122));
  ellipse(17, 0, 5, 5);

  // Ears
  fill(earCol[0], earCol[1], earCol[2]);
  ellipse(6, -7, 6, 5);
  ellipse(6,  7, 6, 5);

  // Eyes / Visor
  if (skin === 'hazmat') {
    fill(100, 240, 255, 175);
    ellipse(12, 0, 8, 12);
  } else if (skin === 'cyber') {
    fill(0, 245, 212);
    rect(8, -5, 4.5, 10, 2);
  } else {
    fill(eyeCol[0], eyeCol[1], eyeCol[2]);
    ellipse(12, -3.5, 3.5, 3.5);
    ellipse(12,  3.5, 3.5, 3.5);
  }

  // Jetpack tanks on back
  if (hasJetpack) {
    fill(155, 175, 195);
    rect(-10, -7, 10, 5, 2);
    rect(-10,  2, 10, 5, 2);
    fill(245, 195, 35);
    rect(-7, -7, 3, 5);
    rect(-7,  2, 3, 5);
  }

  // Hedgehog Suit spiky quills radiating from back
  if (hasHedgehogSuit) {
    fill(145, 92, 46);
    triangle(-6, -9, -13, -15, -1, -9);
    triangle(-6,  9, -13,  15, -1,  9);
    triangle( 1, -9,  -3, -15,  5, -8);
    triangle( 1,  9,  -3,  15,  5,  8);
  }

  pop();
};

SewerTopdownStage.prototype._drawTopDownGator = function (g) {
  push();
  translate(g.x, g.y);
  rotate(g.angle);
  noStroke();

  let fright = (g.state === 'FRIGHTENED');
  let stun   = (g.state === 'STUNNED');
  let bodyCol = fright
    ? ((frameCount % 10 < 5) ? [95, 230, 255] : [180, 245, 255])
    : (stun ? [70, 125, 175] : [40, 125, 58]);

  // Tail swish
  fill(bodyCol[0] * 0.85, bodyCol[1] * 0.85, bodyCol[2] * 0.85);
  let sw = sin(frameCount * 0.25 + g.ripplePhase) * 5;
  triangle(-12, -6, -12, 6, -32, sw);

  // Scaly top-down body
  fill(bodyCol[0], bodyCol[1], bodyCol[2]);
  ellipse(-2, 0, 30, 18);
  // Long snapping snout
  rect(8, -6, 18, 12, 4);
  // Spine ridges
  fill(bodyCol[0] * 0.65, bodyCol[1] * 0.65, bodyCol[2] * 0.65);
  rect(-10, -2, 18, 4, 2);
  // Eyes
  fill(fright ? color(255, 255, 255) : color(255, 220, 40));
  ellipse(10, -5, 5.5, 5.5);
  ellipse(10,  5, 5.5, 5.5);
  fill(fright ? color(40, 90, 220) : color(220, 25, 25));
  ellipse(11, -5, 2.8, 2.8);
  ellipse(11,  5, 2.8, 2.8);

  pop();

  // State overlays (non-rotated)
  if (g.state === 'ALERT') {
    fill(255, 65, 55);
    textStyle(BOLD);
    textSize(18);
    textAlign(CENTER, BOTTOM);
    text('!', g.x, g.y - 16);
    textStyle(NORMAL);
  } else if (stun) {
    // Crackling blue electric arcs
    stroke(110, 235, 255, 225);
    strokeWeight(2);
    noFill();
    ellipse(g.x, g.y, 34 + sin(frameCount * 0.8) * 5, 34 + cos(frameCount * 0.8) * 5);
    noStroke();
  }
};

SewerTopdownStage.prototype._drawMinimap = function () {
  const mw = 144, mh = 108;
  const mx = (width - this.sidebarW) + 10;
  const my = 76;
  const sx = mw / this.cols;
  const sy = mh / this.rows;

  push();
  fill(8, 12, 18, 220);
  stroke(85, 165, 200, 200);
  strokeWeight(1.5);
  rect(mx, my, mw, mh, 5);
  noStroke();

  for (let r = 0; r < this.rows; r++) {
    for (let c = 0; c < this.cols; c++) {
      if (!this.explored[r][c]) continue;
      let t = this.grid[r][c];
      if (t === STD_WALL)        fill(24, 34, 48);
      else if (t === STD_GRATE)  fill(80, 210, 185);
      else if (t === STD_SLUDGE) fill(65, 175, 72);
      else                       fill(58, 78, 92);
      rect(mx + c * sx, my + r * sy, sx + 0.6, sy + 0.6);
    }
  }

  // Flush Valves
  for (let v of this.flushValves) {
    if (!this.explored[v.r][v.c]) continue;
    fill(80, 205, 255);
    ellipse(mx + (v.c + 0.5) * sx, my + (v.r + 0.5) * sy, 4, 4);
  }

  // Spotted Key, Torch (Lv 12) & Exit
  if (this.keyObj && !this.keyObj.collected && this.explored[this.keyObj.r][this.keyObj.c]) {
    fill(255, 225, 50);
    ellipse(mx + (this.keyObj.c + 0.5) * sx, my + (this.keyObj.r + 0.5) * sy, 5.5, 5.5);
  }
  if (this.torchObj && !this.torchObj.collected && this.explored[this.torchObj.r][this.torchObj.c]) {
    fill(255, 145, 45);
    ellipse(mx + (this.torchObj.c + 0.5) * sx, my + (this.torchObj.r + 0.5) * sy, 5.5, 5.5);
  }
  if (this.exitObj && this.explored[this.exitObj.r][this.exitObj.c]) {
    fill(95, 255, 135);
    rect(mx + this.exitObj.c * sx, my + this.exitObj.r * sy, max(4, sx), max(4, sy));
  }

  // Reveal alligators on minimap ONLY during Rampage Mode!
  if (this.p.rampageTimer > 0) {
    fill(100, 245, 255);
    for (let g of this.gators) {
      if (g.state === 'RESPAWNING') continue;
      ellipse(mx + (g.x / this.tileSize) * sx, my + (g.y / this.tileSize) * sy, 5, 5);
    }
  }

  // Blinking player dot
  if (frameCount % 20 < 14) {
    fill(255);
    ellipse(mx + (this.p.x / this.tileSize) * sx, my + (this.p.y / this.tileSize) * sy, 5, 5);
  }
  pop();
};

SewerTopdownStage.prototype.getObjectiveText = function () {
  return 'LVL ' + this.levelNum + ' CHASE  |  SPARKS: ' + this.p.sparkCharges + '/' + this.p.maxSparks + '  |  KEY: ' + (hasKey ? '1/1' : '0/1');
};
