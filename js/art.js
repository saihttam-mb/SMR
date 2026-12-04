// Super Mole Rat – Lab Escape
// Procedural Sprite & Background Draw Helpers

// ──────────────────────────────────
//  Mole Rat sprite (supports skins + Jetpack & Hedgehog Suit overlays)
// ──────────────────────────────────
function drawMoleRat(anim, skinOverride, opts) {
  anim = anim || 0;
  let skin = skinOverride || (typeof equippedSkin !== 'undefined' ? equippedSkin : 'default');
  let showJetpack  = (opts && opts.jetpack  !== undefined) ? opts.jetpack  : (typeof hasJetpack !== 'undefined' && hasJetpack);
  let showHedgehog = (opts && opts.hedgehog !== undefined) ? opts.hedgehog : (typeof hasHedgehogSuit !== 'undefined' && hasHedgehogSuit);
  let jetFiring    = !!(opts && opts.jetFiring);
  let la = anim * 5; // leg alternation offset (px)
  noStroke();

  // ── Jetpack (drawn strapped visibly on back) ───────────────────────────
  if (showJetpack) {
    push();
    // Straps
    stroke(55, 65, 78);
    strokeWeight(2.5);
    line(-16, -2, 2, 10);
    noStroke();
    // Metallic lab fuel tank
    fill(145, 162, 180);
    rect(-31, -13, 14, 24, 4);
    fill(198, 214, 232);
    rect(-29, -11, 5, 20, 2);
    // Hazard stripe on tank
    fill(245, 195, 35);
    rect(-31, -1, 14, 4);
    // Nozzle
    fill(74, 84, 96);
    triangle(-29, 11, -19, 11, -24, 18);
    if (jetFiring) {
      let fl = 14 + sin(frameCount * 0.9) * 5;
      fill(255, 115, 20, 225);
      triangle(-28, 16, -20, 16, -24, 16 + fl);
      fill(255, 245, 140, 240);
      triangle(-26.5, 16, -21.5, 16, -24, 16 + fl * 0.55);
    }
    pop();
  }

  // ── Skin Palettes ──────────────────────────────────────────────────────
  if (skin === 'hazmat') {
    // Tail (yellow suit tail sleeve)
    stroke(220, 178, 0);
    strokeWeight(3);
    noFill();
    beginShape();
    vertex(-22, 8);
    quadraticVertex(-40, 24, -26, 32);
    endShape();
    noStroke();

    // Safety-yellow Hazmat suit body
    fill(255, 214, 0);
    ellipse(0, 6, 48, 32);
    // Dark charcoal suit seam & biohazard stripe
    fill(42, 46, 52);
    rect(-12, 2, 22, 5, 2);
    fill(230, 186, 0);
    ellipse(-2, 13, 36, 10);

    // Yellow hazmat hood/helmet
    fill(255, 214, 0);
    ellipse(20, -4, 33, 29);
    // Ear bump inside hood
    fill(238, 192, 0);
    ellipse(15, -17, 10, 10);

    // Face visible behind transparent cyan glass visor
    fill(225, 178, 158);
    ellipse(24, -4, 18, 17);
    // Eye
    fill(10, 6, 4);
    ellipse(26, -8, 6.5, 5.5);
    fill(255, 255, 255, 220);
    ellipse(27.5, -9.5, 2.2, 2.2);
    // Nose + little teeth
    fill(182, 115, 105);
    ellipse(33, -2, 7, 5.5);
    fill(255, 250, 210);
    rect(27, 2.5, 4, 6, 1);
    rect(32, 2.5, 4, 6, 1);

    // Cyan-tinted transparent glass visor
    fill(100, 240, 255, 140);
    stroke(62, 74, 86);
    strokeWeight(1.8);
    ellipse(25, -4, 22, 20);
    noStroke();
    // Glass specular highlight
    fill(230, 255, 255, 170);
    ellipse(21, -10, 7, 3.5);

    // Dark rubber boots/gloves
    fill(38, 42, 48);
    ellipse( 8, 20 + la, 15, 10);
    ellipse(-10, 20 - la, 15, 10);
    fill(72, 80, 90);
    ellipse( 9, 18 + la, 8, 4);
    ellipse(-9, 18 - la, 8, 4);

  } else if (skin === 'cyber') {
    // Neon tail with glowing cyan tip
    stroke(40, 44, 66);
    strokeWeight(2.6);
    noFill();
    beginShape();
    vertex(-22, 8);
    quadraticVertex(-40, 24, -26, 32);
    endShape();
    noStroke();
    fill(0, 245, 212);
    ellipse(-26, 32, 6, 6);

    // Dark charcoal cyber body (#1E1E2E)
    fill(30, 30, 46);
    ellipse(0, 6, 46, 30);

    // Electric cyan & magenta circuit stripes
    stroke(0, 245, 212);
    strokeWeight(1.8);
    noFill();
    line(-16, 4, -4, 4);
    line(-4, 4, 2, 10);
    line(2, 10, 13, 10);
    stroke(255, 42, 133);
    strokeWeight(1.6);
    line(-14, 12, -2, 12);
    line(-2, 12, 4, 3);
    noStroke();
    fill(0, 245, 212);
    ellipse(-16, 4, 4, 4);
    fill(255, 42, 133);
    ellipse(4, 3, 4, 4);

    // Head
    fill(34, 34, 54);
    ellipse(20, -4, 30, 26);

    // Ear with magenta rim
    fill(42, 42, 68);
    ellipse(16, -16, 9, 11);
    fill(255, 42, 133);
    ellipse(16, -16, 4.5, 5.5);

    // Glowing electric cyan visor eye
    fill(0, 245, 212, 95);
    rect(18, -12, 16, 8, 3);
    fill(0, 245, 212);
    rect(20, -10.5, 13, 5, 2);
    fill(220, 255, 250);
    rect(23, -9.5, 6, 2, 1);

    // Metallic nose & cyber teeth
    fill(255, 42, 133);
    ellipse(34, -2, 8.5, 6.5);
    fill(200, 255, 248);
    rect(27, 3, 5, 8.5, 1);
    rect(33, 3, 5, 8.5, 1);

    // Legs with cyan/magenta accents
    fill(38, 38, 58);
    ellipse( 8, 20 + la, 14, 9);
    ellipse(-10, 20 - la, 14, 9);
    stroke(0, 245, 212);
    strokeWeight(1.3);
    line(  4, 24 + la,   2, 29 + la); line(  8, 25 + la,   7, 30 + la); line( 12, 24 + la,  13, 29 + la);
    line(-14, 24 - la, -16, 29 - la); line(-10, 25 - la, -10, 30 - la); line( -6, 24 - la,  -4, 29 - la);
    noStroke();

  } else if (skin === 'albino') {
    // Soft pink tail (#FF8FA3)
    stroke(255, 143, 163);
    strokeWeight(2.2);
    noFill();
    beginShape();
    vertex(-22, 8);
    quadraticVertex(-40, 24, -26, 32);
    endShape();
    noStroke();

    // Crisp white lab rat body (#F8F9FA)
    fill(248, 249, 250);
    ellipse(0, 6, 46, 30);

    // Subtle pearl shading
    stroke(222, 226, 232);
    strokeWeight(1);
    noFill();
    arc(-2,  6, 26, 16, -0.85, 0.85);
    arc(-13, 7, 17, 12, -0.80, 0.80);
    noStroke();

    // Head
    fill(248, 249, 250);
    ellipse(20, -4, 30, 26);

    // Soft pink ear
    fill(255, 143, 163);
    ellipse(16, -16, 10, 12);
    fill(255, 190, 204);
    ellipse(16, -16, 5.5, 7);

    // Ruby-red eye
    fill(225, 22, 68);
    ellipse(25, -8, 7.2, 6.4);
    fill(255, 225, 235);
    ellipse(27, -10, 2.6, 2.6);

    // Soft pink nose
    fill(255, 143, 163);
    ellipse(34, -2, 9, 7);
    fill(225, 92, 120);
    ellipse(32, -1.5, 2.8, 2.2);
    ellipse(36, -1.5, 2.8, 2.2);

    // Crisp white buck teeth
    fill(255, 255, 255);
    stroke(215, 215, 225);
    strokeWeight(0.6);
    rect(27, 3, 5, 9, 1);
    rect(33, 3, 5, 9, 1);
    noStroke();

    // White paws with pink claws
    fill(240, 242, 246);
    ellipse( 8, 20 + la, 14, 9);
    ellipse(-10, 20 - la, 14, 9);
    stroke(245, 140, 160);
    strokeWeight(1.1);
    line(  4, 24 + la,   2, 29 + la); line(  8, 25 + la,   7, 30 + la); line( 12, 24 + la,  13, 29 + la);
    line(-14, 24 - la, -16, 29 - la); line(-10, 25 - la, -10, 30 - la); line( -6, 24 - la,  -4, 29 - la);
    noStroke();

  } else {
    // ── Default Mole Rat ───────────────────────────────────────────────────
    // Tail
    stroke(190, 148, 132);
    strokeWeight(2);
    noFill();
    beginShape();
    vertex(-22, 8);
    quadraticVertex(-40, 24, -26, 32);
    endShape();
    noStroke();

    // Body
    fill(225, 178, 158);
    ellipse(0, 6, 46, 30);

    // Wrinkles
    stroke(198, 152, 134);
    strokeWeight(0.9);
    noFill();
    arc(-2,  6, 26, 16, -0.85, 0.85);
    arc(-13, 7, 17, 12, -0.80, 0.80);
    noStroke();

    // Head
    fill(225, 178, 158);
    ellipse(20, -4, 30, 26);

    // Ear
    fill(208, 148, 140);
    ellipse(16, -16, 9, 11);

    // Eye
    fill(10, 6, 4);
    ellipse(25, -8, 7, 6);
    fill(255, 255, 255, 210);
    ellipse(27, -10, 2.5, 2.5);

    // Nose
    fill(182, 115, 105);
    ellipse(34, -2, 9, 7);
    fill(138, 72, 72);
    ellipse(32, -1.5, 3, 2.5);
    ellipse(36, -1.5, 3, 2.5);

    // Buck teeth
    noStroke();
    fill(255, 250, 210);
    rect(27, 3, 5, 9, 1);
    rect(33, 3, 5, 9, 1);

    // Legs (animated: front/rear alternate)
    fill(215, 168, 148);
    ellipse( 8, 20 + la, 14, 9);  // front leg
    ellipse(-10, 20 - la, 14, 9); // rear leg

    // Claws (follow their respective legs)
    stroke(152, 115, 105);
    strokeWeight(1.1);
    line(  4, 24 + la,   2, 29 + la); line(  8, 25 + la,   7, 30 + la); line( 12, 24 + la,  13, 29 + la);
    line(-14, 24 - la, -16, 29 - la); line(-10, 25 - la, -10, 30 - la); line( -6, 24 - la,  -4, 29 - la);
    noStroke();
  }

  // ── Hedgehog Suit spiky quills (layered cleanly on top of any skin) ────
  if (showHedgehog) {
    noStroke();
    const quills = [
      [-20, -2, -28, -14, -12, -9],
      [-13, -7, -19, -22,  -4, -11],
      [ -4, -9,  -7, -25,   6, -12],
      [  5,-11,   5, -27,  14, -14],
      [ 13,-14,  17, -28,  22, -15],
      [ 20,-15,  27, -25,  28, -13]
    ];
    for (let i = 0; i < quills.length; i++) {
      let q = quills[i];
      // Dark brown quill base
      fill(112, 68, 34);
      triangle(q[0], q[1], q[2], q[3], q[4], q[5]);
      // Tan spiky tip highlight
      fill(218, 178, 122);
      let mx1 = (q[0] + q[2]) * 0.5;
      let my1 = (q[1] + q[3]) * 0.5;
      let mx2 = (q[4] + q[2]) * 0.5;
      let my2 = (q[5] + q[3]) * 0.5;
      triangle(mx1, my1, q[2], q[3], mx2, my2);
    }
  }
}

// ──────────────────────────────────
//  Cyber Skin Darkness Glow Overlay (drawn ABOVE Darkness mask)
// ──────────────────────────────────
function drawCyberDarknessGlow() {
  if (!player || equippedSkin !== 'cyber') return;
  if (player.invincibleTimer > 0 && player.torchTimer === 0 && frameCount % 8 < 4) return;
  push();
  let anim    = (player.velX !== 0) ? sin(frameCount * 0.32) : 0;
  let bodyBob = (player.onGround && player.velX !== 0) ? -abs(anim) * 2 : 0;
  let py      = upsideDown ? height - (player.y + bodyBob) : (player.y + bodyBob);
  translate(player.x, py);
  if (upsideDown) scale(1, -1);
  if (!player.facingRight) scale(-1, 1);
  if (bigPlayerActive) scale(2, 2);

  noStroke();
  // Cyan visor glow
  fill(0, 245, 212, 110);
  rect(17, -13, 18, 10, 4);
  fill(0, 245, 212, 255);
  rect(20, -10.5, 13, 5, 2);

  // Glowing tail tip & nose
  fill(0, 245, 212, 240);
  ellipse(-26, 32, 7, 7);
  fill(255, 42, 133, 245);
  ellipse(34, -2, 8, 6);
  ellipse(16, -16, 4.5, 5.5);

  // Circuit stripes at full brightness
  stroke(0, 245, 212, 255);
  strokeWeight(2);
  line(-16, 4, -4, 4);
  line(-4, 4, 2, 10);
  line(2, 10, 13, 10);
  stroke(255, 42, 133, 255);
  strokeWeight(1.8);
  line(-14, 12, -2, 12);
  line(-2, 12, 4, 3);
  pop();
}

// ──────────────────────────────────
//  Collectible Coin shape (origin = centre)
// ──────────────────────────────────
function drawCoinShape(spinPhase) {
  let sx = (spinPhase !== undefined) ? max(0.28, abs(cos(spinPhase))) : 1;
  push();
  scale(sx, 1);
  noStroke();
  // Outer rim
  fill(218, 152, 10);
  ellipse(0, 0, 22, 22);
  // Bright gold face
  fill(255, 214, 42);
  ellipse(0, 0, 17, 17);
  // Embossed inner shine
  fill(255, 244, 150);
  rect(-2.2, -5.5, 4.4, 11, 2);
  fill(220, 156, 12);
  rect(-1, -4.5, 2, 9, 1);
  pop();
}

// ──────────────────────────────────
//  Bee sprite
// ──────────────────────────────────
function drawBee(w, h, wingFlutter) {
  noStroke();

  // Wings (behind body)
  fill(200, 222, 255, 160);
  ellipse(-8, -14 + wingFlutter, 20, 11);
  ellipse( 8, -14 + wingFlutter, 20, 11);

  // Clipped striped body
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.ellipse(0, 0, w / 2, h / 2, 0, 0, TWO_PI);
  drawingContext.clip();

  fill(255, 196, 0);
  noStroke();
  rect(-w / 2, -h / 2, w, h);

  fill(22, 22, 22);
  rect(-8, -h / 2, 5, h);
  rect( 2, -h / 2, 5, h);
  rect( 9, -h / 2, 4, h);

  drawingContext.restore();

  // Eye
  fill(20);
  noStroke();
  ellipse(-10, -4, 5, 5);

  // Stinger
  fill(138, 88, 0);
  triangle(w / 2 - 1, -3, w / 2 - 1, 3, w / 2 + 9, 0);

  // Antennae
  stroke(20);
  strokeWeight(1);
  noFill();
  line(-4, -h / 2 + 1, -8, -h / 2 - 9);
  line( 4, -h / 2 + 1,  8, -h / 2 - 9);
  noStroke();
  fill(20);
  ellipse(-8, -h / 2 - 10, 4, 4);
  ellipse( 8, -h / 2 - 10, 4, 4);
}

// ──────────────────────────────────
//  Pigeon sprite (City levels 5–6, flying left)
// ──────────────────────────────────
function drawPigeon(w, h, wingFlutter) {
  noStroke();

  // Back wing (behind body)
  fill(96, 106, 118);
  beginShape();
  vertex(-2, -3);
  vertex(10, -18 + wingFlutter * 1.4);
  vertex(18, -4 + wingFlutter * 0.6);
  endShape(CLOSE);

  // Tail feathers (right)
  fill(78, 86, 98);
  triangle(w * 0.30, 0, w * 0.64, -5, w * 0.60, 7);

  // Plump grey body
  fill(138, 148, 160);
  ellipse(2, 2, w * 0.78, h * 0.78);
  // Lighter belly highlight
  fill(168, 178, 190);
  ellipse(0, 6, w * 0.56, h * 0.36);

  // Iridescent green/violet neck sheen
  fill(74, 154, 128);
  ellipse(-w * 0.20, -2, 12, 13);
  fill(134, 92, 154, 175);
  ellipse(-w * 0.16, 2, 10, 8);

  // Head
  fill(124, 134, 146);
  ellipse(-w * 0.30, -7, 15, 14);

  // Orange beak (pointing left)
  fill(238, 168, 52);
  triangle(-w * 0.44, -9, -w * 0.44, -4, -w * 0.62, -6);

  // Bright orange city-pigeon eye
  fill(245, 142, 32);
  ellipse(-w * 0.34, -9, 5, 5);
  fill(18);
  ellipse(-w * 0.35, -9, 2.4, 2.4);

  // Front flapping wing with classic dark wingbars
  fill(118, 128, 140);
  beginShape();
  vertex(-5, 0);
  vertex(6, -16 - wingFlutter * 1.6);
  vertex(16, 2 - wingFlutter * 0.5);
  endShape(CLOSE);
  stroke(58, 66, 76);
  strokeWeight(1.8);
  line(-1, -4 - wingFlutter * 0.5, 11, -3 - wingFlutter * 0.7);
  noStroke();

  // Tucked little orange feet
  stroke(224, 124, 58);
  strokeWeight(1.5);
  line(2, h * 0.34, 7, h * 0.48);
  line(7, h * 0.34, 12, h * 0.48);
  noStroke();
}

// ──────────────────────────────────
//  City Rat sprite (City levels 5–6, running left)
// ──────────────────────────────────
function drawCityRat(w, h, phaseOffset, airborne) {
  let legAnim = airborne ? 0.8 : sin(frameCount * 0.34 + phaseOffset);
  let la = legAnim * 5;
  noStroke();

  // Long curved scaly tail trailing right
  stroke(184, 138, 142);
  strokeWeight(2.2);
  noFill();
  beginShape();
  vertex(w * 0.34, 2);
  quadraticVertex(w * 0.62, -6 + la * 0.4, w * 0.78, 5);
  endShape();
  noStroke();

  // Furry dark charcoal-brown body (visually distinct from the pink naked mole rat!)
  fill(78, 70, 68);
  ellipse(4, 2, w * 0.74, h * 0.82);
  // Subtle fur highlight along back
  fill(104, 94, 90);
  ellipse(4, -3, w * 0.52, h * 0.34);

  // Pointed head facing left
  fill(74, 66, 64);
  ellipse(-w * 0.28, 1, w * 0.42, h * 0.64);
  triangle(-w * 0.34, -4, -w * 0.34, 7, -w * 0.58, 3);

  // Rounded dark ear with pink inner
  fill(68, 60, 60);
  ellipse(-w * 0.16, -h * 0.36, 10, 10);
  fill(178, 124, 128);
  ellipse(-w * 0.16, -h * 0.36, 5.5, 5.5);

  // Beady glowing amber-red eye (high contrast on night streets too)
  fill(235, 76, 54);
  ellipse(-w * 0.34, -2, 4.5, 4.5);
  fill(255, 225, 190);
  ellipse(-w * 0.35, -3, 1.8, 1.8);

  // Pink snout tip + whiskers
  fill(212, 138, 146);
  ellipse(-w * 0.57, 3, 4.5, 4);
  stroke(195, 190, 188, 185);
  strokeWeight(0.9);
  line(-w * 0.52, 2, -w * 0.68, -2);
  line(-w * 0.52, 4, -w * 0.68, 6);
  noStroke();

  // Animated scurrying paws
  fill(168, 128, 130);
  ellipse(-w * 0.14 - la * 0.4, h * 0.40 + (airborne ? -2 : 0), 9, 5);
  ellipse( w * 0.18 + la * 0.4, h * 0.40 + (airborne ?  2 : 0), 10, 5);
}

// ──────────────────────────────────
//  Ant sprite
// ──────────────────────────────────
function drawAnt(w, h, phaseOffset) {
  let legAnim = sin(frameCount * 0.25 + phaseOffset);

  noStroke();
  fill(28, 14, 5);

  // ── Body segments ──────────────────────────────────────────────────────
  // Abdomen (largest, rear)
  ellipse(-w * 0.30, h * 0.05, w * 0.46, h * 0.80);
  // Waist (narrow connector)
  fill(20, 10, 3);
  ellipse( w * 0.02, 0, w * 0.14, h * 0.28);
  // Thorax
  fill(32, 16, 6);
  ellipse( w * 0.20, -h * 0.05, w * 0.34, h * 0.60);
  // Head
  fill(28, 14, 5);
  ellipse( w * 0.44, -h * 0.12, w * 0.30, h * 0.52);

  // ── Eyes ───────────────────────────────────────────────────────────────
  fill(60, 200, 60);
  ellipse(w * 0.50, -h * 0.22, 4, 4);

  // ── Antennae ───────────────────────────────────────────────────────────
  stroke(28, 14, 5);
  strokeWeight(1.2);
  // Left antenna (upper)
  line(w * 0.38, -h * 0.38,
       w * 0.20 + legAnim * 4, -h * 0.85);
  // Right antenna (lower)
  line(w * 0.50, -h * 0.32,
       w * 0.60 + legAnim * 4, -h * 0.72);
  noStroke();
  fill(28, 14, 5);
  ellipse(w * 0.20 + legAnim * 4, -h * 0.85, 5, 5);
  ellipse(w * 0.60 + legAnim * 4, -h * 0.72, 5, 5);

  // ── Six legs (3 pairs) ─────────────────────────────────────────────────
  stroke(28, 14, 5);
  strokeWeight(1.4);
  let la = legAnim * 6;

  // Front pair (near thorax)
  line(w * 0.28, -h * 0.05,  w * 0.46,  h * 0.40 - la);
  line(w * 0.28, -h * 0.05, -w * 0.05,  h * 0.42 + la);

  // Mid pair
  line(w * 0.12,  h * 0.02,  w * 0.30,  h * 0.50 + la);
  line(w * 0.12,  h * 0.02, -w * 0.16,  h * 0.50 - la);

  // Rear pair (near abdomen)
  line(-w * 0.15, h * 0.05,  w * 0.08,  h * 0.52 - la);
  line(-w * 0.15, h * 0.05, -w * 0.38,  h * 0.52 + la);

  noStroke();
}

// ──────────────────────────────────
//  Spider sprite  (origin = body centre)
// ──────────────────────────────────
function drawSpider(w, h) {
  let hw = w / 2;
  let hh = h / 2;

  // ── 8 legs drawn behind the body ─────────────────────────────────────
  stroke(35, 12, 45);
  strokeWeight(1.5);
  noFill();

  // Each entry: [shoulder x/y, elbow x/y, tip x/y] – LEFT side only;
  // right side is mirrored automatically.
  let legsL = [
    [ -hw * 0.5, -hh * 0.30,  -hw * 1.35, -hh * 0.65,  -hw * 1.85,  hh * 0.10 ],
    [ -hw * 0.5,  hh * 0.00,  -hw * 1.45, -hh * 0.10,  -hw * 1.95,  hh * 0.50 ],
    [ -hw * 0.4,  hh * 0.20,  -hw * 1.30,  hh * 0.42,  -hw * 1.72,  hh * 0.92 ],
    [ -hw * 0.3,  hh * 0.40,  -hw * 1.00,  hh * 0.92,  -hw * 1.20,  hh * 1.42 ],
  ];
  for (let [sx, sy, mx, my, ex, ey] of legsL) {
    line(sx, sy, mx, my);
    line(mx, my, ex, ey);
    // Mirror for right side
    line(-sx, sy, -mx, my);
    line(-mx, my, -ex, ey);
  }
  noStroke();

  // ── Abdomen (rear, larger) ────────────────────────────────────────────
  fill(32, 12, 42);
  ellipse(-hw * 0.08, hh * 0.36, hw * 1.12, hh * 1.18);

  // Red hourglass marking on abdomen
  fill(175, 18, 18, 210);
  triangle(
    -hw * 0.22,  hh * 0.04,
     hw * 0.22,  hh * 0.04,
     0,          hh * 0.38
  );
  triangle(
    -hw * 0.18,  hh * 0.72,
     hw * 0.18,  hh * 0.72,
     0,          hh * 0.38
  );

  // ── Waist (narrow connector) ──────────────────────────────────────────
  fill(20, 7, 28);
  ellipse(0, -hh * 0.04, hw * 0.28, hh * 0.30);

  // ── Cephalothorax (front, smaller oval) ──────────────────────────────
  fill(44, 16, 56);
  ellipse(hw * 0.06, -hh * 0.36, hw * 0.88, hh * 0.76);

  // ── Eyes – two glowing red dots ───────────────────────────────────────
  noStroke();
  fill(215, 10, 10);
  ellipse(-hw * 0.18, -hh * 0.56, 5.5, 5.5);
  ellipse( hw * 0.18, -hh * 0.56, 5.5, 5.5);
  // Bright inner highlight
  fill(255, 90, 90);
  ellipse(-hw * 0.18, -hh * 0.58, 2.5, 2.5);
  ellipse( hw * 0.18, -hh * 0.58, 2.5, 2.5);

  // ── Fangs ─────────────────────────────────────────────────────────────
  fill(62, 20, 72);
  ellipse(-hw * 0.13, -hh * 0.68, 4, 5);
  ellipse( hw * 0.13, -hh * 0.68, 4, 5);
}

// ──────────────────────────────────
//  Key shape  (drawn at origin)
// ──────────────────────────────────
function drawKeyShape() {
  push();
  rotate(-PI / 5);

  // Shaft
  noStroke();
  fill(218, 170, 0);
  rect(-4, -2, 28, 8, 3);

  // Teeth on shaft
  fill(205, 155, 0);
  rect(10, 6, 5, 7, 1);
  rect(18, 6, 5, 5, 1);

  // Key ring head
  fill(218, 170, 0);
  ellipse(-10, 2, 22, 22);

  // Hole in key ring
  fill(150, 105, 0);
  ellipse(-10, 2, 10, 10);

  // Shine
  fill(255, 240, 120, 180);
  ellipse(-14, -2, 5, 4);

  pop();
}

// ──────────────────────────────────
//  Exit Door  (origin = bottom-centre)
// ──────────────────────────────────
function drawExitDoor(w, h, hasKey, shakeTimer) {
  let hw = w / 2;

  // ── Frame / surround ──────────────────────────────────────────────────
  noStroke();
  fill(55, 70, 55);
  rect(-hw - 6, -h - 8, w + 12, h + 8, 5, 5, 0, 0);

  // ── Door leaf ─────────────────────────────────────────────────────────
  if (!hasKey) {
    fill(78, 90, 78);
  } else {
    // Subtle green tint when unlocked
    fill(70, 105, 70);
  }
  rect(-hw, -h, w, h, 3, 3, 0, 0);

  // Panel lines on door
  stroke(55, 72, 55);
  strokeWeight(1);
  line(-hw + 6, -h + 8, hw - 6, -h + 8);
  line(-hw + 6, -h + 8, -hw + 6, -16);
  line( hw - 6, -h + 8,  hw - 6, -16);
  noStroke();

  // ── Porthole window ───────────────────────────────────────────────────
  let windowY = -h * 0.68;
  fill(hasKey ? 130 : 90, hasKey ? 180 : 130, hasKey ? 130 : 90);
  ellipse(0, windowY, 28, 28);
  stroke(55, 70, 55);
  strokeWeight(2);
  noFill();
  ellipse(0, windowY, 28, 28);
  // Cross-bar on window
  line(-14, windowY, 14, windowY);
  line(0, windowY - 14, 0, windowY + 14);
  noStroke();

  // ── Lock or open indicator ────────────────────────────────────────────
  let lockY = -h * 0.32;

  if (!hasKey) {
    // Padlock body
    fill(shakeTimer > 0 ? color(220, 80, 60) : color(48, 48, 48));
    rect(-9, lockY, 18, 14, 3);
    // Padlock shackle
    noFill();
    stroke(shakeTimer > 0 ? color(220, 80, 60) : color(48, 48, 48));
    strokeWeight(2.5);
    arc(0, lockY, 12, 14, PI, 0);
    noStroke();
    // Keyhole
    fill(22, 22, 22);
    ellipse(0, lockY + 5, 5, 5);
    rect(-1.5, lockY + 7, 3, 5, 1);
  } else {
    // Green "EXIT" badge
    fill(40, 160, 60);
    rect(-22, lockY - 8, 44, 20, 4);
    fill(220, 255, 220);
    noStroke();
    textSize(13);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    text('EXIT', 0, lockY + 2);
    textStyle(NORMAL);

    // Pulsing glow around door when player can open it
    let glow = (sin(frameCount * 0.12) + 1) * 0.5;
    fill(40, 200, 80, 60 + glow * 80);
    noStroke();
    rect(-hw - 14, -h - 14, w + 28, h + 14, 8, 8, 0, 0);
  }

  // ── EXIT sign above door ──────────────────────────────────────────────
  noStroke();
  fill(160, 40, 40);
  rect(-hw - 2, -h - 28, w + 4, 22, 3, 3, 0, 0);
  fill(255, 200, 200);
  textSize(12);
  textAlign(CENTER, CENTER);
  text('EXIT', 0, -h - 17);
}

// ──────────────────────────────────
//  Scrolling lab background
// ──────────────────────────────────
function drawBackground() {
  push();

  // Wall colour
  background(190, 206, 190);

  // Wall tiles
  const tw = 80, th = 50;
  stroke(168, 184, 166);
  strokeWeight(1);
  noFill();
  let ox = ((bgOffsetX % tw) + tw) % tw;
  for (let x = ox - tw; x < width + tw; x += tw) {
    for (let y = 18; y < FLOOR_Y; y += th) {
      rect(x, y, tw, th);
    }
  }
  noStroke();

  // Ceiling strip
  fill(142, 156, 140);
  rect(0, 0, width, 18);

  // Ceiling pipes
  const ps = 180;
  let ox2 = ((bgOffsetX % ps) + ps) % ps;
  for (let x = ox2 - ps; x < width + ps; x += ps) {
    fill(105, 120, 103);
    rect(x, 12, 38, 30, 0, 0, 4, 4);
    fill(125, 140, 122);
    rect(x - 5, 40, 48, 8, 3);
  }

  // Floor
  fill(155, 160, 152);
  rect(0, FLOOR_Y, width, height - FLOOR_Y);

  // Floor tile lines
  stroke(135, 140, 132);
  strokeWeight(1);
  let fx = ((bgOffsetX % 80) + 80) % 80;
  for (let x = fx - 80; x < width + 80; x += 80) {
    line(x, FLOOR_Y, x, height);
  }
  line(0, FLOOR_Y + 40, width, FLOOR_Y + 40);
  noStroke();

  pop();
}

// ──────────────────────────────────
//  Torch item  (origin = centre)
// ──────────────────────────────────
function drawTorchItem() {
  noStroke();
  // Handle
  fill(110, 65, 20);
  rect(-4, 2, 8, 18, 2);
  // Binding wrap
  fill(80, 40, 10);
  rect(-5, 0, 10, 6, 1);
  // Flame base
  fill(255, 100, 0);
  ellipse(0, -6, 16, 20);
  // Flame mid
  fill(255, 190, 0);
  ellipse(0, -9, 10, 14);
  // Flame tip
  fill(255, 245, 200);
  ellipse(0, -14, 5, 8);
}

// ──────────────────────────────────
//  Flash item  (origin = centre)
// ──────────────────────────────────
function drawFlashItem() {
  noStroke();
  // Drop shadow
  fill(60, 60, 0, 80);
  push();
  translate(2, 2);
  beginShape();
  vertex(5, -14); vertex(-2, -1); vertex(3, -1);
  vertex(-5, 14); vertex(2,  1); vertex(-3,  1);
  endShape(CLOSE);
  pop();
  // Main bolt
  fill(255, 230, 0);
  beginShape();
  vertex(5, -14); vertex(-2, -1); vertex(3, -1);
  vertex(-5, 14); vertex(2,  1); vertex(-3,  1);
  endShape(CLOSE);
  // Inner highlight
  fill(255, 255, 200);
  beginShape();
  vertex(3, -10); vertex(0, -2); vertex(2, -2);
  vertex(-1,  6); vertex(1,  0); vertex(-1,  0);
  endShape(CLOSE);
}

// ──────────────────────────────────
//  Heart shape helper
// ──────────────────────────────────
function heart(x, y, size) {
  beginShape();
  vertex(x, y);
  bezierVertex(x - size / 2, y - size / 2, x - size, y + size / 3, x, y + size);
  bezierVertex(x + size, y + size / 3, x + size / 2, y - size / 2, x, y);
  endShape(CLOSE);
}
