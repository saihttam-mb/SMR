// Super Mole Rat – Lab Escape
// Retro Arcade Gadget & Skin Shop (opens every 3rd level: Lv 3, 6, 9...)

const SHOP_STORAGE_KEY = 'smr_shop_data';

const SHOP_GADGETS = [
  {
    id:    'extra_heart',
    key:   '1',
    name:  'EXTRA HEART',
    cost:  100,
    desc:  '+1 max heart for this run (up to 7 total)',
    col:   [255, 92, 118]
  },
  {
    id:    'speed_pill',
    key:   '2',
    name:  'SPEED PILL',
    cost:  20,
    desc:  '+15% run speed per level (stacks x2)',
    col:   [130, 255, 130]
  },
  {
    id:    'hedgehog_suit',
    key:   '3',
    name:  'HEDGEHOG SUIT',
    cost:  75,
    desc:  'Spiky quills: jump up into enemies to KO!',
    col:   [235, 175, 95]
  },
  {
    id:    'jetpack',
    key:   '4',
    name:  'LAB JETPACK',
    cost:  40,
    desc:  'Hold JUMP mid-air to fly! Breaks on heart loss',
    col:   [95, 225, 255]
  }
];

const SHOP_SKINS = [
  {
    id:    'default',
    key:   '5',
    name:  'CLASSIC MOLE',
    cost:  0,
    desc:  'Original lab-escapee naked mole rat',
    col:   [235, 185, 165]
  },
  {
    id:    'hazmat',
    key:   '6',
    name:  'HAZMAT MOLE',
    cost:  30,
    desc:  'Safety-yellow suit & cyan glass visor',
    col:   [255, 214, 0]
  },
  {
    id:    'cyber',
    key:   '7',
    name:  'CYBER NEON RAT',
    cost:  45,
    desc:  'Glows in Darkness + neon circuit trail',
    col:   [0, 245, 212]
  },
  {
    id:    'albino',
    key:   '8',
    name:  'ALBINO LAB RAT',
    cost:  40,
    desc:  'White coat, ruby eyes & star sparkles',
    col:   [255, 155, 180]
  }
];

let shopFeedbackMsg   = '';
let shopFeedbackCol   = [255, 230, 90];
let shopFeedbackTimer = 0;

// ──────────────────────────────────
//  Persistence (localStorage: smr_shop_data)
// ──────────────────────────────────
function loadShopData() {
  try {
    let raw = localStorage.getItem(SHOP_STORAGE_KEY);
    if (!raw) return;
    let data = JSON.parse(raw);
    if (Array.isArray(data.unlockedSkins)) {
      unlockedSkins = data.unlockedSkins.filter(s =>
        SHOP_SKINS.some(sk => sk.id === s)
      );
      if (unlockedSkins.indexOf('default') === -1) unlockedSkins.unshift('default');
    }
    if (typeof data.equippedSkin === 'string' && unlockedSkins.indexOf(data.equippedSkin) !== -1) {
      equippedSkin = data.equippedSkin;
    }
  } catch (e) { /* ignore storage errors */ }
}

function saveShopData() {
  try {
    localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify({
      unlockedSkins: unlockedSkins,
      equippedSkin:  equippedSkin
    }));
  } catch (e) { /* ignore storage errors */ }
}

function getSkinLabel(skinId) {
  for (let s of SHOP_SKINS) {
    if (s.id === skinId) return s.name;
  }
  return 'CLASSIC MOLE';
}

function cycleUnlockedSkin() {
  if (!unlockedSkins || unlockedSkins.length <= 1) return;
  let idx = unlockedSkins.indexOf(equippedSkin);
  equippedSkin = unlockedSkins[(idx + 1) % unlockedSkins.length];
  saveShopData();
}

function setShopFeedback(msg, col) {
  shopFeedbackMsg   = msg;
  shopFeedbackCol   = col || [255, 230, 90];
  shopFeedbackTimer = 150;
}

function openShopScreen() {
  gameState         = 'shop';
  shopFeedbackMsg   = 'WELCOME TO THE UNDERGROUND LAB SHOP! PICK YOUR GEAR.';
  shopFeedbackCol   = [130, 240, 170];
  shopFeedbackTimer = 240;
  if (typeof syncMusic === 'function') syncMusic();
}

function leaveShopToNextLevel() {
  if (level === 99) level = 10;
  else level++;
  resetGame(true);
}

// ──────────────────────────────────
//  Purchase / Equip Logic
// ──────────────────────────────────
function buyShopGadget(id) {
  let item = SHOP_GADGETS.find(g => g.id === id);
  if (!item) return;

  if (id === 'extra_heart') {
    if (bonusHeartsEarned >= 4) {
      setShopFeedback('MAX HEARTS REACHED (7/7)!', [255, 170, 90]);
      return;
    }
    if (coins < item.cost) {
      setShopFeedback('NEED ' + (item.cost - coins) + ' MORE COINS!', [255, 95, 95]);
      return;
    }
    coins -= item.cost;
    bonusHeartsEarned = min(bonusHeartsEarned + 1, 4);
    lives = min(lives + 1, 7);
    setShopFeedback('+1 PERMANENT HEART! (' + (3 + bonusHeartsEarned) + '/7)', [255, 120, 145]);
    return;
  }

  if (id === 'speed_pill') {
    if (speedPillLevel >= 2) {
      setShopFeedback('SPEED PILL ALREADY MAXED (LV 2)!', [255, 170, 90]);
      return;
    }
    if (coins < item.cost) {
      setShopFeedback('NEED ' + (item.cost - coins) + ' MORE COINS!', [255, 95, 95]);
      return;
    }
    coins -= item.cost;
    speedPillLevel++;
    setShopFeedback('SPEED PILL LV ' + speedPillLevel + ' ACTIVATED!', [130, 255, 130]);
    return;
  }

  if (id === 'hedgehog_suit') {
    if (hasHedgehogSuit) {
      setShopFeedback('HEDGEHOG SUIT ALREADY EQUIPPED!', [255, 170, 90]);
      return;
    }
    if (coins < item.cost) {
      setShopFeedback('NEED ' + (item.cost - coins) + ' MORE COINS!', [255, 95, 95]);
      return;
    }
    coins -= item.cost;
    hasHedgehogSuit = true;
    setShopFeedback('HEDGEHOG SUIT EQUIPPED! JUMP INTO ENEMIES!', [245, 195, 110]);
    return;
  }

  if (id === 'jetpack') {
    if (hasJetpack) {
      setShopFeedback('JETPACK ALREADY EQUIPPED!', [255, 170, 90]);
      return;
    }
    if (coins < item.cost) {
      setShopFeedback('NEED ' + (item.cost - coins) + ' MORE COINS!', [255, 95, 95]);
      return;
    }
    coins -= item.cost;
    hasJetpack = true;
    setShopFeedback('LAB JETPACK EQUIPPED! HOLD JUMP TO FLY!', [95, 225, 255]);
  }
}

function buyOrEquipShopSkin(id) {
  let sk = SHOP_SKINS.find(s => s.id === id);
  if (!sk) return;

  if (unlockedSkins.indexOf(id) !== -1) {
    equippedSkin = id;
    saveShopData();
    setShopFeedback('EQUIPPED: ' + sk.name + '!', sk.col);
    return;
  }

  if (coins < sk.cost) {
    setShopFeedback('NEED ' + (sk.cost - coins) + ' MORE COINS FOR ' + sk.name + '!', [255, 95, 95]);
    return;
  }

  coins -= sk.cost;
  unlockedSkins.push(id);
  equippedSkin = id;
  saveShopData();
  setShopFeedback('UNLOCKED & EQUIPPED ' + sk.name + ' (SAVED FOREVER)!', sk.col);
}

// ──────────────────────────────────
//  Layout Geometry (shared by draw & click)
// ──────────────────────────────────
function getShopLayout() {
  const padX    = 36;
  const topY    = 24;
  const frameW  = width - padX * 2;
  const frameH  = height - topY * 2;
  const colGap  = 24;
  const colW    = Math.floor((frameW - 48 - colGap) / 2);
  const leftX   = padX + 24;
  const rightX  = leftX + colW + colGap;
  const listY   = topY + 114;
  const cardH   = 78;
  const cardGap = 11;
  const nextW   = 350;
  const nextH   = 44;
  const nextX   = width / 2 - nextW / 2;
  const nextY   = topY + frameH - 60;
  return { padX, topY, frameW, frameH, colW, leftX, rightX, listY, cardH, cardGap, nextX, nextY, nextW, nextH };
}

// ──────────────────────────────────
//  Retro Arcade Shop Screen Renderer
// ──────────────────────────────────
function drawShopScreen() {
  push();
  noStroke();

  // Deep retro arcade cabinet background
  background(12, 14, 28);

  // Subtle CRT scanlines
  fill(255, 255, 255, 7);
  for (let y = 0; y < height; y += 4) {
    rect(0, y, width, 1);
  }

  // Pixelated starfield twinkle behind cabinet
  for (let i = 0; i < 28; i++) {
    let sx = ((i * 197 + 41) % width);
    let sy = ((i * 113 + 29) % height);
    let tw = 80 + sin(frameCount * 0.08 + i) * 70;
    fill(140, 220, 255, tw);
    rect(sx, sy, 3, 3);
  }

  const L = getShopLayout();

  // Outer retro pixel cabinet frame
  fill(18, 22, 42, 246);
  rect(L.padX, L.topY, L.frameW, L.frameH, 6);
  // Double neon arcade border (gold outer + cyan inner)
  noFill();
  stroke(255, 200, 45);
  strokeWeight(3);
  rect(L.padX, L.topY, L.frameW, L.frameH, 6);
  stroke(0, 225, 210, 165);
  strokeWeight(1.5);
  rect(L.padX + 6, L.topY + 6, L.frameW - 12, L.frameH - 12, 4);
  noStroke();

  // Blinking arcade marquee bulbs along top rim
  for (let bx = L.padX + 26; bx <= L.padX + L.frameW - 26; bx += 38) {
    let lit = ((Math.floor(bx / 38) + Math.floor(frameCount / 14)) % 2 === 0);
    fill(lit ? color(255, 225, 75) : color(95, 72, 24));
    ellipse(bx, L.topY + 14, 6, 6);
  }

  // Top Header Bar
  fill(255, 215, 55);
  textFont('monospace');
  textStyle(BOLD);
  textAlign(CENTER, TOP);
  textSize(28);
  text('\u2605  MOLE RAT GADGET SHOP  \u2605', width / 2, L.topY + 26);

  fill(135, 230, 210);
  textStyle(NORMAL);
  textSize(12.5);
  let nextLvLabel = (level === 99) ? 10 : (level + 1);
  text('LEVEL ' + level + ' CLEARED  \u2022  GEAR UP FOR LEVEL ' + nextLvLabel + '  \u2022  KEYS [1-8] OR CLICK', width / 2, L.topY + 60);

  // Coin Balance Pill (top-right inside header)
  let purseW = 166, purseH = 38;
  let purseX = L.padX + L.frameW - purseW - 24;
  let purseY = L.topY + 28;
  fill(36, 28, 12, 235);
  rect(purseX, purseY, purseW, purseH, 5);
  stroke(255, 205, 45);
  strokeWeight(2);
  noFill();
  rect(purseX, purseY, purseW, purseH, 5);
  noStroke();
  push();
  translate(purseX + 24, purseY + purseH / 2);
  scale(0.85);
  if (typeof drawCoinShape === 'function') drawCoinShape(frameCount * 0.08);
  pop();
  fill(255, 225, 70);
  textStyle(BOLD);
  textAlign(LEFT, CENTER);
  textSize(18);
  text('COINS: ' + coins, purseX + 44, purseY + purseH / 2 + 1);

  // Mini Shopkeeper / Equipped Preview Badge (top-left inside header)
  let prevX = L.padX + 24, prevY = L.topY + 24, prevW = 200, prevH = 44;
  fill(22, 36, 56, 225);
  rect(prevX, prevY, prevW, prevH, 5);
  stroke(80, 175, 210);
  strokeWeight(1.5);
  noFill();
  rect(prevX, prevY, prevW, prevH, 5);
  noStroke();
  push();
  translate(prevX + 34, prevY + 24);
  scale(0.65);
  drawMoleRat(sin(frameCount * 0.1) * 0.7, equippedSkin, {
    jetpack:  hasJetpack,
    hedgehog: hasHedgehogSuit
  });
  pop();
  fill(170, 235, 255);
  textSize(10.5);
  textStyle(BOLD);
  textAlign(LEFT, TOP);
  text('ACTIVE LOADOUT', prevX + 66, prevY + 8);
  fill(255, 230, 110);
  textSize(11);
  textStyle(NORMAL);
  text('HP: ' + lives + '/' + (3 + bonusHeartsEarned) + '  SPD: +' + (speedPillLevel * 15) + '%', prevX + 66, prevY + 24);

  // Column Headers
  textStyle(BOLD);
  textSize(14);
  textAlign(LEFT, TOP);
  fill(255, 195, 70);
  text('GADGETS & UPGRADES  (THIS RUN)', L.leftX, L.listY - 24);
  fill(0, 240, 215);
  text('COSMETIC SKINS  (SAVED FOREVER)', L.rightX, L.listY - 24);
  textStyle(NORMAL);

  // ── Left Column: 4 Gadgets ───────────────────────────────────────────────
  for (let i = 0; i < SHOP_GADGETS.length; i++) {
    let g  = SHOP_GADGETS[i];
    let cx = L.leftX;
    let cy = L.listY + i * (L.cardH + L.cardGap);

    let owned = false, statusTxt = g.cost + ' COINS', statusCol = [255, 215, 55];
    if (g.id === 'extra_heart') {
      if (bonusHeartsEarned >= 4) { owned = true; statusTxt = 'MAX (7/7)'; statusCol = [120, 235, 145]; }
      else statusTxt = g.cost + ' C  (' + (3 + bonusHeartsEarned) + '/7)';
    } else if (g.id === 'speed_pill') {
      if (speedPillLevel >= 2) { owned = true; statusTxt = 'MAX LV 2'; statusCol = [120, 235, 145]; }
      else statusTxt = g.cost + ' C  (LV ' + speedPillLevel + '/2)';
    } else if (g.id === 'hedgehog_suit' && hasHedgehogSuit) {
      owned = true; statusTxt = 'EQUIPPED'; statusCol = [120, 235, 145];
    } else if (g.id === 'jetpack' && hasJetpack) {
      owned = true; statusTxt = 'EQUIPPED'; statusCol = [120, 235, 145];
    }

    let canAfford = !owned && coins >= g.cost;
    let hover = (mouseX >= cx && mouseX <= cx + L.colW && mouseY >= cy && mouseY <= cy + L.cardH);

    fill(owned ? color(24, 52, 40, 235) : (hover ? color(36, 46, 78, 240) : color(24, 30, 56, 235)));
    rect(cx, cy, L.colW, L.cardH, 5);
    stroke(owned ? color(90, 220, 125) : (canAfford ? color(g.col[0], g.col[1], g.col[2], 210) : color(72, 82, 110)));
    strokeWeight(hover ? 2.2 : 1.5);
    noFill();
    rect(cx, cy, L.colW, L.cardH, 5);
    noStroke();

    // Key badge
    fill(14, 18, 34);
    rect(cx + 8, cy + 8, 24, 22, 3);
    fill(255, 220, 85);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(13);
    text(g.key, cx + 20, cy + 19);

    // Mini retro icon
    push();
    translate(cx + 56, cy + L.cardH / 2);
    _drawShopGadgetIcon(g.id);
    pop();

    // Name & description
    textAlign(LEFT, TOP);
    fill(g.col[0], g.col[1], g.col[2]);
    textSize(15);
    textStyle(BOLD);
    text(g.name, cx + 86, cy + 13);

    fill(195, 210, 230);
    textSize(11.5);
    textStyle(NORMAL);
    text(g.desc, cx + 86, cy + 38);

    // Price / Status pill (right)
    let pillW = 104, pillH = 26;
    let px = cx + L.colW - pillW - 10, py = cy + 10;
    fill(owned ? color(22, 74, 42) : (canAfford ? color(68, 52, 14) : color(48, 26, 32)));
    rect(px, py, pillW, pillH, 4);
    fill(owned ? color(135, 255, 165) : (canAfford ? color(statusCol[0], statusCol[1], statusCol[2]) : color(220, 105, 105)));
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(11.5);
    text(statusTxt, px + pillW / 2, py + pillH / 2);
    textStyle(NORMAL);
  }

  // ── Right Column: 4 Cosmetic Skins ───────────────────────────────────────
  for (let i = 0; i < SHOP_SKINS.length; i++) {
    let sk = SHOP_SKINS[i];
    let cx = L.rightX;
    let cy = L.listY + i * (L.cardH + L.cardGap);

    let isUnlocked = (unlockedSkins.indexOf(sk.id) !== -1);
    let isEquipped = (equippedSkin === sk.id);
    let canAfford  = !isUnlocked && coins >= sk.cost;
    let hover = (mouseX >= cx && mouseX <= cx + L.colW && mouseY >= cy && mouseY <= cy + L.cardH);

    fill(isEquipped ? color(22, 54, 62, 240) : (hover ? color(36, 46, 78, 240) : color(24, 30, 56, 235)));
    rect(cx, cy, L.colW, L.cardH, 5);
    stroke(isEquipped ? color(0, 245, 212) : (isUnlocked ? color(110, 200, 175) : (canAfford ? color(sk.col[0], sk.col[1], sk.col[2], 210) : color(72, 82, 110))));
    strokeWeight(isEquipped || hover ? 2.2 : 1.5);
    noFill();
    rect(cx, cy, L.colW, L.cardH, 5);
    noStroke();

    // Key badge
    fill(14, 18, 34);
    rect(cx + 8, cy + 8, 24, 22, 3);
    fill(0, 240, 215);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(13);
    text(sk.key, cx + 20, cy + 19);

    // Live animated Mole Rat Skin preview!
    push();
    translate(cx + 58, cy + L.cardH / 2 + 2);
    scale(0.68);
    drawMoleRat(sin(frameCount * 0.1 + i) * 0.7, sk.id, { jetpack: false, hedgehog: false });
    pop();

    // Name & description
    textAlign(LEFT, TOP);
    fill(sk.col[0], sk.col[1], sk.col[2]);
    textSize(15);
    textStyle(BOLD);
    text(sk.name, cx + 96, cy + 13);

    fill(195, 210, 230);
    textSize(11.5);
    textStyle(NORMAL);
    text(sk.desc, cx + 96, cy + 38);

    // Status pill
    let pillW = 98, pillH = 26;
    let px = cx + L.colW - pillW - 10, py = cy + 10;
    let pillTxt = isEquipped ? 'EQUIPPED' : (isUnlocked ? 'EQUIP' : (sk.cost + ' COINS'));
    fill(isEquipped ? color(14, 86, 82) : (isUnlocked ? color(30, 62, 54) : (canAfford ? color(68, 52, 14) : color(48, 26, 32))));
    rect(px, py, pillW, pillH, 4);
    fill(isEquipped ? color(0, 255, 225) : (isUnlocked ? color(155, 245, 195) : (canAfford ? color(255, 220, 65) : color(220, 105, 105))));
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(11.5);
    text(pillTxt, px + pillW / 2, py + pillH / 2);
    textStyle(NORMAL);
  }

  // Feedback Toast Line
  if (shopFeedbackTimer > 0) {
    shopFeedbackTimer--;
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(13.5);
    fill(shopFeedbackCol[0], shopFeedbackCol[1], shopFeedbackCol[2]);
    text(shopFeedbackMsg, width / 2, L.nextY - 20);
    textStyle(NORMAL);
  }

  // Retro Next Level Button
  let nextHover = (mouseX >= L.nextX && mouseX <= L.nextX + L.nextW &&
                   mouseY >= L.nextY && mouseY <= L.nextY + L.nextH);
  let pulse = (sin(frameCount * 0.1) + 1) * 0.5;
  fill(nextHover ? color(42, 145, 68) : color(26, 104, 48));
  rect(L.nextX, L.nextY, L.nextW, L.nextH, 6);
  stroke(110, 255, 140, int(175 + pulse * 80));
  strokeWeight(2.2);
  noFill();
  rect(L.nextX, L.nextY, L.nextW, L.nextH, 6);
  noStroke();

  fill(235, 255, 238);
  textStyle(BOLD);
  textAlign(CENTER, CENTER);
  textSize(16);
  text('[ ENTER / SPACE ]  NEXT LEVEL  \u25BA', L.nextX + L.nextW / 2, L.nextY + L.nextH / 2 + 1);
  textStyle(NORMAL);
  textFont('sans-serif');
  pop();
}

function _drawShopGadgetIcon(id) {
  noStroke();
  if (id === 'extra_heart') {
    fill(235, 45, 70);
    heart(0, -10, 16);
    fill(255, 210, 220);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(12);
    text('+1', 0, 1);
  } else if (id === 'speed_pill') {
    push();
    rotate(-0.45);
    fill(85, 235, 115);
    rect(-14, -7, 14, 14, 7, 0, 0, 7);
    fill(245, 250, 255);
    rect(0, -7, 14, 14, 0, 7, 7, 0);
    fill(255, 230, 50);
    triangle(-3, -4, 4, -4, -1, 4);
    pop();
  } else if (id === 'hedgehog_suit') {
    fill(120, 74, 36);
    triangle(-14, 10, -10, -12, -2, 10);
    triangle(-4, 10, 2, -16, 8, 10);
    triangle(4, 10, 13, -10, 15, 10);
    fill(220, 178, 120);
    triangle(-12, -2, -10, -12, -6, -2);
    triangle(-1, -4, 2, -16, 5, -4);
    triangle(8, -1, 13, -10, 14, 0);
  } else if (id === 'jetpack') {
    fill(150, 168, 188);
    rect(-11, -13, 10, 22, 3);
    rect(1, -13, 10, 22, 3);
    fill(245, 195, 35);
    rect(-11, -2, 22, 4);
    fill(255, 120, 25);
    triangle(-10, 9, -2, 9, -6, 18);
    triangle(2, 9, 10, 9, 6, 18);
  }
}

// ──────────────────────────────────
//  Shop Input Handlers
// ──────────────────────────────────
function handleShopKey(k, kCode) {
  if (k === '1') { buyShopGadget('extra_heart');   return true; }
  if (k === '2') { buyShopGadget('speed_pill');    return true; }
  if (k === '3') { buyShopGadget('hedgehog_suit'); return true; }
  if (k === '4') { buyShopGadget('jetpack');       return true; }
  if (k === '5') { buyOrEquipShopSkin('default');  return true; }
  if (k === '6') { buyOrEquipShopSkin('hazmat');   return true; }
  if (k === '7') { buyOrEquipShopSkin('cyber');    return true; }
  if (k === '8') { buyOrEquipShopSkin('albino');   return true; }
  if (kCode === ENTER || k === ' ') {
    leaveShopToNextLevel();
    return true;
  }
  return false;
}

function handleShopClick(mx, my) {
  const L = getShopLayout();
  // Gadgets
  for (let i = 0; i < SHOP_GADGETS.length; i++) {
    let cx = L.leftX;
    let cy = L.listY + i * (L.cardH + L.cardGap);
    if (mx >= cx && mx <= cx + L.colW && my >= cy && my <= cy + L.cardH) {
      buyShopGadget(SHOP_GADGETS[i].id);
      return true;
    }
  }
  // Skins
  for (let i = 0; i < SHOP_SKINS.length; i++) {
    let cx = L.rightX;
    let cy = L.listY + i * (L.cardH + L.cardGap);
    if (mx >= cx && mx <= cx + L.colW && my >= cy && my <= cy + L.cardH) {
      buyOrEquipShopSkin(SHOP_SKINS[i].id);
      return true;
    }
  }
  // Next Level button
  if (mx >= L.nextX && mx <= L.nextX + L.nextW && my >= L.nextY && my <= L.nextY + L.nextH) {
    leaveShopToNextLevel();
    return true;
  }
  return false;
}
