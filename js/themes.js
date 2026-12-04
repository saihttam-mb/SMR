// Super Mole Rat – Lab Escape
// Theme Artwork System for Levels 1–4 (Lab & Ventilation Escape)
// Self-contained procedural p5.js draw helpers:
//   - 3-layer parallax backgrounds (far x0.25, mid x0.55, foreground floor x1.0)
//   - Themed static & moving platforms
//   - Themed floor elements to jump over (substantial solid hurdles & floor hazards)
//   - Optional subtle contrast rim for dark enemies in darker biomes

const LEVEL_THEMES = {
  lab1: {
    id: 'lab1',
    levelNum: 1,
    name: 'Containment Lab',
    subtitle: 'Lab Workbench · Floor B2',
    darkBiome: false,
    hurdleType: 'lab_equipment',
    hurdleSize: { w: 82, h: 68 },
    hazardType: 'acid_spill',
    hazardSize: { w: 78, h: 18 },
    hurdleLabel: 'Test-Tube Rack / Microscope & Flasks (Solid Hurdle)',
    hazardLabel: 'Spilled Flask & Acid Puddle (Hazard)'
  },
  lab2: {
    id: 'lab2',
    levelNum: 2,
    name: 'Bio-Hazard Wing',
    subtitle: 'Containment Alert · Sector C',
    darkBiome: false,
    hurdleType: 'bio_drums',
    hurdleSize: { w: 78, h: 68 },
    hazardType: 'spark_cable',
    hazardSize: { w: 72, h: 18 },
    hurdleLabel: 'Heavy Bio-Hazard Drums (Solid Hurdle)',
    hazardLabel: 'Live Floor Cable (Hazard)'
  },
  vent1: {
    id: 'vent1',
    levelNum: 3,
    name: 'Main Air Ducts',
    subtitle: 'HVAC Shaft · Duct A-03',
    darkBiome: true,
    hurdleType: 'duct_filter',
    hurdleSize: { w: 82, h: 68 },
    hazardType: 'floor_fan',
    hazardSize: { w: 72, h: 18 },
    hurdleLabel: 'HVAC Air-Filter Cabinet (Solid Hurdle)',
    hazardLabel: 'Floor Fan Grate (Hazard)'
  },
  vent2: {
    id: 'vent2',
    levelNum: 4,
    name: 'Deep Exhaust Shafts',
    subtitle: 'Thermal Vent · Exhaust B-04',
    darkBiome: true,
    hurdleType: 'pipe_manifold',
    hurdleSize: { w: 84, h: 70 },
    hazardType: 'steam_vent',
    hazardSize: { w: 68, h: 18 },
    hurdleLabel: 'Bolted Pipe Manifold (Solid Hurdle)',
    hazardLabel: 'Steam-Jet Vent (Telegraphed Hazard)'
  }
};

function getThemeForLevel(lvl) {
  if (lvl === 1) return LEVEL_THEMES.lab1;
  if (lvl === 2) return LEVEL_THEMES.lab2;
  if (lvl === 3) return LEVEL_THEMES.vent1;
  if (lvl === 4) return LEVEL_THEMES.vent2;
  if (lvl === 5 && LEVEL_THEMES.city1)    return LEVEL_THEMES.city1;
  if (lvl === 6 && LEVEL_THEMES.city2)    return LEVEL_THEMES.city2;
  if (lvl >= 13 && LEVEL_THEMES.jungle13) return LEVEL_THEMES.jungle13;
  if (typeof SEWER_LEVEL_META !== 'undefined' && SEWER_LEVEL_META[lvl]) {
    return { id: 'sewer_' + lvl, levelNum: lvl, name: SEWER_LEVEL_META[lvl].name, darkBiome: true };
  }
  return null;
}

// Helper for seamless positive modulo tiling
function _tileMod(val, span) {
  return ((val % span) + span) % span;
}

// Deterministic small hash for repeatable decorative props per tile index
function _tileHash(idx, salt) {
  let n = Math.imul(idx ^ (salt || 0), 2654435761);
  n = ((n ^ (n >>> 13)) >>> 0) % 1000;
  return n / 1000;
}

// ══════════════════════════════════════════════════════════════════
//  BACKGROUNDS (3-layer parallax)
// ══════════════════════════════════════════════════════════════════

function drawThemedBackground(themeId, offsetX, floorY) {
  floorY = (floorY !== undefined) ? floorY : FLOOR_Y;
  if      (themeId === 'lab1')  drawBgLab1(offsetX, floorY);
  else if (themeId === 'lab2')  drawBgLab2(offsetX, floorY);
  else if (themeId === 'vent1') drawBgVent1(offsetX, floorY);
  else if (themeId === 'vent2') drawBgVent2(offsetX, floorY);
  else if (typeof drawJungleBackground === 'function' &&
           drawJungleBackground(themeId, offsetX, floorY)) return;
  else if (typeof drawOutdoorBackground === 'function' &&
           drawOutdoorBackground(themeId, offsetX, floorY)) return;
  else                          drawBackground();
}

// ── Level 1: Containment Lab (Running across the lab workbench!) ──
function drawBgLab1(offsetX, floorY) {
  push();
  noStroke();

  // Base clinical mint-slate wall behind the workbench
  background(194, 212, 205);

  // Soft vertical wall lighting gradient
  fill(210, 226, 220, 95);
  rect(0, 18, width, 160);
  fill(170, 190, 183, 85);
  rect(0, floorY - 125, width, 125);

  // Clean wall tile grid (lines instead of 150+ rect calls — 6x faster!)
  let midOff = offsetX * 0.55;
  const tw = 84, th = 52;
  stroke(174, 192, 185, 140);
  strokeWeight(1);
  let ox = _tileMod(midOff, tw);
  for (let x = ox - tw; x < width + tw; x += tw) line(x, 26, x, floorY - 16);
  for (let y = 26; y < floorY - 16; y += th)     line(0, y, width, y);
  noStroke();

  // ── FAR LAYER (x0.25): Observation windows, specimen tanks, ECG monitors ──
  const farSpan = 440;
  let farOff = offsetX * 0.25;
  let farStartIdx = Math.floor(-farOff / farSpan) - 1;
  let farEndIdx   = farStartIdx + Math.ceil(width / farSpan) + 3;

  for (let idx = farStartIdx; idx <= farEndIdx; idx++) {
    let bx = idx * farSpan + farOff;

    // Observation window looking into recessed dark lab bay
    let wx = bx + 36, wy = 96, ww = 212, wh = 152;
    fill(142, 162, 156);
    rect(wx - 6, wy - 6, ww + 12, wh + 12, 6);
    fill(42, 64, 68);
    rect(wx, wy, ww, wh, 3);

    // Distant lab bay shelves & silhouettes inside window
    fill(54, 82, 86);
    rect(wx + 12, wy + 94, ww - 24, 6);
    rect(wx + 12, wy + 124, ww - 24, 28);
    fill(80, 195, 165, 150);
    rect(wx + 28, wy + 76, 12, 18, 2);
    fill(110, 220, 235, 140);
    rect(wx + 48, wy + 80, 10, 14, 2);
    fill(235, 195, 85, 130);
    rect(wx + 66, wy + 72, 14, 22, 3);

    // Glowing green specimen tank inside window
    let tx = wx + 138, ty = wy + 20, twk = 46, thk = 104;
    fill(26, 44, 48);
    rect(tx - 4, ty - 6, twk + 8, 10, 2);
    rect(tx - 4, ty + thk - 4, twk + 8, 10, 2);
    fill(40, 175, 135, 175);
    rect(tx, ty + 4, twk, thk - 8, 4);
    fill(110, 245, 195, 95);
    rect(tx + 5, ty + 8, 9, thk - 16, 3);
    fill(200, 255, 235, 170);
    for (let b = 0; b < 4; b++) {
      let by = ty + thk - 12 - ((frameCount * 0.7 + b * 24 + idx * 17) % (thk - 22));
      let bxx = tx + 14 + sin(frameCount * 0.06 + b * 2) * 8 + b * 4;
      ellipse(bxx, by, 4 + (b % 2) * 2, 4 + (b % 2) * 2);
    }

    // Diagonal window glass glare
    fill(220, 245, 245, 28);
    beginShape();
    vertex(wx + 16, wy); vertex(wx + 58, wy);
    vertex(wx + 18, wy + wh); vertex(wx, wy + wh);
    endShape(CLOSE);
    beginShape();
    vertex(wx + 76, wy); vertex(wx + 94, wy);
    vertex(wx + 54, wy + wh); vertex(wx + 36, wy + wh);
    endShape(CLOSE);

    // Wall ECG / telemetry monitor
    let mx = bx + 292, my = 116, mw = 96, mh = 68;
    fill(118, 136, 132);
    rect(mx - 4, my - 4, mw + 8, mh + 14, 5);
    fill(20, 42, 44);
    rect(mx, my, mw, mh, 3);
    stroke(65, 235, 165, 210);
    strokeWeight(1.6);
    noFill();
    beginShape();
    for (let px = 4; px < mw - 4; px += 4) {
      let phase = (px + frameCount * 1.4 + idx * 20) * 0.14;
      let spike = (abs(sin(phase * 0.5)) > 0.92) ? -14 : 0;
      let py = my + mh * 0.52 + sin(phase) * 5 + spike;
      vertex(mx + px, py);
    }
    endShape();
    noStroke();
    fill(70, 230, 120); ellipse(mx + 12, my + mh + 5, 5, 5);
    fill(240, 195, 60); ellipse(mx + 24, my + mh + 5, 5, 5);
  }

  // ── MID LAYER (x0.55): Structural columns, fluorescent lights, wall signs ──
  const midSpan = 380;
  let mStart = Math.floor(-midOff / midSpan) - 1;
  let mEnd   = mStart + Math.ceil(width / midSpan) + 3;
  for (let idx = mStart; idx <= mEnd; idx++) {
    let sx = idx * midSpan + midOff;

    // Structural vertical steel pillar
    fill(146, 166, 159);
    rect(sx, 20, 24, floorY - 34);
    fill(168, 188, 182);
    rect(sx + 4, 20, 5, floorY - 34);
    fill(122, 140, 134);
    rect(sx + 19, 20, 5, floorY - 34);

    // Overhead fluorescent ceiling fixture + soft light cone
    let lx = sx + midSpan * 0.5;
    fill(235, 255, 248, 28);
    beginShape();
    vertex(lx - 42, 34); vertex(lx + 42, 34);
    vertex(lx + 115, 285); vertex(lx - 115, 285);
    endShape(CLOSE);
    fill(120, 138, 132);
    rect(lx - 46, 20, 92, 10, 2);
    fill(235, 255, 250);
    rect(lx - 40, 28, 80, 5, 2);

    // Wall lab notices above the bench backsplash
    if (_tileHash(idx, 11) > 0.3) {
      let signX = sx + 64, signY = floorY - 134;
      fill(238, 244, 238);
      stroke(120, 140, 134);
      strokeWeight(1.4);
      rect(signX, signY, 54, 40, 3);
      noStroke();
      if (idx % 2 === 0) {
        fill(235, 195, 45);
        triangle(signX + 27, signY + 6, signX + 13, signY + 30, signX + 41, signY + 30);
        fill(40, 40, 35);
        rect(signX + 25.5, signY + 14, 3, 9, 1);
        ellipse(signX + 27, signY + 26.5, 3, 3);
      } else {
        fill(45, 145, 125);
        rect(signX + 4, signY + 4, 46, 11, 2);
        fill(235, 250, 245);
        textSize(8); textAlign(CENTER, CENTER);
        text('BENCH B2', signX + 27, signY + 9.5);
        fill(95, 115, 110);
        rect(signX + 8, signY + 20, 38, 3, 1);
        rect(signX + 8, signY + 27, 28, 3, 1);
        rect(signX + 8, signY + 33, 34, 3, 1);
      }
    }
  }

  // Ceiling cornice strip + color-coded lab gas/water pipes
  fill(134, 152, 146);
  rect(0, 0, width, 22);
  fill(95, 148, 135);
  rect(0, 14, width, 4);
  fill(185, 145, 75);
  rect(0, 20, width, 3);

  // ── BACK EDGE OF WORKBENCH (x0.85): Backsplash + muted distant tabletop props ─
  // Drawn softer & lower-contrast so interactive foreground hurdles pop cleanly!
  fill(128, 144, 140);
  rect(0, floorY - 18, width, 18);
  fill(158, 174, 170);
  rect(0, floorY - 18, width, 3);

  const propSpan = 360;
  let propOff = offsetX * 0.85;
  let pStart = Math.floor(-propOff / propSpan) - 1;
  let pEnd   = pStart + Math.ceil(width / propSpan) + 3;
  for (let idx = pStart; idx <= pEnd; idx++) {
    let px = idx * propSpan + propOff;

    // Wall electrical outlet strip on backsplash
    fill(188, 198, 194);
    rect(px + 24, floorY - 15, 36, 10, 2);
    fill(84, 96, 94);
    rect(px + 29, floorY - 12, 5, 4);
    rect(px + 39, floorY - 12, 5, 4);
    rect(px + 49, floorY - 12, 5, 4);

    // Muted background reagent bottles & swan-neck lab faucet (pure scenery)
    if (idx % 2 === 0) {
      // Softly tinted reagent bottle cluster against backsplash
      fill(130, 178, 168, 135);
      rect(px + 128, floorY - 40, 14, 24, 3);
      fill(100, 128, 124, 160);
      rect(px + 131, floorY - 44, 8, 5, 1);

      fill(175, 162, 122, 135);
      rect(px + 148, floorY - 34, 12, 18, 2);
      fill(110, 118, 114, 160);
      rect(px + 150, floorY - 38, 8, 4, 1);

      fill(142, 168, 188, 135);
      triangle(px + 166, floorY - 16, px + 184, floorY - 16, px + 175, floorY - 42);
      rect(px + 172, floorY - 46, 6, 8, 1);
    } else {
      // Gooseneck lab bench faucet + small clipboard
      stroke(118, 136, 134);
      strokeWeight(4);
      noFill();
      beginShape();
      vertex(px + 176, floorY - 14);
      vertex(px + 176, floorY - 46);
      quadraticVertex(px + 176, floorY - 62, px + 194, floorY - 56);
      vertex(px + 194, floorY - 44);
      endShape();
      noStroke();
      fill(96, 114, 112);
      rect(px + 168, floorY - 18, 16, 6, 2);
      // Tiny cyan cold-water handle
      fill(92, 182, 200);
      ellipse(px + 170, floorY - 22, 6, 6);
    }
  }

  // ── FOREGROUND WORKBENCH SURFACE & CABINETS (x1.0) ────────────────────────
  // Thick chemical-resistant black/charcoal lab countertop (y = floorY .. floorY + 15)
  fill(64, 72, 76);
  rect(0, floorY, width, 15);
  // Crisp light slate top sheen (gives mole rat & ants crisp footing)
  fill(106, 118, 122);
  rect(0, floorY, width, 4);
  // Under-lip shadow beneath countertop overhang
  fill(34, 40, 44);
  rect(0, floorY + 15, width, 5);

  // Under-bench laboratory cabinetry (scrolling at x1.0)
  fill(172, 184, 178);
  rect(0, floorY + 20, width, height - (floorY + 20));

  const cabW = 140;
  let cx0 = Math.floor(-offsetX / cabW) - 1;
  let cx1 = cx0 + Math.ceil(width / cabW) + 3;
  for (let idx = cx0; idx <= cx1; idx++) {
    let cx = idx * cabW + offsetX;
    let cabY = floorY + 20;
    let cabH = height - cabY;

    if (idx % 4 === 2) {
      // Open knee-space recess under bench with dark shadow + drain pipe
      fill(76, 86, 86);
      rect(cx + 4, cabY, cabW - 8, cabH);
      fill(56, 64, 66);
      rect(cx + 4, cabY, cabW - 8, 10);
      // Vertical under-sink pipe
      fill(118, 128, 126);
      rect(cx + cabW * 0.5 - 6, cabY, 12, cabH);
      fill(145, 156, 154);
      rect(cx + cabW * 0.5 - 9, cabY + 24, 18, 7, 2);
    } else {
      // Lab cabinet module with two sleek drawers & steel bar handles
      fill(158, 172, 166);
      stroke(114, 128, 124);
      strokeWeight(1.5);
      rect(cx + 4, cabY + 3, cabW - 8, cabH - 6, 3);
      noStroke();
      // Top shallow drawer
      fill(182, 194, 188);
      rect(cx + 10, cabY + 7, cabW - 20, 20, 2);
      // Drawer metallic handle
      fill(96, 110, 108);
      rect(cx + cabW * 0.5 - 18, cabY + 15, 36, 4, 2);
      // Lower deep drawer
      fill(176, 188, 182);
      rect(cx + 10, cabY + 32, cabW - 20, cabH - 38, 2);
      fill(96, 110, 108);
      rect(cx + cabW * 0.5 - 18, cabY + 42, 36, 4, 2);
    }
  }

  pop();
}

// ── Level 2: Bio-Hazard Wing (Alert-lit darker lab) ───────────────
function drawBgLab2(offsetX, floorY) {
  push();
  noStroke();

  // Deeper slate-olive lab wall (mid-value so dark enemies still pop)
  background(132, 144, 142);

  // Subtle vertical shadow bands
  fill(96, 108, 108, 100);
  rect(0, 20, width, 110);
  fill(104, 114, 110, 85);
  rect(0, floorY - 110, width, 110);

  // Wall panel grid (lines instead of 120+ rect calls — 6x faster!)
  let midOff = offsetX * 0.55;
  const pw = 105, ph = 64;
  stroke(106, 118, 116, 145);
  strokeWeight(1);
  let ox = _tileMod(midOff, pw);
  for (let x = ox - pw; x < width + pw; x += pw) line(x, 24, x, floorY - 62);
  for (let y = 24; y < floorY - 62; y += ph)     line(0, y, width, y);
  noStroke();

  // ── FAR LAYER (x0.25): Cracked bio-vats, steel lockers, fume hoods ────────
  const farSpan = 460;
  let farOff = offsetX * 0.25;
  let fStart = Math.floor(-farOff / farSpan) - 1;
  let fEnd   = fStart + Math.ceil(width / farSpan) + 3;

  for (let idx = fStart; idx <= fEnd; idx++) {
    let bx = idx * farSpan + farOff;

    // Steel locker bank
    let lx = bx + 28, ly = 165, lw = 116, lh = floorY - 165 - 66;
    fill(86, 98, 102);
    rect(lx, ly, lw, lh, 3);
    for (let k = 0; k < 3; k++) {
      let dx = lx + 6 + k * 36;
      fill(98, 112, 116);
      rect(dx, ly + 8, 32, lh - 16, 2);
      fill(60, 72, 76);
      for (let v = 0; v < 4; v++) rect(dx + 6, ly + 16 + v * 6, 20, 2.5);
      fill(150, 165, 168);
      rect(dx + 25, ly + lh * 0.5, 3, 14, 1);
    }

    // Tall amber bio-containment cylinder vat
    let vx = bx + 205, vy = 108, vw = 76, vh = 215;
    fill(64, 74, 78);
    rect(vx - 8, vy - 10, vw + 16, 18, 3);
    rect(vx - 8, vy + vh - 6, vw + 16, 22, 3);
    fill(175, 120, 35, 165);
    rect(vx, vy + 8, vw, vh - 14, 6);
    fill(235, 180, 65, 85);
    rect(vx + 8, vy + 14, 14, vh - 26, 4);
    if (idx % 2 === 0) {
      stroke(230, 240, 240, 140);
      strokeWeight(1.2);
      line(vx + 52, vy + 36, vx + 38, vy + 58);
      line(vx + 38, vy + 58, vx + 46, vy + 76);
      line(vx + 38, vy + 58, vx + 26, vy + 66);
      noStroke();
    }
    fill(255, 225, 130, 155);
    for (let b = 0; b < 4; b++) {
      let by = vy + vh - 16 - ((frameCount * 0.9 + b * 44 + idx * 19) % (vh - 36));
      ellipse(vx + 22 + b * 11, by, 5, 5);
    }

    // Fume hood / chemical bench alcove
    let hx = bx + 324, hy = 152, hw = 104, hh = 175;
    fill(78, 88, 92);
    rect(hx, hy, hw, hh, 4);
    fill(42, 52, 56);
    rect(hx + 8, hy + 28, hw - 16, 86, 2);
    fill(96, 108, 112);
    rect(hx + 6, hy + 6, hw - 12, 18, 2);
    fill(110, 230, 120, 140);
    rect(hx + 34, hy + 88, 14, 24, 3);
    fill(235, 120, 50, 130);
    rect(hx + 58, hy + 94, 12, 18, 3);
  }

  // ── MID LAYER (x0.55): Hazard dado band, steel columns, pulsing beacons ───
  let dadoY = floorY - 62;
  fill(56, 62, 64);
  rect(0, dadoY, width, 16);
  let stripeOff = _tileMod(midOff, 28);
  fill(218, 174, 36);
  for (let x = stripeOff - 28; x < width + 28; x += 28) {
    beginShape();
    vertex(x, dadoY + 16); vertex(x + 12, dadoY + 16);
    vertex(x + 20, dadoY); vertex(x + 8, dadoY);
    endShape(CLOSE);
  }
  fill(102, 112, 112);
  rect(0, dadoY + 16, width, floorY - (dadoY + 16));

  const midSpan = 360;
  let mStart = Math.floor(-midOff / midSpan) - 1;
  let mEnd   = mStart + Math.ceil(width / midSpan) + 3;
  for (let idx = mStart; idx <= mEnd; idx++) {
    let sx = idx * midSpan + midOff;

    fill(84, 94, 96);
    rect(sx, 20, 30, floorY - 20);
    fill(104, 114, 116);
    rect(sx + 5, 20, 6, floorY - 20);
    fill(64, 72, 74);
    rect(sx + 23, 20, 7, floorY - 20);

    stroke(48, 54, 58);
    strokeWeight(2.4);
    noFill();
    beginShape();
    vertex(sx + 28, 34);
    quadraticVertex(sx + midSpan * 0.5, 76, sx + midSpan, 34);
    endShape();
    noStroke();

    let bx = sx + midSpan * 0.5;
    let pulse = (sin(frameCount * 0.08 + idx * 1.7) + 1) * 0.5;
    fill(255, 130, 35, int(14 + pulse * 36));
    beginShape();
    vertex(bx - 14, 34); vertex(bx + 14, 34);
    vertex(bx + 115, 280); vertex(bx - 115, 280);
    endShape(CLOSE);
    fill(70, 78, 80);
    rect(bx - 16, 20, 32, 9, 2);
    fill(220 + int(pulse * 35), 75 + int(pulse * 70), 25);
    arc(bx, 29, 22, 18, 0, PI);
    fill(255, 225, 120, int(100 + pulse * 140));
    ellipse(bx, 33, 8 + pulse * 4, 6 + pulse * 3);
  }

  fill(78, 86, 88);
  rect(0, 0, width, 22);
  fill(175, 120, 35);
  rect(0, 19, width, 3);

  // ── FOREGROUND FLOOR (x1.0): Dark epoxy lab floor with yellow edge trim ───
  fill(104, 110, 112);
  rect(0, floorY, width, height - floorY);
  fill(212, 168, 42);
  rect(0, floorY, width, 5);
  fill(74, 80, 82);
  rect(0, floorY + 5, width, 4);

  stroke(84, 90, 92);
  strokeWeight(1.2);
  let fx = _tileMod(offsetX, 96);
  for (let x = fx - 96; x < width + 96; x += 96) {
    line(x, floorY + 8, x, height);
  }
  line(0, floorY + 44, width, floorY + 44);
  noStroke();
  pop();
}

// ── Level 3: Main Air Ducts (Galvanized sheet-metal HVAC) ─────────
function drawBgVent1(offsetX, floorY) {
  push();
  noStroke();

  background(112, 126, 138);

  fill(76, 88, 98, 120);
  rect(0, 0, width, 74);
  fill(82, 94, 104, 105);
  rect(0, floorY - 76, width, 76);

  // ── FAR LAYER (x0.25): Giant spinning exhaust fans & light-shaft grates ───
  const farSpan = 440;
  let farOff = offsetX * 0.25;
  let fStart = Math.floor(-farOff / farSpan) - 1;
  let fEnd   = fStart + Math.ceil(width / farSpan) + 3;

  for (let idx = fStart; idx <= fEnd; idx++) {
    let bx = idx * farSpan + farOff;

    let fx = bx + 125, fy = 260, fr = 86;
    fill(64, 74, 84);
    ellipse(fx, fy, fr * 2 + 16, fr * 2 + 16);
    fill(40, 48, 56);
    ellipse(fx, fy, fr * 2, fr * 2);

    push();
    translate(fx, fy);
    rotate(frameCount * 0.018 + idx * 1.2);
    fill(84, 96, 108);
    for (let b = 0; b < 5; b++) {
      rotate(TWO_PI / 5);
      beginShape();
      vertex(0, -10); vertex(fr - 10, -20);
      vertex(fr - 8, 10); vertex(0, 10);
      endShape(CLOSE);
    }
    fill(106, 120, 132);
    ellipse(0, 0, 28, 28);
    fill(64, 74, 84);
    ellipse(0, 0, 12, 12);
    pop();

    stroke(92, 106, 118);
    strokeWeight(4);
    noFill();
    ellipse(fx, fy, fr * 2 + 4, fr * 2 + 4);
    strokeWeight(2);
    line(fx - fr, fy, fx + fr, fy);
    line(fx, fy - fr, fx, fy + fr);
    noStroke();

    let gx = bx + 266, gy = 148, gw = 128, gh = 160;
    fill(74, 86, 96);
    rect(gx - 6, gy - 6, gw + 12, gh + 12, 4);
    fill(158, 198, 204);
    rect(gx, gy, gw, gh, 2);
    fill(82, 94, 106);
    for (let ly = gy + 8; ly < gy + gh; ly += 16) {
      rect(gx, ly, gw, 7);
    }
    fill(190, 232, 238, 28);
    beginShape();
    vertex(gx, gy); vertex(gx + gw, gy);
    vertex(gx + gw + 85, floorY); vertex(gx + 35, floorY);
    endShape(CLOSE);
  }

  // ── MID LAYER (x0.55): Riveted sheet-metal panels with X-creases & stencils ─
  let midOff = offsetX * 0.55;
  const panelW = 190;
  let mStart = Math.floor(-midOff / panelW) - 1;
  let mEnd   = mStart + Math.ceil(width / panelW) + 3;

  for (let idx = mStart; idx <= mEnd; idx++) {
    let px = idx * panelW + midOff;

    fill(86, 98, 110);
    rect(px - 4, 30, 8, floorY - 30);
    fill(142, 156, 168);
    rect(px - 1, 30, 2, floorY - 30);

    stroke(132, 146, 158, 90);
    strokeWeight(1.2);
    line(px + 8, 38, px + panelW - 8, floorY - 26);
    stroke(84, 96, 108, 85);
    line(px + panelW - 8, 38, px + 8, floorY - 26);
    noStroke();

    fill(164, 178, 190);
    for (let ry = 52; ry < floorY - 20; ry += 56) {
      ellipse(px + 10, ry, 4.5, 4.5);
      ellipse(px + panelW - 10, ry, 4.5, 4.5);
    }

    if (idx % 2 === 0) {
      fill(158, 174, 188, 185);
      textSize(11);
      textAlign(LEFT, TOP);
      text('DUCT A-03  \u2192', px + 22, 54);
    }
  }

  fill(78, 90, 102);
  rect(0, 0, width, 32);
  fill(134, 148, 160);
  rect(0, 28, width, 4);

  fill(225, 240, 250, 85);
  for (let d = 0; d < 12; d++) {
    let dx = _tileMod(d * 83 + frameCount * (0.9 + (d % 3) * 0.4) + offsetX * 0.7, width + 40) - 20;
    let dy = 80 + (d * 37) % (floorY - 120) + sin(frameCount * 0.04 + d) * 6;
    ellipse(dx, dy, 3, 2);
  }

  // ── FOREGROUND FLOOR (x1.0): Riveted sheet-metal duct walkway ─────────────
  fill(92, 104, 116);
  rect(0, floorY, width, height - floorY);
  fill(152, 166, 178);
  rect(0, floorY, width, 5);
  fill(68, 78, 88);
  rect(0, floorY + 5, width, 4);

  let fx = _tileMod(offsetX, 110);
  for (let x = fx - 110; x < width + 110; x += 110) {
    stroke(68, 78, 88);
    strokeWeight(1.5);
    line(x, floorY + 6, x, height);
    noStroke();
    fill(140, 154, 166);
    ellipse(x + 12, floorY + 18, 5, 5);
    ellipse(x + 98, floorY + 18, 5, 5);
    fill(78, 90, 100);
    rect(x + 28, floorY + 15, 54, 5, 2);
    rect(x + 28, floorY + 34, 54, 5, 2);
  }
  pop();
}

// ── Level 4: Deep Exhaust Shafts (Hot industrial ductwork) ────────
function drawBgVent2(offsetX, floorY) {
  push();
  noStroke();

  background(104, 98, 102);

  fill(175, 92, 38, 42);
  rect(0, floorY - 180, width, 180);
  fill(66, 62, 68, 115);
  rect(0, 0, width, 82);

  // ── FAR LAYER (x0.25): Glowing heat-exchanger vents & fast turbines ───────
  const farSpan = 420;
  let farOff = offsetX * 0.25;
  let fStart = Math.floor(-farOff / farSpan) - 1;
  let fEnd   = fStart + Math.ceil(width / farSpan) + 3;

  for (let idx = fStart; idx <= fEnd; idx++) {
    let bx = idx * farSpan + farOff;

    let gx = bx + 34, gy = 136, gw = 148, gh = 175;
    let glowPulse = (sin(frameCount * 0.06 + idx) + 1) * 0.5;
    fill(62, 58, 62);
    rect(gx - 6, gy - 6, gw + 12, gh + 12, 4);
    fill(195 + int(glowPulse * 35), 95 + int(glowPulse * 30), 30, 195);
    rect(gx, gy, gw, gh, 2);
    fill(255, 175, 70, int(80 + glowPulse * 70));
    for (let cy = gy + 24; cy < gy + gh - 12; cy += 36) {
      rect(gx + 10, cy, gw - 20, 12, 4);
    }
    fill(66, 62, 66);
    for (let sy = gy + 6; sy < gy + gh; sy += 15) {
      rect(gx, sy, gw, 7);
    }

    let tx = bx + 298, ty = 248, tr = 76;
    fill(58, 54, 58);
    ellipse(tx, ty, tr * 2 + 16, tr * 2 + 16);
    fill(185, 88, 28, int(130 + glowPulse * 45));
    ellipse(tx, ty, tr * 2, tr * 2);

    push();
    translate(tx, ty);
    rotate(-frameCount * 0.055 + idx);
    fill(68, 64, 68);
    for (let b = 0; b < 6; b++) {
      rotate(TWO_PI / 6);
      beginShape();
      vertex(0, -8); vertex(tr - 8, -16);
      vertex(tr - 6, 8); vertex(0, 8);
      endShape(CLOSE);
    }
    fill(92, 86, 88);
    ellipse(0, 0, 26, 26);
    pop();

    stroke(82, 76, 78);
    strokeWeight(4);
    noFill();
    ellipse(tx, ty, tr * 2 + 4, tr * 2 + 4);
    noStroke();
  }

  // ── MID LAYER (x0.55): Weathered iron plates, hot pipes, red cage lamps ───
  let midOff = offsetX * 0.55;
  const panelW = 200;
  let mStart = Math.floor(-midOff / panelW) - 1;
  let mEnd   = mStart + Math.ceil(width / panelW) + 3;

  for (let idx = mStart; idx <= mEnd; idx++) {
    let px = idx * panelW + midOff;

    fill(74, 68, 72);
    rect(px - 5, 30, 10, floorY - 30);
    fill(128, 118, 118);
    rect(px - 1, 30, 2, floorY - 30);

    if (_tileHash(idx, 7) > 0.3) {
      fill(138, 76, 48, 75);
      rect(px + 18, floorY - 92, 48, 28, 6);
      rect(px + 132, 68, 34, 22, 5);
    }

    fill(144, 134, 134);
    for (let ry = 48; ry < floorY - 20; ry += 52) {
      ellipse(px + 11, ry, 5, 5);
      ellipse(px + panelW - 11, ry, 5, 5);
    }

    if (idx % 2 === 0) {
      let lx = px + panelW * 0.5;
      let flick = (sin(frameCount * 0.14 + idx * 2.3) > -0.6) ? 1 : 0.45;
      fill(255, 115, 40, int(35 * flick));
      ellipse(lx, 46, 95, 70);
      fill(62, 58, 62);
      rect(lx - 12, 30, 24, 8, 2);
      fill(255, 135, 45, int(225 * flick));
      ellipse(lx, 42, 16, 14);
      stroke(55, 50, 52); strokeWeight(1.2); noFill();
      arc(lx, 40, 20, 20, 0, PI);
      noStroke();
    } else {
      fill(158, 144, 138, 195);
      textSize(10); textAlign(LEFT, TOP);
      text('EXHAUST B-04 // HOT', px + 24, 52);
    }
  }

  fill(70, 66, 70);
  rect(0, 0, width, 32);
  fill(132, 112, 98);
  rect(0, 22, width, 9);
  fill(164, 142, 124);
  rect(0, 23, width, 2.5);

  for (let d = 0; d < 14; d++) {
    let dx = _tileMod(d * 71 + frameCount * 0.6 + offsetX * 0.75, width + 30) - 15;
    let dy = floorY - ((d * 43 + frameCount * (0.7 + (d % 3) * 0.3)) % (floorY - 70));
    fill(255, 185, 105, 95);
    ellipse(dx, dy, 3, 3);
  }

  // ── FOREGROUND FLOOR (x1.0): Heavy bolted iron grate with warm underglow ──
  fill(84, 78, 82);
  rect(0, floorY, width, height - floorY);
  let fx = _tileMod(offsetX, 100);
  for (let x = fx - 100; x < width + 100; x += 100) {
    fill(235, 118, 36, 125);
    rect(x + 22, floorY + 16, 56, 8, 2);
    rect(x + 22, floorY + 34, 56, 8, 2);
    fill(70, 64, 68);
    for (let gx = x + 32; gx < x + 76; gx += 12) {
      rect(gx, floorY + 14, 4, 30);
    }
    stroke(58, 52, 56); strokeWeight(1.6);
    line(x, floorY + 6, x, height);
    noStroke();
    fill(142, 130, 128);
    ellipse(x + 10, floorY + 14, 5, 5);
    ellipse(x + 90, floorY + 14, 5, 5);
  }
  fill(158, 142, 134);
  rect(0, floorY, width, 5);
  fill(60, 54, 58);
  rect(0, floorY + 5, width, 4);

  pop();
}

// ══════════════════════════════════════════════════════════════════
//  THEMED PLATFORMS (Static & Moving)
// ══════════════════════════════════════════════════════════════════

function drawThemedPlatform(themeId, x, y, w, h, moving, seed) {
  if (typeof drawJunglePlatform === 'function' &&
      drawJunglePlatform(themeId, x, y, w, h, moving, seed)) return;
  if (typeof drawOutdoorPlatform === 'function' &&
      drawOutdoorPlatform(themeId, x, y, w, h, moving, seed)) return;
  push();
  noStroke();
  seed = seed || Math.floor(w * 7 + y);

  if (themeId === 'lab1') {
    if (moving) {
      // Motorized overhead lab tray / specimen shuttle
      fill(44, 78, 114);
      rect(x, y, w, h, 3);
      fill(88, 148, 200);
      rect(x + 3, y + 2, w - 6, 4, 2);
      let blink = (sin(frameCount * 0.14) + 1) * 0.5;
      fill(90, 235, 255, int(140 + blink * 115));
      ellipse(x + 10, y + h * 0.62, 5, 5);
      ellipse(x + w - 10, y + h * 0.62, 5, 5);
      fill(36, 56, 78);
      rect(x + w * 0.25, y + h, w * 0.5, 4, 0, 0, 2, 2);
    } else {
      // Upper lab reagent shelf with brackets & colorful glassware
      fill(134, 152, 148);
      rect(x, y, w, h, 3);
      fill(202, 218, 214);
      rect(x + 2, y + 1.5, w - 4, 4, 2);
      fill(88, 108, 104);
      rect(x + 2, y + h - 4, w - 4, 3, 1);
      fill(96, 114, 110);
      triangle(x + 8, y + h, x + 22, y + h, x + 8, y + h + 9);
      triangle(x + w - 8, y + h, x + w - 22, y + h, x + w - 8, y + h + 9);
      // Decorative glassware silhouettes along upper shelf
      if (w >= 95) {
        let fx = x + 16 + (seed % 22);
        fill(82, 215, 185, 175);
        rect(fx, y - 13, 9, 13, 1);
        fill(215, 248, 242, 190);
        rect(fx - 1, y - 15, 11, 2.5);
        if (w >= 125) {
          fill(245, 190, 65, 175);
          triangle(fx + 22, y, fx + 36, y, fx + 29, y - 14);
          fill(215, 248, 242, 180);
          rect(fx + 26.5, y - 18, 5, 5, 1);
        }
      }
    }

  } else if (themeId === 'lab2') {
    if (moving) {
      fill(56, 68, 92);
      rect(x, y, w, h, 3);
      fill(228, 158, 42);
      rect(x + 3, y + 2, w - 6, 3.5, 1);
      let p = (sin(frameCount * 0.16) + 1) * 0.5;
      fill(255, 165, 45, int(130 + p * 125));
      ellipse(x + 9, y + h * 0.65, 5, 5);
      ellipse(x + w - 9, y + h * 0.65, 5, 5);
    } else {
      fill(72, 82, 86);
      rect(x, y, w, h, 2);
      fill(118, 130, 134);
      rect(x + 12, y + 2, w - 24, 3.5, 1);
      fill(216, 170, 34);
      rect(x, y, 10, h, 2, 0, 0, 2);
      rect(x + w - 10, y, 10, h, 0, 2, 2, 0);
      fill(44, 52, 56);
      for (let gx = x + 18; gx < x + w - 22; gx += 16) {
        rect(gx, y + 7, 10, 4, 1);
      }
    }

  } else if (themeId === 'vent1') {
    if (moving) {
      fill(66, 92, 114);
      rect(x, y, w, h, 3);
      fill(124, 168, 198);
      rect(x + 3, y + 2, w - 6, 3.5, 1);
      stroke(44, 62, 78); strokeWeight(1.4);
      for (let lx = x + 12; lx < x + w - 10; lx += 12) {
        line(lx, y + 6, lx + 6, y + h - 2);
      }
      noStroke();
      fill(110, 235, 255);
      ellipse(x + 6, y + h / 2, 4.5, 4.5);
      ellipse(x + w - 6, y + h / 2, 4.5, 4.5);
    } else {
      fill(94, 108, 120);
      rect(x, y, w, h, 2);
      fill(164, 178, 190);
      rect(x + 2, y + 1, w - 4, 3.5, 1);
      fill(52, 62, 72);
      for (let gx = x + 12; gx < x + w - 14; gx += 12) {
        rect(gx, y + 6, 7, 5, 1);
      }
      fill(194, 206, 216);
      ellipse(x + 6, y + h / 2, 4, 4);
      ellipse(x + w - 6, y + h / 2, 4, 4);
    }

  } else if (themeId === 'vent2') {
    if (moving) {
      fill(86, 70, 68);
      rect(x, y, w, h, 3);
      fill(235, 145, 52);
      rect(x + 3, y + 2, w - 6, 3.5, 1);
      let p = (sin(frameCount * 0.16) + 1) * 0.5;
      fill(255, 170, 65, int(150 + p * 105));
      ellipse(x + 8, y + h * 0.65, 5, 5);
      ellipse(x + w - 8, y + h * 0.65, 5, 5);
    } else {
      fill(82, 74, 76);
      rect(x, y, w, h, 2);
      fill(158, 134, 118);
      rect(x + 2, y + 1, w - 4, 3.5, 1);
      fill(56, 50, 52);
      for (let rx = x + 10; rx < x + w - 12; rx += 14) {
        rect(rx, y + 6, 8, 6, 1);
      }
      fill(222, 138, 64);
      ellipse(x + 6, y + h / 2, 4.5, 4.5);
      ellipse(x + w - 6, y + h / 2, 4.5, 4.5);
    }
  }

  pop();
}

// ══════════════════════════════════════════════════════════════════
//  FLOOR ELEMENTS TO JUMP OVER (Substantial Solid Hurdles & Hazards)
//  Origin convention: (x, floorY) = bottom-centre of the obstacle
// ══════════════════════════════════════════════════════════════════

function drawFloorObstacle(type, x, floorY, w, h, phase, variant) {
  if (typeof drawJungleObstacle === 'function' &&
      drawJungleObstacle(type, x, floorY, w, h, phase, variant)) return;
  if (typeof drawOutdoorObstacle === 'function' &&
      drawOutdoorObstacle(type, x, floorY, w, h, phase, variant)) return;
  push();
  translate(x, floorY);
  noStroke();
  phase   = phase || 0;
  variant = variant || 0;

  // ── 1. SOLID HURDLES (larger jumpable blocks you can leap over OR stand on) ─
  if (type === 'lab_equipment') {
    let hw = w / 2;

    if (variant % 2 === 0) {
      // VARIANT A: Benchtop Test-Tube Rack & Bubbling Flask Station
      // Solid lab riser block base (gives crisp readable silhouette)
      fill(198, 210, 206);
      stroke(84, 102, 98);
      strokeWeight(2);
      rect(-hw, -h * 0.48, w, h * 0.48, 3);
      noStroke();
      fill(54, 152, 132);
      rect(-hw + 6, -h * 0.34, w - 12, 9, 2);
      fill(236, 250, 246);
      textSize(8); textAlign(CENTER, CENTER);
      text('SAMPLES', 0, -h * 0.34 + 4.5);

      let deckY = -h * 0.48;

      // Wooden/steel test-tube rack on left 60%
      let rx = -hw + 4, rw = w * 0.56;
      // 4 colorful glass test tubes protruding from rack
      const tubeCols = [
        [72, 218, 165],
        [95, 198, 245],
        [245, 185, 55],
        [225, 105, 195]
      ];
      for (let i = 0; i < 4; i++) {
        let tx = rx + 6 + i * ((rw - 12) / 3.4);
        let th = h * 0.50;
        // Glass cylinder
        fill(222, 244, 248, 215);
        stroke(95, 128, 134);
        strokeWeight(1.2);
        rect(tx, deckY - th, 8, th, 3, 3, 4, 4);
        noStroke();
        // Colored liquid inside tube
        let fillH = th * (0.48 + (i % 2) * 0.22);
        let c = tubeCols[i];
        fill(c[0], c[1], c[2], 225);
        rect(tx + 1.2, deckY - fillH, 5.6, fillH - 1.5, 1, 1, 3, 3);
        // Tiny rising bubble in alternating tubes
        let bt = (frameCount * 0.04 + i * 0.35 + phase) % 1;
        fill(255, 255, 255, int((1 - bt) * 200));
        ellipse(tx + 4, deckY - 4 - bt * (fillH - 6), 2.5, 2.5);
      }
      // Rack wooden frame & top crossbar (clear standable top surface)
      fill(158, 112, 68);
      rect(rx, deckY - h * 0.34, rw, 5, 1);
      rect(rx, deckY - 5, rw, 5, 1);
      rect(rx, deckY - h * 0.34, 4, h * 0.34);
      rect(rx + rw - 4, deckY - h * 0.34, 4, h * 0.34);

      // Tall conical Erlenmeyer flask on right 38%
      let fx = hw - w * 0.20;
      // Glass cone
      fill(220, 244, 248, 215);
      stroke(95, 128, 134);
      strokeWeight(1.4);
      beginShape();
      vertex(fx - 14, deckY);
      vertex(fx - 5,  deckY - h * 0.36);
      vertex(fx - 5,  deckY - h * 0.50);
      vertex(fx + 5,  deckY - h * 0.50);
      vertex(fx + 5,  deckY - h * 0.36);
      vertex(fx + 14, deckY);
      endShape(CLOSE);
      noStroke();
      // Glowing lime/teal liquid inside flask
      fill(76, 224, 118, 225);
      beginShape();
      vertex(fx - 12, deckY - 1.5);
      vertex(fx - 7.5, deckY - h * 0.20);
      vertex(fx + 7.5, deckY - h * 0.20);
      vertex(fx + 12, deckY - 1.5);
      endShape(CLOSE);
      // Flask rim & specular streak
      fill(240, 252, 255);
      rect(fx - 6.5, deckY - h * 0.52, 13, 3, 1);
      fill(255, 255, 255, 165);
      ellipse(fx - 5, deckY - h * 0.14, 3, 7);

      // Subtle glass-shelf bar across the very top (signals crisp landing plane)
      fill(140, 178, 172, 150);
      rect(-hw + 2, -h, w - 4, 3, 1);

    } else {
      // VARIANT B: Lab Microscope + Stacked Specimen Storage Box
      // Wide specimen equipment box base
      fill(198, 212, 208);
      stroke(84, 102, 98);
      strokeWeight(2);
      rect(-hw, -h * 0.54, w, h * 0.54, 4);
      noStroke();
      fill(120, 158, 148);
      rect(-hw - 2, -h * 0.54, w + 4, 7, 2);
      fill(232, 188, 52);
      rect(-hw + 8, -h * 0.34, 16, 12, 2);
      fill(60, 74, 72);
      rect(-hw + 30, -h * 0.34, w - 42, 4, 1);
      rect(-hw + 30, -h * 0.24, w - 52, 4, 1);

      let boxTop = -h * 0.54;

      // Compound microscope on left half of box
      let mx = -hw + w * 0.34;
      fill(62, 74, 78);
      rect(mx - 14, boxTop - 6, 28, 6, 2); // base foot
      // Curved C-arm
      stroke(236, 242, 240);
      strokeWeight(5);
      noFill();
      arc(mx - 2, boxTop - 18, 22, 26, -HALF_PI - 0.3, HALF_PI);
      noStroke();
      // Stage platform
      fill(52, 62, 66);
      rect(mx - 10, boxTop - 16, 18, 3.5, 1);
      // Angled eyepiece tube
      push();
      translate(mx + 2, boxTop - 28);
      rotate(0.42);
      fill(238, 244, 244);
      stroke(82, 96, 98);
      strokeWeight(1.2);
      rect(-4, -14, 8, 22, 2);
      fill(56, 68, 72);
      rect(-5, -17, 10, 4, 1);
      pop();
      noStroke();

      // Graduated glass beaker with blue liquid on right half of box
      let bx = hw - w * 0.24;
      fill(222, 244, 248, 215);
      stroke(95, 128, 134);
      strokeWeight(1.4);
      rect(bx - 12, boxTop - h * 0.44, 24, h * 0.44, 2);
      noStroke();
      fill(82, 188, 238, 220);
      rect(bx - 10.5, boxTop - h * 0.26, 21, h * 0.25, 1);
      // Measurement ticks
      stroke(80, 112, 120); strokeWeight(1);
      for (let t = 1; t <= 3; t++) {
        line(bx - 8, boxTop - t * 7, bx - 2, boxTop - t * 7);
      }
      noStroke();
      fill(240, 252, 255);
      rect(bx - 13.5, boxTop - h * 0.46, 27, 3, 1);
    }

  } else if (type === 'bio_drums') {
    // Pair of tall, heavy banded yellow/steel biohazard chemical drums
    let hw = w / 2;
    let dw = (w - 6) / 2;
    for (let i = 0; i < 2; i++) {
      let dx = -hw + i * (dw + 6);
      fill(212, 160, 28);
      stroke(74, 56, 16);
      strokeWeight(2);
      rect(dx, -h, dw, h, 4);
      noStroke();
      // Cylindrical vertical shine
      fill(246, 212, 88, 155);
      rect(dx + 4, -h + 5, 7, h - 10, 2);
      // Heavy ribbed steel hoops
      fill(62, 70, 74);
      rect(dx - 2, -h + 16, dw + 4, 6, 1);
      rect(dx - 2, -22,     dw + 4, 6, 1);
      // Reinforced steel lid + bung caps
      fill(96, 104, 108);
      rect(dx - 2, -h, dw + 4, 7, 2);
      fill(145, 154, 158);
      rect(dx + 5, -h - 3, 7, 3, 1);
      rect(dx + dw - 12, -h - 3, 6, 3, 1);
      // Crisp hazard diamond emblem
      let cx = dx + dw / 2, cy = -h * 0.50;
      fill(38, 36, 30);
      quad(cx, cy - 10, cx + 10, cy, cx, cy + 10, cx - 10, cy);
      fill(238, 188, 38);
      triangle(cx, cy - 5, cx - 5, cy + 4, cx + 5, cy + 4);
    }

  } else if (type === 'duct_filter') {
    // Substantial riveted HVAC air-filter cabinet with deep louvers
    let hw = w / 2;
    fill(92, 106, 118);
    stroke(50, 60, 70);
    strokeWeight(2.2);
    rect(-hw, -h, w, h, 4, 4, 0, 0);
    noStroke();
    // Thick brushed-steel top flange (clearly standable)
    fill(174, 190, 202);
    rect(-hw - 3, -h, w + 6, 9, 2);
    fill(124, 140, 152);
    rect(-hw - 3, -h + 7, w + 6, 3);
    // Recessed intake louver grille
    fill(44, 54, 64);
    rect(-hw + 8, -h + 15, w - 16, h - 24, 3);
    fill(130, 148, 162);
    for (let ly = -h + 20; ly < -11; ly += 9) {
      rect(-hw + 11, ly, w - 22, 4, 1);
    }
    // Corner mounting rivets & stencil band
    fill(204, 216, 226);
    ellipse(-hw + 5, -h + 14, 4.5, 4.5);
    ellipse( hw - 5, -h + 14, 4.5, 4.5);
    ellipse(-hw + 5, -8,      4.5, 4.5);
    ellipse( hw - 5, -8,      4.5, 4.5);

  } else if (type === 'pipe_manifold') {
    // Large heavy bolted exhaust junction manifold & pressure gauge
    let hw = w / 2;
    fill(90, 80, 82);
    stroke(46, 40, 42);
    strokeWeight(2.2);
    rect(-hw, -h, w, h, 5, 5, 0, 0);
    noStroke();
    // Copper-trimmed top plate (standable)
    fill(192, 130, 76);
    rect(-hw - 3, -h, w + 6, 9, 2);
    fill(228, 168, 104);
    rect(-hw, -h + 1.5, w, 2.5, 1);
    // Lower glowing vent slits
    fill(228, 118, 40, 160);
    rect(-hw + 12, -16, w - 24, 6, 2);
    // Heavy horizontal insulated steam pipe across middle
    fill(142, 122, 110);
    rect(-hw + 4, -h * 0.56, w - 8, 14, 3);
    fill(172, 150, 136);
    rect(-hw + 6, -h * 0.56 + 2, w - 12, 3.5, 1);
    // Large pressure gauge with twitching needle
    fill(238, 232, 214);
    stroke(54, 46, 48); strokeWeight(2);
    ellipse(0, -h * 0.48, 24, 24);
    let ang = -0.6 + sin(frameCount * 0.12 + phase) * 0.55;
    stroke(215, 48, 36); strokeWeight(2);
    line(0, -h * 0.48, cos(ang) * 9, -h * 0.48 + sin(ang) * 9);
    noStroke();
    fill(54, 46, 48);
    ellipse(0, -h * 0.48, 4.5, 4.5);
    // Side valve wheel
    stroke(188, 56, 42); strokeWeight(2.2); noFill();
    ellipse(hw - 12, -h * 0.72, 12, 12);
    line(hw - 18, -h * 0.72, hw - 6, -h * 0.72);
    noStroke();

  // ── 2. FLOOR HAZARDS (must jump over — damages on contact) ───────────────
  } else if (type === 'acid_spill') {
    // Tipped-over glass flask pouring a glowing green bubbling chemical spill on the workbench
    let hw = w / 2;
    // Outer green chemical glow
    fill(90, 245, 70, 62);
    ellipse(4, -3, w + 16, 17);
    // Main puddle
    fill(70, 218, 50);
    ellipse(4, -2, w - 4, 13);
    fill(170, 255, 115, 200);
    ellipse(4, -3, w * 0.68, 6.5);

    // Tipped-over glass Erlenmeyer flask on left edge of spill
    push();
    translate(-hw + 12, -8);
    rotate(0.22);
    fill(218, 244, 248, 205);
    stroke(92, 124, 128);
    strokeWeight(1.4);
    beginShape();
    vertex(-14, -9); vertex(2, -5); vertex(10, -5);
    vertex(10, 4); vertex(2, 4); vertex(-14, 9);
    endShape(CLOSE);
    noStroke();
    fill(84, 232, 70, 220);
    beginShape();
    vertex(-11, 2); vertex(9, 1); vertex(9, 3.5); vertex(-11, 7.5);
    endShape(CLOSE);
    pop();

    // Animated rising chemical bubbles
    for (let i = 0; i < 4; i++) {
      let t = ((frameCount * 0.04 + i * 0.27 + phase) % 1);
      let bx = -hw * 0.35 + i * (w * 0.33) + sin(frameCount * 0.1 + i) * 3;
      let by = -4 - t * 20;
      let bs = (1 - t) * 7.5 + 2;
      fill(155, 255, 112, int((1 - t) * 225));
      ellipse(bx, by, bs, bs);
    }

  } else if (type === 'spark_cable') {
    let hw = w / 2;
    fill(42, 46, 50);
    rect(-hw, -7, w, 7, 2);
    fill(218, 174, 34);
    rect(-hw - 2, -9, 14, 6, 2);
    rect( hw - 12, -9, 14, 6, 2);
    let active = (frameCount % 6) < 4;
    if (active) {
      fill(100, 225, 255, 65);
      ellipse(0, -14, w * 0.85, 22);
      stroke(145, 245, 255);
      strokeWeight(2.2);
      noFill();
      beginShape();
      vertex(-hw + 10, -7);
      for (let s = 1; s <= 4; s++) {
        let sx = lerp(-hw + 10, hw - 10, s / 5);
        let sy = -9 - abs(sin(frameCount * 0.9 + s * 2.1 + phase)) * 16;
        vertex(sx, sy);
      }
      vertex(hw - 10, -7);
      endShape();
      noStroke();
      fill(245, 255, 255);
      ellipse(sin(frameCount * 0.7 + phase) * (hw * 0.4), -16, 5, 5);
    }

  } else if (type === 'floor_fan') {
    let hw = w / 2;
    fill(46, 54, 62);
    rect(-hw, -10, w, 10, 2);
    let bladeShift = _tileMod(frameCount * 4.5 + phase * 20, 18);
    fill(158, 174, 186);
    for (let bx = -hw + 4 + bladeShift; bx < hw - 4; bx += 18) {
      rect(bx - 4, -8, 8, 6, 1);
    }
    fill(218, 84, 52);
    rect(-hw - 2, -11, 7, 11, 1);
    rect( hw - 5, -11, 7, 11, 1);
    stroke(200, 238, 255, 130);
    strokeWeight(1.5);
    for (let i = 0; i < 4; i++) {
      let t  = (frameCount * 0.055 + i * 0.25 + phase) % 1;
      let ax = -hw * 0.65 + i * (w * 0.44);
      let ay = -12 - t * 28;
      line(ax, ay, ax, ay - 9);
    }
    noStroke();

  } else if (type === 'steam_vent') {
    // Telegraphed periodic steam-jet nozzle (synced to simFrame in game)
    let hw   = w / 2;
    let tick = (typeof simFrame !== 'undefined') ? simFrame : frameCount;
    let cyc  = (tick + Math.floor(phase * 60)) % 180;
    let state = (cyc < 90) ? 'idle' : (cyc < 125) ? 'warn' : 'active';

    fill(74, 66, 68);
    rect(-hw, -12, w, 12, 3, 3, 0, 0);
    fill(145, 122, 108);
    rect(-hw + 4, -15, w - 8, 5, 2);
    if (state === 'idle') {
      fill(95, 155, 95);
    } else if (state === 'warn') {
      fill(255, 195, 40, (frameCount % 8 < 4) ? 255 : 100);
    } else {
      fill(255, 65, 45);
    }
    ellipse(0, -6, 6, 6);

    if (state === 'warn') {
      for (let i = 0; i < 3; i++) {
        let t = (frameCount * 0.09 + i * 0.33) % 1;
        fill(255, 220, 175, int((1 - t) * 165));
        ellipse(sin(frameCount * 0.4 + i) * 7, -18 - t * 22, 8 + t * 8, 8 + t * 6);
      }
    } else if (state === 'active') {
      let jetH = 88;
      fill(235, 242, 248, 125);
      rect(-hw * 0.55, -15 - jetH, w * 0.55 * 2, jetH, 8);
      for (let i = 0; i < 7; i++) {
        let t = (frameCount * 0.11 + i * 0.143) % 1;
        let py = -16 - t * jetH;
        let px = sin(frameCount * 0.35 + i * 1.9) * (5 + t * 8);
        let ps = 14 + t * 18;
        fill(245, 250, 255, int((1 - t * 0.65) * 205));
        ellipse(px, py, ps, ps * 0.85);
      }
    }
  }

  pop();
}

// Optional subtle bright rim behind dark enemies (Ants / Spiders) in darker ducts
function drawEnemyContrastHalo(w, h, darkBiome) {
  if (!darkBiome) return;
  noStroke();
  fill(215, 232, 245, 46);
  ellipse(0, 0, w + 12, h + 10);
}
