// Super Mole Rat – Lab Escape
// HUD & Overlay Screens

// ──────────────────────────────────
//  HUD
// ──────────────────────────────────
function drawUI() {
  push();
  noStroke();

  // Header bar (two-row layout)
  fill(0, 0, 0, 118);
  rect(0, 0, width, 66);

  // ── Row 1: lives | bees | level | countdown ──────────────────────────────
  // Hearts — spaced cleanly so up to 7 hearts never overlap Bees label
  for (let i = 0; i < lives; i++) {
    fill(218, 38, 58);
    heart(16 + i * 22, 18, 10.5);
  }

  // Bees / Pigeons / Snakes stomped (Act 1 & Act 4 horizontal platformer)
  if (gameMode === 'LAB') {
    let isCity   = !testMode && (level === 5 || level === 6);
    let isJungle = !testMode && (level >= 13);
    fill(255);
    textSize(16);
    textAlign(LEFT, TOP);
    let enemyLbl = isJungle ? 'Snakes: ' : (isCity ? 'Pigeons: ' : 'Bees: ');
    text(enemyLbl + beesEaten, 174, 10);
  }

  // Level indicator (or test mode badge)
  textAlign(CENTER, TOP);
  if (testMode) {
    fill(255, 215, 60);
    textSize(14);
    text('TEST  #' + (testLevelId + 1) + ' / 100', width / 2, 8);
    fill(210, 170, 50);
    textSize(11);
    text('[Q] Skip   [P] Pause', width / 2, 28);
  } else {
    let theme = (typeof getActiveTheme === 'function') ? getActiveTheme() : null;
    let dCfg  = getDifficultyCfg();
    fill(gameMode === 'LAB' ? color(200, 240, 200) : color(135, 245, 210));
    textSize(16);
    let titleTxt = theme ? ('Level ' + level + ' · ' + theme.name) : ('Level ' + level);
    if (difficulty !== 'normal') titleTxt += '  [' + dCfg.label.toUpperCase() + ']';
    text(titleTxt, width / 2, 10);
  }

  // Right slot: Countdown timer (Lv 1–6) OR Live Objective Tracker (Lv 7–12)
  textAlign(RIGHT, TOP);
  if (timerActive) {
    let tDisplay = ceil(timeLeft);
    if (tDisplay <= 10 && frameCount % 16 < 8) {
      fill(255, 60, 60);
    } else if (tDisplay <= 20) {
      fill(255, 160, 60);
    } else {
      fill(255);
    }
    textSize(16);
    text(tDisplay + 's', width - 14, 10);
  } else {
    let objTxt = '';
    if (gameMode === 'SEWER_SIDEVIEW' && sewerSide) objTxt = sewerSide.getObjectiveText();
    else if (gameMode === 'SEWER_TOPDOWN' && sewerTop) objTxt = sewerTop.getObjectiveText();
    fill(140, 245, 210);
    textSize(13.5);
    textStyle(BOLD);
    text(objTxt, width - 14, 11);
    textStyle(NORMAL);
  }

  // ── Row 2: score | key status | high score ───────────────────────────────
  textSize(16);

  // Score
  textAlign(LEFT, TOP);
  fill(255, 220, 70);
  text('Score: ' + score, 14, 38);

  // Coin counter (aligned cleanly with Bees/Pigeons column)
  push();
  translate(182, 46);
  scale(0.62);
  if (typeof drawCoinShape === 'function') drawCoinShape(frameCount * 0.06);
  pop();
  fill(255, 218, 62);
  textAlign(LEFT, TOP);
  text('Coins: ' + coins, 194, 38);

  // Key collected indicator (centre)
  if (hasKey) {
    textAlign(CENTER, TOP);
    fill(255, 210, 0);
    textSize(13);
    text('KEY', width / 2 - 14, 38);
    push();
    translate(width / 2 + 10, 51);
    scale(0.48);
    drawKeyShape();
    pop();
  }

  // High score
  textAlign(RIGHT, TOP);
  fill(170, 170, 255);
  text('Best: ' + highScore, width - 14, 38);

  // World progress bar (Act 1 horizontal platformer only)
  if (gameMode === 'LAB') {
    noStroke();
    fill(255, 255, 255, 30);
    rect(0, height - 6, width, 6, 0);
    fill(80, 200, 100, 180);
    let prog = constrain(worldOffset / max(1, currentExitDoorX - SCROLL_THRESHOLD), 0, 1);
    rect(0, height - 6, width * prog, 6, 0);
  }

  // ── Power-up countdown bars (cleanly below header bar, y = 74) ───────────
  const barW = 84;
  const barH = 8;
  const barY = 74;
  let   curX = 12;

  function drawTimerBar(frac, label, trackCol, fillCol, textCol) {
    // Subtle dark pill behind bar + label for crisp contrast
    fill(0, 0, 0, 115);
    rect(curX - 4, barY - 3, barW + 48, barH + 6, 4);
    fill(trackCol[0], trackCol[1], trackCol[2], 190);
    rect(curX, barY, barW, barH, 3);
    fill(fillCol[0], fillCol[1], fillCol[2], 230);
    rect(curX, barY, barW * constrain(frac, 0, 1), barH, 3);
    fill(textCol[0], textCol[1], textCol[2]);
    textSize(11);
    textAlign(LEFT, TOP);
    text(label, curX + barW + 5, barY - 1);
    curX += barW + 54;
  }

  if (player.torchTimer > 0) {
    let t = player.torchTimer / TORCH_DURATION;
    drawTimerBar(t, 'FIRE', [60, 20, 0], [255, int(80 + t * 80), 0], [255, 160, 40]);
  }
  if (player.flashTimer > 0) {
    let f = player.flashTimer / FLASH_DURATION;
    drawTimerBar(f, 'SPD', [20, 40, 60], [int(160 + f * 95), 240, 255], [200, 255, 100]);
  }
  if (darknessActive && darknessTimer > 0) {
    let dFrac = darknessTimer / 600;
    drawTimerBar(dFrac, 'DARK', [10, 10, 30], [80, 60, int(160 + dFrac * 60)], [180, 160, 255]);
  }
  if (beeSwarmWaveTimer > 0) {
    let sFrac = beeSwarmWaveTimer / 240;
    drawTimerBar(sFrac, 'SWARM', [40, 30, 0], [255, int(150 + sFrac * 50), 0], [255, 200, 40]);
  }

  // ── Active-effect & Gadget badges (top-right, cleanly below header bar) ─
  let badges = [];
  if (hasHedgehogSuit)     badges.push({ label: '\u25B2 HEDGEHOG', col: [235, 175, 95]  });
  if (hasJetpack)          badges.push({ label: '\u2191 JETPACK',  col: [95,  225, 255] });
  if (speedPillLevel > 0)  badges.push({ label: speedPillLevel >= 2 ? '\u26A1 SPEED++' : '\u26A1 SPEED+', col: [130, 255, 130] });
  if (mirrorControls)      badges.push({ label: '\u21D4 MIRROR',  col: [255, 80,  80]  });
  if (upsideDown)          badges.push({ label: '\u21D5 FLIPPED', col: [255, 140, 40]  });
  if (scoreMultiplier > 1) badges.push({ label: '\u00D72 SCORE',  col: [255, 230, 60]  });
  if (superJumpActive)     badges.push({ label: '\u2191\u2191 JUMP', col: [100, 220, 255] });
  if (bigPlayerActive)     badges.push({ label: '\u25A0 BIG',     col: [120, 255, 140] });
  if (babyMoleRat > 0)     badges.push({ label: babyMoleRat > 1 ? ('\u25BA BABY \u00D7' + babyMoleRat) : '\u25BA BABY', col: [255, 180, 210] });

  if (badges.length > 0) {
    let badgeX = width - 14;
    // Drop below Corner Minimap (140x105 at y=74) during Sewer Acts so they never overlap
    let badgeY = (gameMode === 'LAB') ? 74 : 186;
    textSize(11);
    textAlign(RIGHT, TOP);
    for (let b of badges) {
      let tw = textWidth(b.label) + 12;
      fill(0, 0, 0, 120);
      rect(badgeX - tw + 6, badgeY - 2, tw, 15, 4);
      fill(b.col[0], b.col[1], b.col[2]);
      text(b.label, badgeX, badgeY);
      badgeY += 18;
    }
  }

  pop();
}

// ──────────────────────────────────
//  Darkness overlay
// ──────────────────────────────────
function drawDarknessOverlay() {
  // Use native Canvas 2D radial gradient for a "spotlight" around the player
  let ctx  = drawingContext;
  let px   = player.x;
  let py   = upsideDown ? height - player.y : player.y;
  // Radius pulses slightly for a flickering-torch feel
  let rad  = 210 + sin(frameCount * 0.15) * 15;
  let grad = ctx.createRadialGradient(px, py, 0, px, py, rad);
  grad.addColorStop(0,    'rgba(0,0,0,0)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.7)');
  grad.addColorStop(1,    'rgba(0,0,0,0.97)');
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// ──────────────────────────────────
//  Effect announcement banner
// ──────────────────────────────────
function drawEffectAnnouncement() {
  const cfg = {
    mirror:      { title: 'CONTROLS REVERSED!', sub: 'Left \u21D4 Right for this level only',              col: [255, 80,  80]  },
    upsidedown:  { title: 'WORLD FLIPPED!',     sub: 'Everything is upside down this level',               col: [255, 140, 40]  },
    extraheart:  { title: '+1 HEART FOREVER!',  sub: 'Bonus heart added \u2014 and it carries on!',        col: [255, 80, 120]  },
    score2x:     { title: '2\u00D7 SCORE!',     sub: 'All points doubled for this level',                  col: [255, 230, 60]  },
    bigplayer:   { title: 'YOU GREW!',          sub: 'Double size for the rest of this level',             col: [120, 255, 140] },
    superjump:   { title: 'SUPER JUMP!',        sub: 'Huge jump height for the rest of this level',        col: [100, 220, 255] },
    darkness:    { title: 'LIGHTS OUT! (10s)',  sub: 'You can barely see \u2014 stay calm',                col: [160, 100, 255] },
    beeswarm:    { title: 'BEE SWARM!',         sub: '6 bees now, 6 more in 4 seconds \u2014 good luck',   col: [255, 200, 40]  },
    teleport:    { title: 'TELEPORTED!',        sub: 'Key collected \u2014 you jumped forward',            col: [60,  200, 255] },
    babymolerat: { title: 'BABY COMPANION!',    sub: 'Little buddy will absorb your next hit',             col: [255, 180, 210] },
  };
  let c = cfg[activeEffect] || { title: '?', sub: '', col: [200, 200, 200] };

  // Fade in first 20 frames, fade out last 60 frames
  let alpha = 255;
  if      (effectAnnounceTimer > 220) alpha = map(effectAnnounceTimer, 240, 220, 0, 255);
  else if (effectAnnounceTimer < 60)  alpha = map(effectAnnounceTimer, 60,  0,  255, 0);

  push();
  noStroke();
  fill(0, 0, 0, alpha * 0.65);
  rect(0, height / 2 - 52, width, 100, 8);

  fill(c.col[0], c.col[1], c.col[2], alpha * 0.9);
  rect(0, height / 2 - 52, width, 5, 8);
  rect(0, height / 2 + 45, width, 5, 8);

  textAlign(CENTER, CENTER);
  fill(c.col[0], c.col[1], c.col[2], alpha);
  textSize(32);
  text(c.title, width / 2, height / 2 - 18);

  fill(220, 220, 220, alpha * 0.85);
  textSize(15);
  text(c.sub, width / 2, height / 2 + 18);
  pop();
}

// ──────────────────────────────────
//  Game Over Screen
// ──────────────────────────────────
function drawGameOverScreen() {
  push();
  fill(0, 0, 0, 170);
  noStroke();
  rect(0, 0, width, height);

  let pw = 360, ph = 268;
  let px = width / 2 - pw / 2, py = height / 2 - ph / 2;
  fill(28, 42, 28, 238);
  rect(px, py, pw, ph, 12);
  stroke(75, 178, 75);
  strokeWeight(2);
  noFill();
  rect(px, py, pw, ph, 12);
  noStroke();

  fill(218, 50, 50);
  textSize(44);
  textAlign(CENTER, CENTER);
  text('GAME OVER', width / 2, py + 46);

  fill(222, 220, 198);
  textSize(17);
  text('Survived:      ' + finalTime + ' s', width / 2, py + 94);
  text('Bees eaten:  ' + beesEaten,          width / 2, py + 120);
  text('Level reached: ' + level,            width / 2, py + 146);

  fill(255, 220, 70);
  textSize(20);
  text('Score:  ' + score, width / 2, py + 180);

  if (newHighScoreSet) {
    fill(100, 220, 255);
    textSize(14);
    text('NEW BEST!  ' + highScore + ' pts', width / 2, py + 206);
  } else if (highScore > 0) {
    fill(170, 170, 255);
    textSize(14);
    text('Best:  ' + highScore + ' pts', width / 2, py + 206);
  }

  fill(118, 218, 118);
  textSize(14.5);
  text('Press  ENTER  or  R  to try again', width / 2, py + 238);
  pop();
}

// ──────────────────────────────────
//  Level Complete Screen
// ──────────────────────────────────
function drawLevelCompleteScreen() {
  push();
  fill(0, 0, 0, 160);
  noStroke();
  rect(0, 0, width, height);

  let pw = 400, ph = 278;
  let px = width / 2 - pw / 2, py = height / 2 - ph / 2;
  fill(20, 45, 25, 240);
  rect(px, py, pw, ph, 12);
  stroke(60, 210, 90);
  strokeWeight(2);
  noFill();
  rect(px, py, pw, ph, 12);
  noStroke();

  fill(60, 220, 90);
  textSize(36);
  textAlign(CENTER, CENTER);
  text('LEVEL ' + level + ' COMPLETE!', width / 2, py + 44);

  fill(222, 255, 222);
  textSize(17);
  text('Time:         ' + finalTime + ' s', width / 2, py + 92);
  if (gameMode === 'LAB') {
    text('Bees eaten: ' + beesEaten,          width / 2, py + 118);
  } else {
    text('Coins held:  ' + coins,             width / 2, py + 118);
  }

  fill(255, 215, 60);
  textSize(16);
  if (gameMode === 'LAB') {
    text('+ ' + timeBonus + ' time bonus', width / 2, py + 148);
  } else {
    text('+ ' + (gameMode === 'SEWER_SIDEVIEW' ? 500 : 750) + ' stage clear bonus', width / 2, py + 148);
  }

  fill(255, 230, 80);
  textSize(21);
  text('Score:  ' + score, width / 2, py + 180);

  let shopNext = (!testMode && (level === 99 || (level % 3 === 0 && level <= 12)));
  if (shopNext) {
    fill(255, 220, 65);
    textSize(14.5);
    textStyle(BOLD);
    text('\u2605  GADGET SHOP UNLOCKED!  (Coins: ' + coins + ')  \u2605', width / 2, py + 212);
    textStyle(NORMAL);
    fill(118, 240, 145);
    textSize(14.5);
    text('Press  ENTER  or  R  to enter the Shop', width / 2, py + 244);
  } else {
    let nextTheme = (typeof getThemeForLevel === 'function') ? getThemeForLevel(level + 1) : null;
    fill(255, 210, 100);
    textSize(13.5);
    let teaser;
    if (level + 1 >= 13) {
      teaser = 'Next: Psychedelic Jungle (Final Act!)';
    } else if (level + 1 >= 7) {
      let nextAct = (level + 1 >= 10) ? 'Top-Down Chase' : 'Sewer Labyrinth';
      teaser = nextTheme ? ('Next: ' + nextTheme.name + ' (' + nextAct + ')') : ('Next: Level ' + (level + 1));
    } else {
      let nextSpeedPct = int(getEnemySpeedMul(level + 1) * 100);
      teaser = nextTheme
        ? ('Next: ' + nextTheme.name + ' \u00B7 enemy speed ' + nextSpeedPct + '%')
        : ('Next level \u2013 enemy speed: ' + nextSpeedPct + '%');
    }
    text(teaser, width / 2, py + 212);

    fill(118, 218, 118);
    textSize(14.5);
    text('Press  ENTER  or  R  to continue', width / 2, py + 244);
  }
  pop();
}

// ──────────────────────────────────
//  Victory Screen (After Completing Level 12 — Surface Escape!)
// ──────────────────────────────────
function drawVictoryScreen() {
  push();
  fill(0, 0, 0, 175);
  noStroke();
  rect(0, 0, width, height);

  let pw = 460, ph = 310;
  let px = width / 2 - pw / 2, py = height / 2 - ph / 2;
  fill(16, 38, 28, 246);
  rect(px, py, pw, ph, 14);
  stroke(255, 215, 65);
  strokeWeight(2.5);
  noFill();
  rect(px, py, pw, ph, 14);
  noStroke();

  fill(255, 225, 70);
  textStyle(BOLD);
  textSize(32);
  textAlign(CENTER, CENTER);
  text('ESCAPED TO THE SURFACE!', width / 2, py + 44);
  textStyle(NORMAL);

  fill(150, 245, 195);
  textSize(14);
  text('All 13 Levels Conquered — Lab, City, Sewer & Psychedelic Jungle!', width / 2, py + 78);

  push();
  translate(width / 2, py + 130);
  scale(1.35);
  drawMoleRat(sin(frameCount * 0.14) * 0.8, equippedSkin, { jetpack: hasJetpack, hedgehog: hasHedgehogSuit });
  pop();

  fill(255, 230, 80);
  textStyle(BOLD);
  textSize(22);
  text('Final Score:  ' + score + '   |   Coins:  ' + coins, width / 2, py + 194);
  textStyle(NORMAL);

  if (newHighScoreSet) {
    fill(100, 235, 255);
    textSize(15);
    text('\u2605 NEW HIGH SCORE: ' + highScore + ' pts \u2605', width / 2, py + 226);
  } else {
    fill(170, 190, 255);
    textSize(14);
    text('All-Time Best: ' + highScore + ' pts', width / 2, py + 226);
  }

  fill(120, 240, 145);
  textSize(15);
  text('Press  ENTER  or  R  to start a new escape', width / 2, py + 268);
  pop();
}

// ──────────────────────────────────
//  Title Screen
// ──────────────────────────────────
function getTitleLayout() {
  const pw = 450, ph = 462;
  const px = width / 2 - pw / 2;
  const py = (height - ph) / 2;
  const diffGap = 10, diffW = 106, diffH = 28;
  const diffTotalW = diffW * 3 + diffGap * 2;
  const diffStartX = width / 2 - diffTotalW / 2;
  const diffY = py + ph - 140;
  const playY = py + ph - 78;
  const rowBtnGap = 12, rowBtnW = 188, rowBtnH = 30;
  const rowStartX = width / 2 - (rowBtnW * 2 + rowBtnGap) / 2;
  const rowBtnY   = py + ph - 46;
  const mbX = rowStartX, mbY = rowBtnY, mbW = rowBtnW, mbH = rowBtnH;
  const tbX = rowStartX + rowBtnW + rowBtnGap, tbY = rowBtnY, tbW = rowBtnW, tbH = rowBtnH;
  return { pw, ph, px, py, diffGap, diffW, diffH, diffStartX, diffY, playY, mbX, mbY, mbW, mbH, tbX, tbY, tbW, tbH };
}

function drawTitleScreen() {
  if (typeof drawThemedBackground === 'function') {
    drawThemedBackground('lab1', 0, FLOOR_Y); // showcase Containment Lab workbench on title
  } else {
    drawBackground();
  }

  noStroke();
  fill(0, 0, 0, 150);
  rect(0, 0, width, height);

  const L = getTitleLayout();
  let px = L.px, py = L.py, pw = L.pw, ph = L.ph;
  fill(14, 32, 18, 246);
  rect(px, py, pw, ph, 14);
  stroke(55, 195, 75);
  strokeWeight(2);
  noFill();
  rect(px, py, pw, ph, 14);
  noStroke();

  fill(70, 228, 95);
  textSize(36);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('SUPER MOLE RAT', width / 2, py + 16);
  textStyle(NORMAL);

  fill(185, 245, 195);
  textSize(15);
  text('Lab Escape', width / 2, py + 58);

  push();
  translate(width / 2, py + 128);
  scale(1.62);
  drawMoleRat(sin(frameCount * 0.06) * 0.8, equippedSkin, { jetpack: false, hedgehog: false });
  pop();

  if (typeof unlockedSkins !== 'undefined' && unlockedSkins.length > 1 && typeof getSkinLabel === 'function') {
    fill(0, 235, 210, 210);
    textSize(11);
    textAlign(CENTER, TOP);
    text('[ S ] Skin: ' + getSkinLabel(equippedSkin), width / 2, py + 168);
  }

  stroke(55, 195, 75, 100);
  strokeWeight(1);
  line(px + 34, py + 188, px + pw - 34, py + 188);
  noStroke();

  textSize(12.5);
  let col1 = px + 76, col2 = px + 210, rowY = py + 198, rowH = 19;
  fill(130, 195, 145);
  textAlign(LEFT, TOP);
  text('Arrow Keys / WASD', col1, rowY);
  text('Space / W / Up',    col1, rowY + rowH);
  text('P',                 col1, rowY + rowH * 2);
  text('F  /  C  /  M',    col1, rowY + rowH * 3);
  fill(220, 255, 222);
  text('Move left / right',           col2, rowY);
  text('Jump',                        col2, rowY + rowH);
  text('Pause',                       col2, rowY + rowH * 2);
  text('Fullscreen / Levels / Music', col2, rowY + rowH * 3);

  fill(185, 225, 190);
  textSize(11.5);
  textAlign(CENTER, TOP);
  text('Find the key \u2192 reach the EXIT door to escape!', width / 2, rowY + rowH * 4 + 6);

  // ── Difficulty Selector: [ Easy ] [ Normal ] [ Hard ] ───────────────────
  fill(150, 200, 165);
  textSize(11);
  textAlign(CENTER, TOP);
  text('DIFFICULTY  (1 / 2 / 3)', width / 2, L.diffY - 16);

  const modes = ['easy', 'normal', 'hard'];
  for (let i = 0; i < modes.length; i++) {
    let m   = modes[i];
    let cfg = DIFFICULTY_CONFIG[m];
    let bx  = L.diffStartX + i * (L.diffW + L.diffGap);
    let sel = (difficulty === m);

    fill(sel ? color(cfg.col[0], cfg.col[1], cfg.col[2], 55) : color(20, 44, 28, 190));
    rect(bx, L.diffY, L.diffW, L.diffH, 7);
    stroke(sel ? color(cfg.col[0], cfg.col[1], cfg.col[2], 235) : color(55, 125, 75, 130));
    strokeWeight(sel ? 2 : 1.2);
    noFill();
    rect(bx, L.diffY, L.diffW, L.diffH, 7);
    noStroke();

    fill(sel ? color(cfg.col[0], cfg.col[1], cfg.col[2]) : color(165, 205, 175));
    textSize(13);
    textStyle(sel ? BOLD : NORMAL);
    textAlign(CENTER, CENTER);
    text(cfg.label, bx + L.diffW / 2, L.diffY + L.diffH / 2);
    textStyle(NORMAL);
  }

  if (highScore > 0) {
    fill(170, 170, 255, 210);
    textSize(12.5);
    textAlign(CENTER, TOP);
    text('Best run: ' + highScore + ' pts', width / 2, py + ph - 102);
  }

  let pulse = (sin(frameCount * 0.07) + 1) * 0.5;
  fill(int(95 + pulse * 145), 225, int(85 + pulse * 80), int(195 + pulse * 60));
  textSize(15.5);
  textAlign(CENTER, TOP);
  text('Press  ENTER  or  SPACE  to start', width / 2, L.playY);

  // Music toggle button (left)
  if (musicEnabled) fill(26, 86, 44, 220);
  else              fill(24, 42, 34, 200);
  rect(L.mbX, L.mbY, L.mbW, L.mbH, 7);
  if (musicEnabled) stroke(85, 225, 115, 210);
  else              stroke(65, 130, 88, 150);
  strokeWeight(1.4);
  noFill();
  rect(L.mbX, L.mbY, L.mbW, L.mbH, 7);
  noStroke();
  if (musicEnabled) fill(145, 250, 165);
  else              fill(150, 195, 165);
  textSize(13);
  textAlign(CENTER, CENTER);
  text('[ M ]  Music: ' + (musicEnabled ? 'ON' : 'OFF'), L.mbX + L.mbW / 2, L.mbY + L.mbH / 2);

  // Test Mode button (right)
  fill(20, 55, 28, 200);
  rect(L.tbX, L.tbY, L.tbW, L.tbH, 7);
  stroke(55, 155, 75, 160);
  strokeWeight(1.4);
  noFill();
  rect(L.tbX, L.tbY, L.tbW, L.tbH, 7);
  noStroke();
  fill(100, 210, 120);
  textSize(13);
  textAlign(CENTER, CENTER);
  text('[ T ]  Test Mode', L.tbX + L.tbW / 2, L.tbY + L.tbH / 2);
}

// ──────────────────────────────────
//  Test Rating Screen
// ──────────────────────────────────
function drawTestRatingScreen() {
  push();
  fill(0, 0, 0, 175);
  noStroke();
  rect(0, 0, width, height);

  const pw = 500, ph = 380;
  const px = width / 2 - pw / 2;   // 150
  const py = height / 2 - ph / 2;  // 110
  fill(14, 32, 18, 252);
  rect(px, py, pw, ph, 14);
  stroke(55, 195, 75);
  strokeWeight(2.5);
  noFill();
  rect(px, py, pw, ph, 14);
  noStroke();

  fill(120, 190, 135);
  textSize(14);
  textAlign(CENTER, TOP);
  text('Test Level  #' + (testLevelId + 1) + '  of  100', width / 2, py + 16);

  let headCol, headTxt;
  if      (testOutcome === 'complete') { headCol = [60,  220, 90]; headTxt = 'Level Complete!'; }
  else if (testOutcome === 'gameover') { headCol = [218, 50,  50]; headTxt = 'Game Over';       }
  else                                 { headCol = [220, 175, 50]; headTxt = 'Level Skipped';   }
  fill(headCol[0], headCol[1], headCol[2]);
  textSize(44);
  textAlign(CENTER, CENTER);
  text(headTxt, width / 2, py + 74);

  fill(210, 245, 215);
  textSize(17);
  text('How was this level?', width / 2, py + 120);

  const btnW   = Math.floor((pw - 80 - 40) / 3);
  const btnGap = 20;
  const btn1X  = px + 40;
  const btn2X  = btn1X + btnW + btnGap;
  const btn3X  = btn2X + btnW + btnGap;
  const rBtnY  = py + 148;
  const rBtnH  = 52;

  // Good
  fill(25, 115, 45, 230);
  rect(btn1X, rBtnY, btnW, rBtnH, 10);
  stroke(60, 200, 90); strokeWeight(1.5); noFill();
  rect(btn1X, rBtnY, btnW, rBtnH, 10); noStroke();
  fill(110, 240, 135);
  textSize(17);
  textAlign(CENTER, CENTER);
  text('[1]  Good', btn1X + btnW / 2, rBtnY + rBtnH / 2);

  // Medium
  fill(105, 95, 15, 230);
  rect(btn2X, rBtnY, btnW, rBtnH, 10);
  stroke(210, 190, 60); strokeWeight(1.5); noFill();
  rect(btn2X, rBtnY, btnW, rBtnH, 10); noStroke();
  fill(245, 220, 80);
  text('[2]  Medium', btn2X + btnW / 2, rBtnY + rBtnH / 2);

  // Bad
  fill(115, 22, 22, 230);
  rect(btn3X, rBtnY, btnW, rBtnH, 10);
  stroke(210, 70, 70); strokeWeight(1.5); noFill();
  rect(btn3X, rBtnY, btnW, rBtnH, 10); noStroke();
  fill(245, 105, 105);
  text('[3]  Bad', btn3X + btnW / 2, rBtnY + rBtnH / 2);

  stroke(55, 195, 75, 55);
  strokeWeight(1);
  line(px + 30, py + 215, px + pw - 30, py + 215);
  noStroke();

  const abtnW  = Math.floor((pw - 80 - btnGap) / 2);
  const abtn1X = px + 40;
  const abtn2X = abtn1X + abtnW + btnGap;
  const aBtnY  = py + 220;
  const aBtnH  = 48;

  fill(22, 55, 32, 210);
  rect(abtn1X, aBtnY, abtnW, aBtnH, 10);
  stroke(60, 175, 80); strokeWeight(1.5); noFill();
  rect(abtn1X, aBtnY, abtnW, aBtnH, 10); noStroke();
  fill(140, 235, 160);
  textSize(15);
  text('[R]  Restart Level', abtn1X + abtnW / 2, aBtnY + aBtnH / 2);

  fill(55, 22, 22, 210);
  rect(abtn2X, aBtnY, abtnW, aBtnH, 10);
  stroke(185, 60, 60); strokeWeight(1.5); noFill();
  rect(abtn2X, aBtnY, abtnW, aBtnH, 10); noStroke();
  fill(235, 130, 130);
  text('[S]  Stop Testing', abtn2X + abtnW / 2, aBtnY + aBtnH / 2);

  const eBtnY = aBtnY + aBtnH + 14;
  const eBtnW = Math.floor((pw - 80) * 0.7);
  const eBtnX = px + (pw - eBtnW) / 2;
  fill(22, 45, 65, 210);
  rect(eBtnX, eBtnY, eBtnW, 36, 8);
  stroke(70, 140, 200); strokeWeight(1.2); noFill();
  rect(eBtnX, eBtnY, eBtnW, 36, 8); noStroke();
  fill(140, 200, 250);
  textSize(13);
  text('[E]  Export All Data  \u2193 smr_complete.json', eBtnX + eBtnW / 2, eBtnY + 18);

  const ratings = loadRatings();
  const r       = ratings[testLevelId];
  if (r) {
    const total = r.good + r.medium + r.bad;
    if (total > 0) {
      fill(130, 185, 145);
      textSize(13);
      text(r.good + ' good  /  ' + r.medium + ' medium  /  ' + r.bad + ' bad  (' + total + ' rated)',
           width / 2, py + ph - 18);
    }
  }

  pop();
}

// ──────────────────────────────────
//  Pause Screen
// ──────────────────────────────────
function drawPauseScreen() {
  fill(0, 0, 0, 130);
  noStroke();
  rect(0, 0, width, height);

  let pw = 290, ph = 156;
  let px = width / 2 - pw / 2, py = height / 2 - ph / 2;
  fill(14, 32, 18, 245);
  rect(px, py, pw, ph, 12);
  stroke(55, 195, 75);
  strokeWeight(2);
  noFill();
  rect(px, py, pw, ph, 12);
  noStroke();

  fill(90, 235, 110);
  textSize(42);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  text('PAUSED', width / 2, height / 2 - 20);
  textStyle(NORMAL);

  fill(185, 245, 195);
  textSize(15);
  text('Press  P  to resume', width / 2, height / 2 + 28);
}

// ──────────────────────────────────
//  Dev Cheat Mode: Level Selector Overlay (toggle with C)
// ──────────────────────────────────
function getCheatMenuLayout() {
  const pw = 680, ph = 390;
  const px = width / 2 - pw / 2;
  const py = height / 2 - ph / 2;
  const cols = 7, gap = 8, padX = 18;
  const btnW = Math.floor((pw - padX * 2 - gap * (cols - 1)) / cols);
  const btnH = 54;
  const gridY = py + 74;
  const thirdW = Math.floor((pw - padX * 2 - 20) / 3);
  const bossY = gridY + btnH * 2 + gap + 16;
  const bossBtn      = { x: px + padX,                      y: bossY, w: thirdW, h: 42 };
  const catBossBtn   = { x: px + padX + thirdW + 10,        y: bossY, w: thirdW, h: 42 };
  const snakeBossBtn = { x: px + padX + (thirdW + 10) * 2,  y: bossY, w: thirdW, h: 42 };
  const shopBtn      = { x: px + padX,                      y: bossY + 52, w: pw - padX * 2, h: 38 };
  return { pw, ph, px, py, cols, gap, padX, btnW, btnH, gridY, bossBtn, catBossBtn, snakeBossBtn, shopBtn };
}

function drawCheatMenu() {
  push();
  noStroke();
  fill(0, 0, 0, 175);
  rect(0, 0, width, height);

  const L = getCheatMenuLayout();
  fill(16, 26, 34, 248);
  rect(L.px, L.py, L.pw, L.ph, 14);
  stroke(85, 210, 140);
  strokeWeight(2);
  noFill();
  rect(L.px, L.py, L.pw, L.ph, 14);
  noStroke();

  fill(110, 240, 155);
  textSize(21);
  textAlign(CENTER, TOP);
  textStyle(BOLD);
  text('LEVEL JUMP & DEV CHEAT MODE (LEVELS 1–13)', width / 2, L.py + 15);
  textStyle(NORMAL);

  fill(165, 200, 185);
  textSize(10.5);
  text('Click any level or press 1–9, V (99), 0 (10), - (11), = (12), ] (13), B / K / J (Bosses), S (Shop), C / ESC', width / 2, L.py + 46);

  const cheatLevels = [1, 2, 3, 4, 5, 6, 7, 8, 9, 99, 10, 11, 12, 13];
  const shortNames = [
    'Lab Bench', 'Bio-Hazard', 'Air Ducts', 'Exhaust', 'City Dusk', 'City Night', 'Drains 2D',
    'Junction 2D', 'Deep Sump', 'Raft Shaft', 'Catacombs', 'Cistern', 'Gator Nest', 'Psy Jungle'
  ];

  for (let i = 0; i < cheatLevels.length; i++) {
    let r = Math.floor(i / L.cols);
    let c = i % L.cols;
    let bx = L.px + L.padX + c * (L.btnW + L.gap);
    let by = L.gridY + r * (L.btnH + L.gap);
    let lv = cheatLevels[i];
    let isCur = (level === lv && gameState !== 'title');
    let is99  = (lv === 99);
    let actCol = is99 ? [110, 225, 210] : ((lv <= 6) ? [72, 155, 110] : (lv <= 9 ? [70, 195, 145] : (lv <= 12 ? [80, 175, 235] : [225, 85, 255])));

    fill(isCur ? color(34, 92, 54) : color(26, 40, 54));
    rect(bx, by, L.btnW, L.btnH, 8);
    stroke(isCur ? color(95, 235, 130) : color(actCol[0], actCol[1], actCol[2]));
    strokeWeight(1.5);
    noFill();
    rect(bx, by, L.btnW, L.btnH, 8);
    noStroke();

    fill(235, 250, 242);
    textSize(13);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    text('Lv ' + lv, bx + L.btnW / 2, by + 18);
    textStyle(NORMAL);
    fill(lv === 13 ? color(255, 155, 255) : (is99 ? color(135, 248, 225) : (lv <= 6 ? color(170, 215, 190) : (lv <= 9 ? color(135, 240, 195) : color(140, 220, 255)))));
    textSize(9.5);
    text(shortNames[i], bx + L.btnW / 2, by + 37);
  }

  // Dedicated shortcut buttons straight to Level 4, Level 6 & Level 13 End Bosses!
  let bb = L.bossBtn;
  fill(92, 26, 30, 235);
  rect(bb.x, bb.y, bb.w, bb.h, 9);
  stroke(235, 88, 76); strokeWeight(1.6); noFill();
  rect(bb.x, bb.y, bb.w, bb.h, 9); noStroke();
  fill(255, 210, 198);
  textSize(12); textStyle(BOLD); textAlign(CENTER, CENTER);
  text('[ B ] Lv 4 Scientist', bb.x + bb.w / 2, bb.y + bb.h / 2);

  let cb = L.catBossBtn;
  fill(64, 30, 82, 235);
  rect(cb.x, cb.y, cb.w, cb.h, 9);
  stroke(195, 118, 240); strokeWeight(1.6); noFill();
  rect(cb.x, cb.y, cb.w, cb.h, 9); noStroke();
  fill(238, 215, 255);
  text('[ K ] Lv 6 Stray Cat', cb.x + cb.w / 2, cb.y + cb.h / 2);

  let jb = L.snakeBossBtn;
  fill(78, 20, 96, 235);
  rect(jb.x, jb.y, jb.w, jb.h, 9);
  stroke(245, 95, 255); strokeWeight(1.6); noFill();
  rect(jb.x, jb.y, jb.w, jb.h, 9); noStroke();
  fill(255, 215, 255);
  text('[ J ] Lv 13 Giant Snake', jb.x + jb.w / 2, jb.y + jb.h / 2);

  let sb = L.shopBtn;
  fill(68, 52, 16, 235);
  rect(sb.x, sb.y, sb.w, sb.h, 9);
  stroke(255, 210, 55);
  strokeWeight(1.6);
  noFill();
  rect(sb.x, sb.y, sb.w, sb.h, 9);
  noStroke();
  fill(255, 232, 120);
  text('[ S ]  Open Retro Gadget Shop  (+50 Coins)', sb.x + sb.w / 2, sb.y + sb.h / 2);
  textStyle(NORMAL);

  pop();
}
