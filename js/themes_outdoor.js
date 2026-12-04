// Super Mole Rat – Lab Escape
// Outdoor Escape Themes for Levels 5–10 (City → Grass → Forest)
// Extends LEVEL_THEMES and registers background, platform, and floor-obstacle renderers.

const OUTDOOR_THEMES = {
  city1: {
    id: 'city1',
    levelNum: 5,
    name: 'City Alleys',
    subtitle: 'Dusk Streets · Downtown Edge',
    darkBiome: false,
    hurdleType: 'city_hydrant',
    hurdleSize: { w: 80, h: 68 },
    hazardType: 'oil_flare',
    hazardSize: { w: 78, h: 18 },
    hurdleLabel: 'Trash Bin & Hydrant / Delivery Crates (Solid Hurdle)',
    hazardLabel: 'Burning Oil Slick & Road Flare (Hazard)'
  },
  city2: {
    id: 'city2',
    levelNum: 6,
    name: 'Downtown Night',
    subtitle: 'Neon Avenue · Midnight Run',
    darkBiome: true,
    hurdleType: 'city_barrier',
    hurdleSize: { w: 84, h: 70 },
    hazardType: 'manhole_steam',
    hazardSize: { w: 70, h: 18 },
    hurdleLabel: 'Roadwork Barrier & Newsbox (Solid Hurdle)',
    hazardLabel: 'Steaming Street Manhole (Telegraphed Hazard)'
  },
  grass1: {
    id: 'grass1',
    levelNum: 7,
    name: 'Sunny Meadow',
    subtitle: 'Open Grasslands · Outskirts',
    darkBiome: false,
    hurdleType: 'meadow_bale',
    hurdleSize: { w: 84, h: 68 },
    hazardType: 'thorn_bramble',
    hazardSize: { w: 78, h: 20 },
    hurdleLabel: 'Hay Bale / Wildflower Boulder (Solid Hurdle)',
    hazardLabel: 'Thorny Bramble Patch (Hazard)'
  },
  grass2: {
    id: 'grass2',
    levelNum: 8,
    name: 'Golden Fields',
    subtitle: 'Late Afternoon · Forest Border',
    darkBiome: false,
    hurdleType: 'field_crate',
    hurdleSize: { w: 82, h: 68 },
    hazardType: 'thistle_patch',
    hazardSize: { w: 78, h: 22 },
    hurdleLabel: 'Farm Crate / Hollow Stump (Solid Hurdle)',
    hazardLabel: 'Prickly Thistle Cluster (Hazard)'
  },
  forest1: {
    id: 'forest1',
    levelNum: 9,
    name: 'Woodland Edge',
    subtitle: 'Sunlit Canopy · Pine & Oak',
    darkBiome: false,
    hurdleType: 'forest_stump',
    hurdleSize: { w: 84, h: 68 },
    hazardType: 'toadstool_patch',
    hazardSize: { w: 76, h: 24 },
    hurdleLabel: 'Mossy Tree Stump / Forest Rocks (Solid Hurdle)',
    hazardLabel: 'Poison Toadstool Cluster (Hazard)'
  },
  forest2: {
    id: 'forest2',
    levelNum: 10,
    name: 'Deep Forest',
    subtitle: 'Twilight Woods · Wild Freedom',
    darkBiome: true,
    hurdleType: 'ancient_log',
    hurdleSize: { w: 86, h: 70 },
    hazardType: 'spore_briar',
    hazardSize: { w: 78, h: 24 },
    hurdleLabel: 'Fallen Moss Log / Ancient Stone (Solid Hurdle)',
    hazardLabel: 'Glowing Spore Briar (Hazard)'
  }
};

// Register into global LEVEL_THEMES when available
if (typeof LEVEL_THEMES !== 'undefined') {
  Object.assign(LEVEL_THEMES, OUTDOOR_THEMES);
}

// ══════════════════════════════════════════════════════════════════
//  OUTDOOR BACKGROUNDS (3-layer parallax)
// ══════════════════════════════════════════════════════════════════

function drawOutdoorBackground(themeId, offsetX, floorY) {
  floorY = (floorY !== undefined) ? floorY : FLOOR_Y;
  if      (themeId === 'city1')   drawBgCity1(offsetX, floorY);
  else if (themeId === 'city2')   drawBgCity2(offsetX, floorY);
  else if (themeId === 'grass1')  drawBgGrass1(offsetX, floorY);
  else if (themeId === 'grass2')  drawBgGrass2(offsetX, floorY);
  else if (themeId === 'forest1') drawBgForest1(offsetX, floorY);
  else if (themeId === 'forest2') drawBgForest2(offsetX, floorY);
  else                            return false;
  return true;
}

// ── Level 5: City Alleys (Warm dusk skyline, brick buildings, streetlamps) ──
function drawBgCity1(offsetX, floorY) {
  push();
  noStroke();

  // Warm sunset / dusk sky bands
  background(128, 126, 168);
  fill(172, 134, 152, 175); rect(0, 120, width, 150);
  fill(226, 162, 126, 185); rect(0, 240, width, 160);
  fill(242, 194, 138, 145); rect(0, 360, width, floorY - 360);

  // Soft setting sun low on horizon
  let sunX = width * 0.78;
  fill(255, 224, 158, 95);
  ellipse(sunX, 270, 130, 130);
  fill(255, 236, 182, 150);
  ellipse(sunX, 270, 74, 74);

  // ── FAR LAYER (x0.18): Distant skyline silhouettes with warm lit windows ──
  const skySpan = 360;
  let farOff = offsetX * 0.18;
  let fStart = Math.floor(-farOff / skySpan) - 1;
  let fEnd   = fStart + Math.ceil(width / skySpan) + 3;
  const bDefs = [
    { dx: 0,   w: 76, h: 250 },
    { dx: 72,  w: 62, h: 310 },
    { dx: 130, w: 88, h: 225 },
    { dx: 214, w: 70, h: 285 },
    { dx: 280, w: 82, h: 205 }
  ];
  for (let idx = fStart; idx <= fEnd; idx++) {
    let bx = idx * skySpan + farOff;
    for (let k = 0; k < bDefs.length; k++) {
      let b  = bDefs[k];
      let x  = bx + b.dx;
      let y  = floorY - b.h;
      fill(86, 84, 114);
      rect(x, y, b.w, b.h);
      // Warm glowing windows (hashed by building-local row/col so they stay steady)
      fill(248, 212, 122, 150);
      let row = 0;
      for (let wy = y + 18; wy < floorY - 60; wy += 24, row++) {
        let col = 0;
        for (let wx = x + 10; wx < x + b.w - 14; wx += 18, col++) {
          if (_tileHash(idx * 31 + k * 13 + row * 7, col + 1) > 0.45) {
            rect(wx, wy, 8, 12, 1);
          }
        }
      }
    }
  }

  // ── MID LAYER (x0.52): Warm brick alley facades, fire escapes & streetlamps ─
  const midSpan = 420;
  let midOff = offsetX * 0.52;
  let mStart = Math.floor(-midOff / midSpan) - 1;
  let mEnd   = mStart + Math.ceil(width / midSpan) + 3;
  for (let idx = mStart; idx <= mEnd; idx++) {
    let sx = idx * midSpan + midOff;

    // Low terracotta/brownstone apartment building on left of block
    let bw = 240, bh = 230, by = floorY - bh;
    fill(142, 92, 82);
    rect(sx, by, bw, bh);
    // Roof cornice
    fill(106, 68, 62);
    rect(sx - 5, by - 10, bw + 10, 12, 2);
    // Subtle brick courses
    stroke(122, 76, 68, 115); strokeWeight(1);
    for (let ry = by + 18; ry < floorY - 12; ry += 18) line(sx, ry, sx + bw, ry);
    noStroke();

    // Apartment windows with iron fire-escape railing
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        let wx = sx + 26 + c * 68;
        let wy = by + 28 + r * 86;
        fill(64, 52, 56);
        rect(wx - 3, wy - 3, 42, 54, 2);
        let lit = _tileHash(idx * 13 + r * 5 + c, 3) > 0.35;
        if (lit) fill(248, 214, 134); else fill(82, 92, 108);
        rect(wx, wy, 36, 48, 1);
        fill(106, 68, 62);
        rect(wx - 4, wy + 46, 44, 5, 1);
      }
    }
    // Iron fire-escape balcony across 2nd floor
    stroke(54, 58, 66); strokeWeight(2);
    line(sx + 18, by + 114, sx + 178, by + 114);
    line(sx + 18, by + 98,  sx + 178, by + 98);
    for (let rx = sx + 22; rx <= sx + 176; rx += 14) line(rx, by + 98, rx, by + 114);
    line(sx + 150, by + 114, sx + 124, by + 175);
    noStroke();

    // Alley gap + tall vintage streetlamp casting warm amber glow
    let lx = sx + 325;
    fill(62, 68, 76);
    rect(lx - 4, floorY - 175, 8, 175);
    rect(lx - 10, floorY - 14, 20, 14, 2);
    rect(lx - 24, floorY - 178, 28, 6, 2);
    // Warm amber lamp halo
    fill(255, 214, 118, 48);
    ellipse(lx - 20, floorY - 165, 92, 92);
    fill(255, 232, 156);
    ellipse(lx - 20, floorY - 170, 14, 10);
  }

  // ── FOREGROUND FLOOR (x1.0): Concrete city sidewalk & curb ────────────────
  fill(146, 148, 152);
  rect(0, floorY, width, 16);
  fill(182, 184, 188);
  rect(0, floorY, width, 4);
  // Curb drop shadow + dark asphalt road below
  fill(96, 98, 104);
  rect(0, floorY + 16, width, 6);
  fill(74, 78, 86);
  rect(0, floorY + 22, width, height - (floorY + 22));

  // Sidewalk expansion joints & dashed yellow street lane line
  let fx = _tileMod(offsetX, 110);
  for (let x = fx - 110; x < width + 110; x += 110) {
    stroke(114, 116, 122); strokeWeight(1.4);
    line(x, floorY + 2, x, floorY + 16);
    noStroke();
    fill(228, 186, 54, 195);
    rect(x + 18, floorY + 46, 52, 6, 2);
  }
  pop();
}

// ── Level 6: Downtown Night (Indigo skyline, glowing neon, midnight street) ──
function drawBgCity2(offsetX, floorY) {
  push();
  noStroke();

  // Balanced twilight-indigo night sky (mid-dark so dark enemies + contrast rim stay crisp!)
  background(56, 64, 96);
  fill(74, 80, 118, 150); rect(0, 180, width, 170);
  fill(92, 92, 130, 130); rect(0, 320, width, floorY - 320);

  // Subtle stars & crescent moon
  fill(235, 240, 255, 165);
  for (let s = 0; s < 20; s++) {
    let sx = (s * 97 + 31) % width;
    let sy = 36 + (s * 43) % 150;
    let twk = (sin(frameCount * 0.05 + s) + 1) * 0.5;
    ellipse(sx, sy, 1.5 + twk * 1.5, 1.5 + twk * 1.5);
  }
  fill(245, 242, 212);
  ellipse(145, 96, 46, 46);
  fill(56, 64, 96);
  ellipse(158, 90, 40, 40);

  // ── FAR LAYER (x0.20): High-rise skyscrapers & water towers ───────────────
  const skySpan = 380;
  let farOff = offsetX * 0.20;
  let fStart = Math.floor(-farOff / skySpan) - 1;
  let fEnd   = fStart + Math.ceil(width / skySpan) + 3;
  const towers = [
    { dx: 0,   w: 84, h: 310, spire: true  },
    { dx: 80,  w: 66, h: 240, spire: false },
    { dx: 142, w: 94, h: 345, spire: false },
    { dx: 232, w: 72, h: 265, spire: true  },
    { dx: 300, w: 84, h: 225, spire: false }
  ];
  for (let idx = fStart; idx <= fEnd; idx++) {
    let bx = idx * skySpan + farOff;
    for (let k = 0; k < towers.length; k++) {
      let t = towers[k];
      let x = bx + t.dx, y = floorY - t.h;
      fill(44, 52, 78);
      rect(x, y, t.w, t.h);
      if (t.spire) {
        fill(64, 72, 102);
        rect(x + t.w / 2 - 2, y - 28, 4, 28);
        let blink = (frameCount % 60 < 30);
        fill(255, 70, 70, blink ? 235 : 80);
        ellipse(x + t.w / 2, y - 30, 6, 6);
      }
      // Illuminated cool/warm office windows (hashed by local row/col; zero p5.Color allocations!)
      let row = 0;
      for (let wy = y + 16; wy < floorY - 70; wy += 20, row++) {
        let col = 0;
        for (let wx = x + 10; wx < x + t.w - 14; wx += 16, col++) {
          let h = _tileHash(idx * 37 + k * 17 + row * 11, col + 3);
          if (h > 0.52) {
            if (h > 0.78) fill(120, 225, 245, 165);
            else          fill(255, 220, 128, 175);
            rect(wx, wy, 8, 10, 1);
          }
        }
      }
    }
  }

  // ── MID LAYER (x0.52): Storefronts, glowing neon signs & street lighting ──
  const midSpan = 420;
  let midOff = offsetX * 0.52;
  let mStart = Math.floor(-midOff / midSpan) - 1;
  let mEnd   = mStart + Math.ceil(width / midSpan) + 3;
  const neonLabels = ['24H CAFE', 'METRO', 'ARCADE', 'DINER'];
  for (let idx = mStart; idx <= mEnd; idx++) {
    let sx = idx * midSpan + midOff;

    // Urban concrete/steel storefront block
    fill(66, 74, 96);
    rect(sx, floorY - 195, 260, 195);
    fill(84, 94, 118);
    rect(sx, floorY - 195, 260, 10);

    // Lit ground-floor shop windows
    fill(106, 148, 176, 170);
    rect(sx + 18, floorY - 82, 92, 62, 3);
    rect(sx + 132, floorY - 82, 108, 62, 3);
    // Diagonal window reflection
    fill(210, 242, 255, 45);
    rect(sx + 26, floorY - 78, 14, 54);
    rect(sx + 144, floorY - 78, 16, 54);

    // Glowing neon marquee sign
    let isCyan = (idx % 2 === 0);
    let nc = isCyan ? [75, 232, 255] : [255, 105, 185];
    let pulse = (sin(frameCount * 0.08 + idx) + 1) * 0.5;
    fill(nc[0], nc[1], nc[2], int(34 + pulse * 26));
    rect(sx + 38, floorY - 156, 152, 46, 10);
    fill(24, 30, 44);
    stroke(nc[0], nc[1], nc[2], 225);
    strokeWeight(2);
    rect(sx + 46, floorY - 148, 136, 30, 6);
    noStroke();
    fill(nc[0], nc[1], nc[2]);
    textSize(14); textAlign(CENTER, CENTER);
    text(neonLabels[((idx % 4) + 4) % 4], sx + 114, floorY - 133);

    // Modern streetlamp on right
    let lx = sx + 340;
    fill(80, 88, 106);
    rect(lx - 4, floorY - 185, 8, 185);
    rect(lx - 28, floorY - 188, 32, 6, 2);
    fill(165, 225, 255, 42);
    beginShape();
    vertex(lx - 28, floorY - 182); vertex(lx - 12, floorY - 182);
    vertex(lx + 40, floorY); vertex(lx - 80, floorY);
    endShape(CLOSE);
    fill(215, 245, 255);
    rect(lx - 26, floorY - 183, 14, 4, 2);
  }

  // ── FOREGROUND FLOOR (x1.0): Midnight asphalt & lit sidewalk curb ─────────
  fill(102, 108, 122);
  rect(0, floorY, width, 14);
  fill(142, 150, 166);
  rect(0, floorY, width, 4);
  fill(56, 62, 74);
  rect(0, floorY + 14, width, height - (floorY + 14));

  let fx = _tileMod(offsetX, 120);
  for (let x = fx - 120; x < width + 120; x += 120) {
    fill(238, 194, 52, 185);
    rect(x + 20, floorY + 42, 58, 6, 2);
    stroke(78, 84, 98); strokeWeight(1.2);
    line(x, floorY + 2, x, floorY + 14);
    noStroke();
  }
  pop();
}

// ── Level 7: Sunny Meadow (Blue sky, clouds, rolling hills, wildflowers) ────
function drawBgGrass1(offsetX, floorY) {
  push();
  noStroke();

  // Bright clear daytime sky
  background(128, 198, 242);
  fill(166, 222, 252, 165); rect(0, 140, width, 160);
  fill(204, 238, 252, 155); rect(0, 270, width, floorY - 270);

  // Warm sun in upper right
  let sunX = width * 0.84;
  fill(255, 245, 175, 90);  ellipse(sunX, 92, 104, 104);
  fill(255, 242, 150, 225); ellipse(sunX, 92, 56, 56);

  // ── FAR LAYER (x0.15): Fluffy drifting clouds & distant rolling hills ─────
  const cloudSpan = 340;
  let cloudOff = offsetX * 0.12 - frameCount * 0.15;
  let cStart = Math.floor(-cloudOff / cloudSpan) - 1;
  let cEnd   = cStart + Math.ceil(width / cloudSpan) + 3;
  fill(255, 255, 255, 225);
  for (let idx = cStart; idx <= cEnd; idx++) {
    let cx = idx * cloudSpan + cloudOff + 60;
    let cy = 88 + (Math.abs(idx * 37) % 65);
    ellipse(cx, cy, 74, 34);
    ellipse(cx - 26, cy + 6, 48, 26);
    ellipse(cx + 28, cy + 5, 52, 28);
  }

  // Distant blue-green hills (x0.20)
  const hillSpan = 380;
  let farOff = offsetX * 0.20;
  let hStart = Math.floor(-farOff / hillSpan) - 1;
  let hEnd   = hStart + Math.ceil(width / hillSpan) + 3;
  fill(124, 192, 128);
  for (let idx = hStart; idx <= hEnd; idx++) {
    let hx = idx * hillSpan + farOff;
    ellipse(hx + 160, floorY - 40, 440, 240);
  }

  // Closer bright sunlit meadow hills (x0.38)
  let midHillOff = offsetX * 0.38;
  let mhStart = Math.floor(-midHillOff / 320) - 1;
  let mhEnd   = mhStart + Math.ceil(width / 320) + 3;
  fill(102, 178, 96);
  for (let idx = mhStart; idx <= mhEnd; idx++) {
    let hx = idx * 320 + midHillOff;
    ellipse(hx + 140, floorY + 10, 390, 210);
  }

  // ── MID LAYER (x0.62): Rustic wooden pasture fence, shrubs & wildflowers ──
  let midOff = offsetX * 0.62;
  const fenceSpan = 150;
  let fStart = Math.floor(-midOff / fenceSpan) - 1;
  let fEnd   = fStart + Math.ceil(width / fenceSpan) + 3;

  // Horizontal wooden rails
  fill(168, 126, 82);
  rect(0, floorY - 56, width, 8);
  rect(0, floorY - 30, width, 8);
  fill(192, 150, 102);
  rect(0, floorY - 56, width, 2.5);
  rect(0, floorY - 30, width, 2.5);

  for (let idx = fStart; idx <= fEnd; idx++) {
    let fx = idx * fenceSpan + midOff;
    // Fence post
    fill(148, 108, 68);
    rect(fx, floorY - 72, 14, 72, 2, 2, 0, 0);
    fill(178, 136, 92);
    rect(fx + 2, floorY - 70, 4, 68);

    // Soft meadow bushes & scattered wildflowers along fence base
    if (idx % 2 === 0) {
      fill(76, 154, 74);
      ellipse(fx + 68, floorY - 12, 68, 36);
      fill(96, 176, 88);
      ellipse(fx + 56, floorY - 16, 38, 24);
      // Tiny meadow daisies & yellow buttercups
      fill(255, 245, 220); ellipse(fx + 48, floorY - 18, 7, 7);
      fill(255, 215, 55);  ellipse(fx + 48, floorY - 18, 3, 3);
      fill(255, 215, 65);  ellipse(fx + 82, floorY - 14, 6, 6);
      fill(245, 135, 165); ellipse(fx + 108, floorY - 10, 6, 6);
    }
  }

  // Drifting sunlit dandelion seeds / pollen
  fill(255, 255, 235, 155);
  for (let d = 0; d < 10; d++) {
    let dx = _tileMod(d * 91 + frameCount * 0.55 + offsetX * 0.5, width + 30) - 15;
    let dy = 120 + (d * 39) % (floorY - 160) + sin(frameCount * 0.04 + d) * 10;
    ellipse(dx, dy, 3.5, 3.5);
  }

  // ── FOREGROUND FLOOR (x1.0): Lush layered grass turf over rich soil ───────
  fill(116, 82, 54);
  rect(0, floorY + 14, width, height - (floorY + 14));
  // Subtle pebbles in soil
  let sx = _tileMod(offsetX, 90);
  fill(96, 66, 44);
  for (let x = sx - 90; x < width + 90; x += 90) {
    ellipse(x + 24, floorY + 34, 14, 8);
    ellipse(x + 68, floorY + 52, 10, 6);
  }
  // Vibrant green turf top + individual swaying grass tufts
  fill(76, 164, 68);
  rect(0, floorY, width, 16);
  fill(114, 204, 86);
  rect(0, floorY, width, 6);
  let gx = _tileMod(offsetX, 28);
  fill(96, 188, 76);
  for (let x = gx - 28; x < width + 28; x += 28) {
    let sway = sin(frameCount * 0.06 + x * 0.05) * 2.5;
    triangle(x, floorY + 2, x + 7, floorY + 2, x + 3 + sway, floorY - 8);
    triangle(x + 12, floorY + 2, x + 19, floorY + 2, x + 16 + sway, floorY - 6);
  }
  pop();
}

// ── Level 8: Golden Fields (Late afternoon amber sky, treeline horizon) ────
function drawBgGrass2(offsetX, floorY) {
  push();
  noStroke();

  // Warm golden-hour afternoon sky
  background(148, 178, 214);
  fill(222, 188, 144, 165); rect(0, 150, width, 165);
  fill(248, 210, 136, 185); rect(0, 290, width, floorY - 290);

  // Golden low sun
  fill(255, 224, 130, 95);  ellipse(180, 195, 128, 128);
  fill(255, 236, 164, 215); ellipse(180, 195, 68, 68);

  // ── FAR LAYER (x0.22): Distant pine forest edge silhouette on horizon ─────
  const treeSpan = 260;
  let farOff = offsetX * 0.22;
  let fStart = Math.floor(-farOff / treeSpan) - 1;
  let fEnd   = fStart + Math.ceil(width / treeSpan) + 3;
  fill(96, 136, 98);
  rect(0, floorY - 125, width, 125);
  for (let idx = fStart; idx <= fEnd; idx++) {
    let tx = idx * treeSpan + farOff;
    for (let k = 0; k < 5; k++) {
      let x = tx + k * 52;
      let h = 65 + (Math.abs(idx * 17 + k * 29) % 45);
      triangle(x - 24, floorY - 110, x + 24, floorY - 110, x, floorY - 110 - h);
    }
  }

  // Rolling golden-olive fields (x0.42)
  let midHillOff = offsetX * 0.42;
  let mhStart = Math.floor(-midHillOff / 360) - 1;
  let mhEnd   = mhStart + Math.ceil(width / 360) + 3;
  fill(164, 172, 82);
  for (let idx = mhStart; idx <= mhEnd; idx++) {
    let hx = idx * 360 + midHillOff;
    ellipse(hx + 160, floorY + 20, 440, 215);
  }

  // ── MID LAYER (x0.65): Tall swaying golden wheat/grass tufts & farm posts ─
  let midOff = offsetX * 0.65;
  const fieldSpan = 120;
  let mStart = Math.floor(-midOff / fieldSpan) - 1;
  let mEnd   = mStart + Math.ceil(width / fieldSpan) + 3;
  for (let idx = mStart; idx <= mEnd; idx++) {
    let fx = idx * fieldSpan + midOff;
    // Tall golden grass blades swaying in warm breeze
    stroke(188, 166, 68); strokeWeight(2);
    for (let b = 0; b < 5; b++) {
      let bx = fx + b * 22 + 8;
      let bh = 28 + (b % 3) * 12;
      let sw = sin(frameCount * 0.05 + idx + b) * 6;
      line(bx, floorY, bx + sw, floorY - bh);
    }
    noStroke();
    // Occasional red poppy / goldenrod blooms
    if (idx % 2 === 0) {
      fill(228, 76, 54); ellipse(fx + 32, floorY - 26, 7, 7);
      fill(245, 204, 58); ellipse(fx + 78, floorY - 34, 7, 7);
    }
  }

  // ── FOREGROUND FLOOR (x1.0): Golden-green field turf & warm earth ─────────
  fill(112, 76, 48);
  rect(0, floorY + 14, width, height - (floorY + 14));
  let sx = _tileMod(offsetX, 95);
  fill(90, 60, 38);
  for (let x = sx - 95; x < width + 95; x += 95) {
    ellipse(x + 28, floorY + 38, 16, 8);
    ellipse(x + 72, floorY + 56, 12, 6);
  }
  fill(134, 156, 64);
  rect(0, floorY, width, 16);
  fill(178, 192, 78);
  rect(0, floorY, width, 6);
  let gx = _tileMod(offsetX, 26);
  fill(158, 174, 70);
  for (let x = gx - 26; x < width + 26; x += 26) {
    let sway = sin(frameCount * 0.06 + x * 0.04) * 3;
    triangle(x, floorY + 2, x + 7, floorY + 2, x + 4 + sway, floorY - 9);
  }
  pop();
}

// ── Level 9: Woodland Edge (Dappled sunlit forest canopy, birch & oak) ─────
function drawBgForest1(offsetX, floorY) {
  push();
  noStroke();

  // Warm dappled woodland mist sky
  background(156, 198, 164);
  fill(186, 222, 184, 130); rect(0, 0, width, 240);
  fill(122, 166, 128, 110); rect(0, floorY - 180, width, 180);

  // ── FAR LAYER (x0.22): Distant misty pine & oak silhouettes ───────────────
  const farSpan = 280;
  let farOff = offsetX * 0.22;
  let fStart = Math.floor(-farOff / farSpan) - 1;
  let fEnd   = fStart + Math.ceil(width / farSpan) + 3;
  for (let idx = fStart; idx <= fEnd; idx++) {
    let bx = idx * farSpan + farOff;
    fill(96, 142, 108);
    rect(bx + 36, 70, 24, floorY - 70);
    rect(bx + 152, 90, 28, floorY - 90);
    rect(bx + 236, 80, 20, floorY - 80);
    // Soft distant foliage canopy clouds
    fill(84, 132, 96, 210);
    ellipse(bx + 48, 86, 130, 96);
    ellipse(bx + 166, 98, 145, 105);
    ellipse(bx + 246, 82, 115, 88);
  }

  // Diagonal warm sunbeams piercing through forest canopy
  const beamSpan = 340;
  let beamOff = offsetX * 0.35;
  let bStart = Math.floor(-beamOff / beamSpan) - 1;
  let bEnd   = bStart + Math.ceil(width / beamSpan) + 3;
  fill(245, 255, 205, 34);
  for (let idx = bStart; idx <= bEnd; idx++) {
    let lx = idx * beamSpan + beamOff;
    beginShape();
    vertex(lx + 40, 0); vertex(lx + 115, 0);
    vertex(lx + 245, floorY); vertex(lx + 125, floorY);
    endShape(CLOSE);
  }

  // ── MID LAYER (x0.55): Rich oak/birch trunks, leafy canopy & ferns ────────
  const midSpan = 360;
  let midOff = offsetX * 0.55;
  let mStart = Math.floor(-midOff / midSpan) - 1;
  let mEnd   = mStart + Math.ceil(width / midSpan) + 3;
  for (let idx = mStart; idx <= mEnd; idx++) {
    let sx = idx * midSpan + midOff;

    // Thick oak trunk
    fill(102, 74, 52);
    rect(sx + 24, 30, 44, floorY - 30);
    fill(124, 92, 66);
    rect(sx + 30, 30, 12, floorY - 30);
    // Root flare at bottom
    triangle(sx + 24, floorY - 36, sx + 24, floorY, sx + 6, floorY);
    triangle(sx + 68, floorY - 32, sx + 68, floorY, sx + 86, floorY);

    // Lighter birch-style trunk further right
    fill(198, 194, 182);
    rect(sx + 225, 40, 26, floorY - 40);
    fill(92, 86, 78);
    rect(sx + 229, 135, 14, 3.5);
    rect(sx + 234, 210, 12, 3);
    rect(sx + 228, 305, 16, 4);
    rect(sx + 233, 400, 11, 3);

    // Lush fern fronds along forest floor
    fill(64, 134, 68);
    ellipse(sx + 132, floorY - 12, 74, 34);
    fill(84, 160, 80);
    ellipse(sx + 120, floorY - 16, 44, 24);
    ellipse(sx + 148, floorY - 14, 40, 22);
  }

  // Overhanging upper leafy canopy border
  fill(52, 106, 62);
  for (let x = _tileMod(midOff, 110) - 110; x < width + 110; x += 110) {
    ellipse(x + 55, 14, 136, 76);
  }
  fill(74, 136, 76);
  for (let x = _tileMod(midOff, 110) - 110; x < width + 110; x += 110) {
    ellipse(x + 25, 4, 96, 54);
  }

  // ── FOREGROUND FLOOR (x1.0): Mossy woodland earth with roots & pebbles ────
  fill(88, 62, 44);
  rect(0, floorY + 14, width, height - (floorY + 14));
  let rx = _tileMod(offsetX, 110);
  fill(70, 48, 34);
  for (let x = rx - 110; x < width + 110; x += 110) {
    ellipse(x + 32, floorY + 36, 20, 9);
    ellipse(x + 82, floorY + 54, 14, 7);
  }
  // Thick lush forest moss carpet
  fill(66, 134, 62);
  rect(0, floorY, width, 15);
  fill(102, 174, 82);
  rect(0, floorY, width, 5.5);
  pop();
}

// ── Level 10: Deep Ancient Forest (Twilight emerald woods & fireflies) ─────
function drawBgForest2(offsetX, floorY) {
  push();
  noStroke();

  // Balanced twilight emerald-teal woodland backdrop (keeps dark enemies visible!)
  background(66, 98, 96);
  fill(84, 122, 116, 140); rect(0, 120, width, 200);
  fill(56, 86, 84, 130);   rect(0, floorY - 160, width, 160);

  // Soft moonbeams angled down through ancient trees
  const beamSpan = 360;
  let beamOff = offsetX * 0.30;
  let bStart = Math.floor(-beamOff / beamSpan) - 1;
  let bEnd   = bStart + Math.ceil(width / beamSpan) + 3;
  fill(178, 232, 224, 28);
  for (let idx = bStart; idx <= bEnd; idx++) {
    let lx = idx * beamSpan + beamOff;
    beginShape();
    vertex(lx + 60, 0); vertex(lx + 135, 0);
    vertex(lx + 265, floorY); vertex(lx + 145, floorY);
    endShape(CLOSE);
  }

  // ── FAR LAYER (x0.22): Giant ancient tree silhouettes ─────────────────────
  const farSpan = 300;
  let farOff = offsetX * 0.22;
  let fStart = Math.floor(-farOff / farSpan) - 1;
  let fEnd   = fStart + Math.ceil(width / farSpan) + 3;
  for (let idx = fStart; idx <= fEnd; idx++) {
    let bx = idx * farSpan + farOff;
    fill(48, 76, 76);
    rect(bx + 24, 40, 48, floorY - 40);
    rect(bx + 178, 60, 56, floorY - 60);
    fill(42, 68, 70);
    ellipse(bx + 48, 55, 165, 95);
    ellipse(bx + 206, 70, 180, 100);
  }

  // ── MID LAYER (x0.55): Massive mossy redwoods, hanging vines & glow ferns ─
  const midSpan = 390;
  let midOff = offsetX * 0.55;
  let mStart = Math.floor(-midOff / midSpan) - 1;
  let mEnd   = mStart + Math.ceil(width / midSpan) + 3;
  for (let idx = mStart; idx <= mEnd; idx++) {
    let sx = idx * midSpan + midOff;

    // Massive ancient trunk
    fill(66, 54, 52);
    rect(sx + 30, 20, 64, floorY - 20);
    fill(84, 72, 66);
    rect(sx + 40, 20, 14, floorY - 20);
    // Moss patches on bark
    fill(74, 134, 88, 175);
    ellipse(sx + 38, floorY - 90, 24, 46);
    ellipse(sx + 84, floorY - 190, 22, 38);

    // Hanging moss vines from canopy
    stroke(62, 118, 86, 175); strokeWeight(2.5); noFill();
    beginShape();
    vertex(sx + 165, 24);
    quadraticVertex(sx + 176 + sin(frameCount * 0.03 + idx) * 6, 110, sx + 160, 185);
    endShape();
    beginShape();
    vertex(sx + 275, 20);
    quadraticVertex(sx + 266 - sin(frameCount * 0.03 + idx) * 5, 85, sx + 280, 142);
    endShape();
    noStroke();

    // Deep woodland ferns
    fill(46, 102, 78);
    ellipse(sx + 225, floorY - 12, 88, 38);
    fill(62, 128, 96);
    ellipse(sx + 210, floorY - 16, 48, 24);
  }

  // Dark overhanging canopy
  fill(34, 64, 62);
  for (let x = _tileMod(midOff, 120) - 120; x < width + 120; x += 120) {
    ellipse(x + 60, 12, 150, 74);
  }

  // Drifting warm golden fireflies!
  for (let f = 0; f < 16; f++) {
    let fx = _tileMod(f * 89 + sin(frameCount * 0.02 + f) * 24 + offsetX * 0.6, width + 40) - 20;
    let fy = 95 + (f * 47) % (floorY - 140) + cos(frameCount * 0.03 + f * 1.7) * 14;
    let glow = (sin(frameCount * 0.09 + f * 2.1) + 1) * 0.5;
    fill(225, 255, 130, int(35 + glow * 75));
    ellipse(fx, fy, 14 + glow * 6, 14 + glow * 6);
    fill(245, 255, 175, int(130 + glow * 125));
    ellipse(fx, fy, 4, 4);
  }

  // ── FOREGROUND FLOOR (x1.0): Deep mossy forest floor with soft bioluminescent specks ─
  fill(58, 48, 46);
  rect(0, floorY + 14, width, height - (floorY + 14));
  fill(56, 118, 84);
  rect(0, floorY, width, 15);
  fill(96, 168, 118);
  rect(0, floorY, width, 5.5);

  let fx = _tileMod(offsetX, 100);
  for (let x = fx - 100; x < width + 100; x += 100) {
    fill(44, 36, 36);
    ellipse(x + 26, floorY + 38, 18, 8);
    fill(140, 235, 175, 110);
    ellipse(x + 68, floorY + 8, 5, 3);
  }
  pop();
}

// ══════════════════════════════════════════════════════════════════
//  OUTDOOR THEMED PLATFORMS (Static & Moving)
// ══════════════════════════════════════════════════════════════════

function drawOutdoorPlatform(themeId, x, y, w, h, moving, seed) {
  push();
  noStroke();
  seed = seed || Math.floor(w * 7 + y);

  if (themeId === 'city1' || themeId === 'city2') {
    if (moving) {
      // Window-washer / construction hoist scaffold
      fill(158, 118, 68);
      rect(x, y, w, h, 2);
      fill(204, 162, 104);
      rect(x + 2, y + 1.5, w - 4, 4, 1);
      // Steel hoist brackets & blinking amber/cyan LEDs
      fill(66, 74, 86);
      rect(x, y, 8, h, 2, 0, 0, 2);
      rect(x + w - 8, y, 8, h, 0, 2, 2, 0);
      let c = (themeId === 'city2') ? [90, 235, 255] : [255, 195, 55];
      fill(c[0], c[1], c[2]);
      ellipse(x + 4, y + h / 2, 4, 4);
      ellipse(x + w - 4, y + h / 2, 4, 4);
    } else if (themeId === 'city1') {
      // Iron fire-escape balcony ledge
      fill(68, 74, 84);
      rect(x, y, w, h, 2);
      fill(118, 126, 138);
      rect(x + 2, y + 1, w - 4, 3.5, 1);
      fill(44, 48, 56);
      for (let gx = x + 10; gx < x + w - 12; gx += 12) rect(gx, y + 6, 7, 5, 1);
    } else {
      // Neon-trimmed steel downtown billboard ledge
      fill(56, 66, 88);
      rect(x, y, w, h, 2);
      fill(96, 232, 255);
      rect(x + 2, y + 1, w - 4, 3, 1);
      fill(255, 105, 185, 190);
      rect(x + 6, y + h - 4, w - 12, 2.5, 1);
    }
    pop();
    return true;

  } else if (themeId === 'grass1' || themeId === 'grass2') {
    if (moving) {
      // Floating rope-bound wooden plank lift
      fill(134, 96, 58);
      rect(x, y, w, h, 3);
      fill(176, 134, 86);
      rect(x + 3, y + 2, w - 6, 4, 2);
      // Rope wraps near ends
      fill(218, 196, 138);
      rect(x + 9, y, 6, h);
      rect(x + w - 15, y, 6, h);
    } else {
      // Rustic timber bridge plank with subtle grass/moss trim
      fill(138, 98, 60);
      rect(x, y, w, h, 3);
      fill(172, 128, 82);
      rect(x + 2, y + 2, w - 4, 4, 1);
      // Mossy grass cap on top edge
      fill(themeId === 'grass1' ? color(96, 186, 78) : color(166, 182, 74));
      rect(x + 4, y - 1, w - 8, 4, 2);
      // Plank nail dots
      fill(78, 56, 36);
      ellipse(x + 8, y + h * 0.65, 3.5, 3.5);
      ellipse(x + w - 8, y + h * 0.65, 3.5, 3.5);
    }
    pop();
    return true;

  } else if (themeId === 'forest1' || themeId === 'forest2') {
    if (moving) {
      // Suspended vine-wrapped forest log platform
      fill(96, 68, 48);
      rect(x, y, w, h, 5);
      fill(128, 94, 66);
      rect(x + 4, y + 2, w - 8, 3.5, 2);
      // Glowing vine bands
      fill(themeId === 'forest2' ? color(118, 224, 154) : color(92, 168, 78));
      rect(x + 10, y, 5, h, 1);
      rect(x + w - 15, y, 5, h, 1);
    } else {
      // Sturdy mossy tree limb / woodland log
      fill(98, 68, 46);
      rect(x, y, w, h, 5);
      fill(74, 50, 34);
      rect(x + 6, y + h - 4, w - 12, 3, 1);
      // Lush moss blanket across top
      fill(themeId === 'forest2' ? color(74, 152, 104) : color(82, 158, 72));
      rect(x + 3, y - 1, w - 6, 6, 3);
      fill(themeId === 'forest2' ? color(118, 204, 144) : color(118, 194, 92));
      rect(x + 8, y - 1, w - 16, 2.5, 1);
    }
    pop();
    return true;
  }

  pop();
  return false;
}

// ══════════════════════════════════════════════════════════════════
//  OUTDOOR FLOOR OBSTACLES (Substantial Solid Hurdles & Hazards)
// ══════════════════════════════════════════════════════════════════

function drawOutdoorObstacle(type, x, floorY, w, h, phase, variant) {
  push();
  translate(x, floorY);
  noStroke();
  phase   = phase   || 0;
  variant = variant || 0;
  let hw  = w / 2;

  // ── CITY SOLID HURDLES ──────────────────────────────────────────
  if (type === 'city_hydrant') {
    if (variant % 2 === 0) {
      // Galvanized alley trash can + red fire hydrant
      let bx = -hw + 2, bw = w * 0.56;
      fill(132, 142, 150);
      stroke(66, 74, 82); strokeWeight(2);
      rect(bx, -h + 6, bw, h - 6, 3);
      noStroke();
      // Vertical corrugation ribs
      fill(104, 114, 122);
      for (let rx = bx + 7; rx < bx + bw - 6; rx += 9) rect(rx, -h + 14, 3, h - 20);
      // Domed lid (standable top)
      fill(164, 174, 182);
      rect(bx - 3, -h, bw + 6, 8, 3);
      fill(96, 104, 112);
      rect(bx + bw / 2 - 7, -h - 4, 14, 4, 2);

      // Classic red fire hydrant beside can
      let hx = hw - w * 0.22;
      fill(208, 48, 42);
      stroke(118, 24, 22); strokeWeight(1.8);
      rect(hx - 11, -h * 0.72, 22, h * 0.72, 3);
      noStroke();
      fill(238, 86, 72);
      rect(hx - 7, -h * 0.68, 5, h * 0.62, 1);
      // Side nozzles & dome cap
      fill(188, 38, 34);
      rect(hx - 16, -h * 0.52, 32, 9, 2);
      arc(hx, -h * 0.72, 24, 18, PI, 0);
      fill(232, 212, 130);
      rect(hx - 4, -h * 0.86, 8, 5, 1);
    } else {
      // Stacked wooden alley delivery crates
      fill(166, 120, 72);
      stroke(94, 64, 36); strokeWeight(2);
      rect(-hw, -h, w, h, 3);
      // Diagonal brace & slat lines
      stroke(118, 82, 46); strokeWeight(2);
      line(-hw + 6, -h + 6, hw - 6, -6);
      line(hw - 6, -h + 6, -hw + 6, -6);
      noStroke();
      fill(194, 148, 94);
      rect(-hw - 2, -h, w + 4, 8, 2);
    }
    pop(); return true;

  } else if (type === 'city_barrier') {
    // Concrete roadwork jersey barrier with blinking amber warning lamp + newsbox
    fill(146, 152, 162);
    stroke(72, 78, 88); strokeWeight(2);
    beginShape();
    vertex(-hw, 0); vertex(-hw + 8, -h + 10); vertex(hw - 8, -h + 10); vertex(hw, 0);
    endShape(CLOSE);
    noStroke();
    // Orange/white reflective top plank
    fill(236, 118, 36);
    rect(-hw - 2, -h, w + 4, 14, 3);
    fill(245, 245, 245);
    rect(-hw + 14, -h + 1, 14, 12);
    rect(hw - 28,  -h + 1, 14, 12);
    // Blinking amber beacon on top
    let blink = (frameCount % 36) < 18;
    fill(255, 198, 45, blink ? 235 : 85);
    ellipse(0, -h - 6, 12, 12);
    if (blink) {
      fill(255, 210, 80, 70);
      ellipse(0, -h - 6, 26, 26);
    }
    pop(); return true;

  // ── GRASS / MEADOW SOLID HURDLES ────────────────────────────────
  } else if (type === 'meadow_bale') {
    if (variant % 2 === 0) {
      // Chunky golden stacked hay bale with twine bindings
      fill(218, 178, 72);
      stroke(142, 108, 34); strokeWeight(2);
      rect(-hw, -h, w, h, 8);
      noStroke();
      // Straw texture highlights
      fill(242, 208, 104);
      rect(-hw + 6, -h + 4, w - 12, 8, 3);
      stroke(176, 138, 46); strokeWeight(1.5);
      for (let sy = -h + 18; sy < -8; sy += 12) {
        line(-hw + 10, sy, -hw + 28, sy + 2);
        line(4, sy - 2, hw - 10, sy);
      }
      // Twine straps
      noStroke();
      fill(134, 88, 42);
      rect(-hw * 0.48, -h, 5, h);
      rect( hw * 0.36, -h, 5, h);
    } else {
      // Mossy meadow boulder with wildflowers
      fill(136, 142, 138);
      stroke(78, 84, 82); strokeWeight(2);
      rect(-hw, -h, w, h, 18, 18, 4, 4);
      noStroke();
      fill(168, 174, 170);
      rect(-hw + 10, -h + 6, w - 28, 14, 6);
      // Lush grass & daisy crown on top
      fill(96, 182, 76);
      rect(-hw + 6, -h - 2, w - 12, 10, 5);
      fill(255, 248, 220); ellipse(-14, -h - 3, 9, 9);
      fill(255, 208, 48);  ellipse(-14, -h - 3, 4, 4);
      fill(255, 210, 62);  ellipse(18,  -h - 2, 8, 8);
    }
    pop(); return true;

  } else if (type === 'field_crate') {
    // Weathered wooden farm produce crate with green apples/carrots peeking out
    fill(164, 114, 64);
    stroke(92, 60, 32); strokeWeight(2);
    rect(-hw, -h, w, h, 4);
    noStroke();
    // Horizontal plank slats
    fill(134, 88, 46);
    rect(-hw + 4, -h * 0.66, w - 8, 4);
    rect(-hw + 4, -h * 0.33, w - 8, 4);
    // Reinforced top rail (standable)
    fill(192, 142, 88);
    rect(-hw - 2, -h, w + 4, 9, 2);
    // Cute farm harvest accent painted on front
    fill(228, 128, 42);
    ellipse(0, -h * 0.5, 16, 16);
    fill(86, 168, 66);
    triangle(-4, -h * 0.5 - 8, 4, -h * 0.5 - 8, 0, -h * 0.5 - 14);
    pop(); return true;

  // ── FOREST SOLID HURDLES ────────────────────────────────────────
  } else if (type === 'forest_stump') {
    // Mossy hollow tree stump with shelf mushrooms
    fill(106, 74, 48);
    stroke(62, 42, 26); strokeWeight(2);
    beginShape();
    vertex(-hw - 4, 0); vertex(-hw + 6, -h); vertex(hw - 6, -h); vertex(hw + 4, 0);
    endShape(CLOSE);
    noStroke();
    // Bark grooves
    fill(78, 52, 34);
    rect(-hw * 0.45, -h + 14, 5, h - 18, 2);
    rect( hw * 0.22, -h + 18, 5, h - 22, 2);
    // Warm cut-wood ring top + moss fringe
    fill(188, 152, 102);
    rect(-hw + 4, -h, w - 8, 9, 3);
    fill(88, 168, 72);
    rect(-hw + 6, -h - 1, w * 0.45, 6, 3);
    // Decorative shelf fungi on side
    fill(236, 212, 162);
    ellipse(hw - 10, -h * 0.42, 18, 8);
    ellipse(hw - 14, -h * 0.28, 14, 6);
    pop(); return true;

  } else if (type === 'ancient_log') {
    // Fallen moss-covered ancient woodland log / carved stone
    fill(86, 64, 52);
    stroke(48, 36, 30); strokeWeight(2);
    rect(-hw, -h, w, h, 14, 14, 4, 4);
    noStroke();
    // Concentric wood-end ring on front face
    fill(142, 112, 82);
    ellipse(-hw + 22, -h * 0.46, 30, 34);
    stroke(92, 68, 48); strokeWeight(1.5); noFill();
    ellipse(-hw + 22, -h * 0.46, 18, 20);
    ellipse(-hw + 22, -h * 0.46, 8, 10);
    noStroke();
    // Thick glowing emerald moss blanket on top
    fill(66, 146, 98);
    rect(-hw + 4, -h - 1, w - 8, 12, 6);
    fill(126, 218, 154);
    rect(-hw + 12, -h + 1, w - 24, 4, 2);
    pop(); return true;

  // ── OUTDOOR FLOOR HAZARDS ───────────────────────────────────────
  } else if (type === 'oil_flare') {
    // Dark iridescent oil slick + burning red road flare
    fill(36, 34, 48, 215);
    ellipse(0, -3, w, 13);
    fill(92, 68, 132, 150);
    ellipse(-6, -3, w * 0.55, 7);
    fill(54, 148, 162, 130);
    ellipse(10, -3, w * 0.35, 5);
    // Road flare stick & bright flickering red-orange flame
    fill(185, 38, 38);
    rect(-12, -8, 22, 5, 1);
    let flk = (sin(frameCount * 0.35 + phase) + 1) * 0.5;
    fill(255, 95, 35, 95);
    ellipse(12, -16, 28 + flk * 8, 28 + flk * 8);
    fill(255, 130, 35);
    ellipse(12, -15, 14, 18 + flk * 6);
    fill(255, 240, 140);
    ellipse(12, -14, 7, 10 + flk * 4);
    pop(); return true;

  } else if (type === 'manhole_steam') {
    // Telegraphed steaming downtown manhole (synced to simFrame in game)
    let tick  = (typeof simFrame !== 'undefined') ? simFrame : frameCount;
    let cyc   = (tick + Math.floor(phase * 60)) % 180;
    let state = (cyc < 90) ? 'idle' : (cyc < 125) ? 'warn' : 'active';

    // Iron manhole ring + caution cones
    fill(64, 70, 82);
    rect(-hw, -10, w, 10, 3, 3, 0, 0);
    fill(112, 120, 136);
    rect(-hw + 6, -13, w - 12, 4, 2);
    if      (state === 'idle') fill(100, 185, 135);
    else if (state === 'warn') fill(255, 200, 50);
    else                       fill(255, 75, 55);
    ellipse(0, -5, 6, 6);

    if (state === 'warn') {
      for (let i = 0; i < 3; i++) {
        let t = (frameCount * 0.09 + i * 0.33) % 1;
        fill(235, 242, 255, int((1 - t) * 165));
        ellipse(sin(frameCount * 0.4 + i) * 7, -16 - t * 22, 9 + t * 8, 8 + t * 6);
      }
    } else if (state === 'active') {
      let jetH = 86;
      fill(225, 238, 252, 130);
      rect(-hw * 0.52, -13 - jetH, w * 0.52 * 2, jetH, 8);
      for (let i = 0; i < 7; i++) {
        let t = (frameCount * 0.11 + i * 0.143) % 1;
        let py = -14 - t * jetH;
        let px = sin(frameCount * 0.35 + i * 1.9) * (5 + t * 8);
        fill(245, 250, 255, int((1 - t * 0.6) * 210));
        ellipse(px, py, 14 + t * 18, 12 + t * 14);
      }
    }
    pop(); return true;

  } else if (type === 'thorn_bramble' || type === 'thistle_patch') {
    // Spiky thorny bramble / purple thistle hazard patch
    let isThistle = (type === 'thistle_patch');
    // Dark thorny bush base
    fill(isThistle ? color(74, 88, 52) : color(52, 86, 48));
    ellipse(0, -8, w, 20);
    // Sharp upward thorns
    fill(isThistle ? color(158, 72, 168) : color(134, 48, 66));
    for (let i = -3; i <= 3; i++) {
      let tx = i * (w / 8.5);
      let th = 18 + (Math.abs(i) % 2) * 7;
      triangle(tx - 5, -5, tx + 5, -5, tx + sin(i) * 2, -5 - th);
    }
    // Bright crimson/magenta warning tips
    fill(isThistle ? color(238, 128, 245) : color(242, 96, 112));
    for (let i = -2; i <= 2; i += 2) {
      let tx = i * (w / 7.5);
      ellipse(tx, -24, 6, 6);
    }
    pop(); return true;

  } else if (type === 'toadstool_patch' || type === 'spore_briar') {
    // Classic bright red spotted poison toadstools (with gentle spore puffs!)
    let isDeep = (type === 'spore_briar');
    const shrooms = [
      { dx: -w * 0.28, sh: 16, cw: 24, ch: 14 },
      { dx:  0,        sh: 22, cw: 30, ch: 17 },
      { dx:  w * 0.28, sh: 15, cw: 22, ch: 13 }
    ];
    for (let m of shrooms) {
      // Pale stem
      fill(232, 224, 202);
      rect(m.dx - 4.5, -m.sh, 9, m.sh, 2);
      // Bright warning cap
      fill(isDeep ? color(208, 48, 168) : color(218, 38, 42));
      arc(m.dx, -m.sh + 3, m.cw, m.ch * 1.4, PI, 0);
      // White / glowing spots
      fill(isDeep ? color(255, 225, 255) : color(255, 248, 232));
      ellipse(m.dx - m.cw * 0.22, -m.sh - 3, 4.5, 4);
      ellipse(m.dx + m.cw * 0.18, -m.sh - 4, 5, 4);
      ellipse(m.dx,               -m.sh - 7, 4, 3.5);
    }
    // Rising tiny spore wisps
    for (let i = 0; i < 4; i++) {
      let t  = (frameCount * 0.035 + i * 0.27 + phase) % 1;
      let sx = -hw * 0.5 + i * (w * 0.34) + sin(frameCount * 0.08 + i) * 4;
      let sy = -22 - t * 22;
      fill(isDeep ? color(235, 130, 255, int((1 - t) * 210)) : color(255, 175, 145, int((1 - t) * 200)));
      ellipse(sx, sy, 4.5, 4.5);
    }
    pop(); return true;
  }

  pop();
  return false;
}
