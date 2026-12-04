// Super Mole Rat – Lab Escape
// Level 4 End Boss: The Scientist's Hand with a Glass Jar + Toxic Fume Button

const BOSS_MAX_HP            = 5;
const BOSS_BUTTON_COOLDOWN   = 300; // 5 seconds at 60 fps
const BOSS_CAUGHT_DELAY      = 78;  // ~1.3 s trapped-in-glass animation before level restart

// ──────────────────────────────────
//  Scientist Boss (Giant Hand + Inverted Glass Jar)
// ──────────────────────────────────
function ScientistBoss() {
  this.hp          = BOSS_MAX_HP;
  this.maxHp       = BOSS_MAX_HP;
  this.x           = width * 0.55;
  this.y           = 155;          // centre of the inverted glass jar
  this.patrolY     = 155;
  this.jarW        = 96;
  this.jarH        = 108;
  this.dir         = 1;            // +1 right, -1 left
  this.velY        = 0;

  // 'patrol' | 'telegraph' | 'slam' | 'hold' | 'rise' | 'hurt' | 'caught' | 'defeated'
  this.state       = 'patrol';
  this.stateTimer  = 95;
  this.hurtFlash   = 0;
  this.fumeClouds  = [];           // rising green toxic fume puffs hitting the hand

  // ── Toxic Fume Button state ─────────────────────────────────────────────
  this.button = {
    x: 0,
    y: FLOOR_Y,
    w: 58,
    h: 22,
    visible: false,
    cooldown: 45,                  // appears shortly after fight starts
    pressAnim: 0,
    lastX: -1
  };

  this.spawnButton = function () {
    let minX = 110;
    let maxX = max(minX + 120, exitDoor.x - exitDoor.w / 2 - 105);
    let chosenX = (minX + maxX) / 2;
    for (let attempt = 0; attempt < 20; attempt++) {
      let cx = random(minX, maxX);
      let farFromLast   = (this.button.lastX < 0) || abs(cx - this.button.lastX) > 220;
      let farFromPlayer = abs(cx - player.x) > 150;
      if (farFromLast && farFromPlayer) {
        chosenX = cx;
        break;
      }
      chosenX = cx;
    }
    this.button.x         = chosenX;
    this.button.lastX     = chosenX;
    this.button.visible   = true;
    this.button.pressAnim = 0;
    spawnParticles(chosenX, FLOOR_Y - 14, 'key', 10);
  };

  this.pressButton = function () {
    this.button.visible   = false;
    this.button.cooldown  = BOSS_BUTTON_COOLDOWN; // disappears for 5 seconds
    this.button.pressAnim = 1;

    // Launch a billowing toxic fume column from the button straight toward the Scientist's hand
    for (let i = 0; i < 24; i++) {
      let t = i / 24;
      this.fumeClouds.push({
        x: lerp(this.button.x, this.x, t * 0.45) + random(-24, 24),
        y: FLOOR_Y - 14 - t * 40,
        vx: (this.x - this.button.x) * 0.032 + random(-1.6, 1.6),
        vy: random(-7.5, -3.8),
        size: random(18, 38),
        life: int(random(38, 62)),
        maxLife: 62
      });
    }
    spawnParticles(this.button.x, FLOOR_Y - 16, 'surprise', 14);
    this.takeDamage();
  };

  this.takeDamage = function () {
    if (this.state === 'defeated' || this.state === 'caught') return;
    this.hp = max(0, this.hp - 1);
    this.hurtFlash = 45;

    // Toxic hit burst around the hand
    for (let i = 0; i < 18; i++) {
      this.fumeClouds.push({
        x: this.x + random(-45, 45),
        y: this.y + random(-35, 35),
        vx: random(-3.2, 3.2),
        vy: random(-4.5, 1.5),
        size: random(16, 34),
        life: int(random(30, 52)),
        maxLife: 52
      });
    }

    if (this.hp <= 0) {
      this.state      = 'defeated';
      this.stateTimer = 85;
      this.button.visible = false;
      score += 1000 * scoreMultiplier;
      spawnParticles(this.x, this.y, 'key', 28);
      spawnParticles(this.x, this.y, 'flash', 22);
    } else {
      this.state      = 'hurt';
      this.stateTimer = 46;
      this.velY       = 0;
    }
  };

  this.update = function () {
    let arenaMinX = 95;
    let arenaMaxX = max(arenaMinX + 200, exitDoor.x - exitDoor.w / 2 - 90);

    // ── Update rising toxic fume clouds ──────────────────────────────────
    for (let i = this.fumeClouds.length - 1; i >= 0; i--) {
      let f = this.fumeClouds[i];
      f.x += f.vx;
      f.y += f.vy;
      f.vx *= 0.97;
      f.vy *= 0.96;
      f.size += 0.35;
      f.life--;
      if (f.life <= 0) this.fumeClouds.splice(i, 1);
    }

    if (this.hurtFlash > 0) this.hurtFlash--;

    // ── Update Toxic Fume Button ─────────────────────────────────────────
    if (this.state !== 'defeated' && this.state !== 'caught') {
      if (!this.button.visible) {
        this.button.cooldown--;
        if (this.button.cooldown <= 0) this.spawnButton();
      } else {
        // Check if mole rat jumps onto the button from above (falling onto top cap)
        let bLeft  = this.button.x - this.button.w / 2;
        let bRight = this.button.x + this.button.w / 2;
        let bTop   = this.button.y - this.button.h;
        let pBot   = player.y + player.h / 2;
        let inX    = player.x + player.w / 2 > bLeft + 4 && player.x - player.w / 2 < bRight - 4;
        if (inX && player.velY > 0 && pBot >= bTop - 4 && pBot <= bTop + 18) {
          player.bounce();
          this.pressButton();
        }
      }
    }

    // ── Boss State Machine ───────────────────────────────────────────────
    // Speed scales gently as the scientist loses HP (5 → 1 HP) and respects difficulty
    let isEasy     = (difficulty === 'easy');
    let diffMul    = isEasy ? 0.65 : constrain(getDifficultyCfg().speedMul, 0.9, 1.38);
    let rage       = (this.maxHp - this.hp); // 0..4
    let patrolSpd  = (4.0 + rage * 0.65) * diffMul;

    if (this.state === 'patrol') {
      this.y = lerp(this.y, this.patrolY, 0.14);
      this.x += this.dir * patrolSpd;

      if (this.x <= arenaMinX) {
        this.x = arenaMinX;
        this.dir = 1;
      } else if (this.x >= arenaMaxX) {
        this.x = arenaMaxX;
        this.dir = -1;
      }

      this.stateTimer--;
      // Drop sooner if passing near the mole rat after minimum patrol time
      let nearPlayer = abs(this.x - player.x) < 42;
      if (this.stateTimer <= 0 || (this.stateTimer < 38 && nearPlayer)) {
        this.state      = 'telegraph';
        this.stateTimer = max(18, 28 - rage * 2) + (isEasy ? 10 : 0);
      }

    } else if (this.state === 'telegraph') {
      // Lift slightly and tremble as a clear warning before slamming down
      this.y = lerp(this.y, this.patrolY - 22, 0.22);
      this.stateTimer--;
      if (this.stateTimer <= 0) {
        this.state = 'slam';
        this.velY  = isEasy ? 5.5 : 8;
      }

    } else if (this.state === 'slam') {
      this.velY = min(this.velY + (isEasy ? 1.3 : 1.9), isEasy ? 15.5 : 23);
      this.y   += this.velY;

      let jarBottom = this.y + this.jarH / 2;

      // Catch check: mole rat caught inside the descending glass jar
      let catchHalfW = this.jarW * 0.42;
      let inJarX = abs(player.x - this.x) < catchHalfW;
      let inJarY = (player.y + player.h / 2 > this.y - this.jarH * 0.22) &&
                   (player.y - player.h / 2 < jarBottom);
      if (inJarX && inJarY) {
        this.y          = FLOOR_Y - this.jarH / 2;
        this.state      = 'caught';
        this.stateTimer = BOSS_CAUGHT_DELAY;
        player.x        = this.x;
        player.y        = FLOOR_Y - player.h / 2;
        player.velX     = 0;
        player.velY     = 0;
        return;
      }

      if (jarBottom >= FLOOR_Y) {
        this.y          = FLOOR_Y - this.jarH / 2;
        this.velY       = 0;
        this.state      = 'hold';
        this.stateTimer = max(18, 30 - rage * 2) + (isEasy ? 8 : 0);
        spawnParticles(this.x - 36, FLOOR_Y - 4, 'baby', 4);
        spawnParticles(this.x + 36, FLOOR_Y - 4, 'baby', 4);
      }

    } else if (this.state === 'hold') {
      // Check if player runs directly into the glass while it rests on the floor
      let inJarX = abs(player.x - this.x) < this.jarW * 0.44;
      let inJarY = player.y + player.h / 2 > this.y - this.jarH * 0.35;
      if (inJarX && inJarY) {
        this.state      = 'caught';
        this.stateTimer = BOSS_CAUGHT_DELAY;
        player.x        = this.x;
        player.y        = FLOOR_Y - player.h / 2;
        player.velX     = 0;
        player.velY     = 0;
        return;
      }

      this.stateTimer--;
      if (this.stateTimer <= 0) {
        this.state = 'rise';
      }

    } else if (this.state === 'rise') {
      let riseSpd = (6.5 + rage * 0.6) * (isEasy ? 0.8 : 1.0);
      this.y -= riseSpd;
      if (this.y <= this.patrolY) {
        this.y          = this.patrolY;
        this.state      = 'patrol';
        this.stateTimer = int(random(max(45, 85 - rage * 10), max(75, 130 - rage * 12)));
        // Bias patrol direction toward the mole rat
        this.dir        = (player.x >= this.x) ? 1 : -1;
      }

    } else if (this.state === 'hurt') {
      // Recoil upward and shake in disgust from toxic fumes
      this.y = lerp(this.y, this.patrolY - 28, 0.16);
      this.stateTimer--;
      if (this.stateTimer <= 0) {
        this.state      = 'patrol';
        this.stateTimer = int(random(55, 95));
      }

    } else if (this.state === 'caught') {
      // Freeze player inside the glass jar, then restart Level 4 cleanly
      player.x    = this.x + sin(frameCount * 0.6) * 3;
      player.y    = FLOOR_Y - player.h / 2;
      player.velX = 0;
      player.velY = 0;
      this.stateTimer--;
      if (this.stateTimer <= 0) {
        resetGame(true); // restarts Level 4
      }

    } else if (this.state === 'defeated') {
      // Pull hand rapidly up off-screen and unlock the escape exit door!
      this.y -= 5.5;
      this.stateTimer--;
      if (this.stateTimer <= 0) {
        bossActive   = false;
        bossDefeated = true;
        hasKey       = true;
        if (keyItem) keyItem.collected = true;
        spawnParticles(exitDoor.x, exitDoor.y - 60, 'key', 24);
      }
    }
  };

  this.show = function () {
    // 1. Floor shadow directly below the glass (helps player read drop alignment!)
    if (this.state !== 'defeated') {
      push();
      noStroke();
      let distToFloor = max(0, FLOOR_Y - (this.y + this.jarH / 2));
      let shadowScale = constrain(map(distToFloor, 0, 380, 1.0, 0.45), 0.45, 1.0);
      if (this.state === 'telegraph') {
        let pulse = (sin(frameCount * 0.5) + 1) * 0.5;
        fill(255, 70, 50, int(75 + pulse * 85));
        ellipse(this.x, FLOOR_Y - 2, this.jarW * 1.15, 16);
      } else {
        fill(0, 0, 0, int(95 * shadowScale));
        ellipse(this.x, FLOOR_Y - 2, this.jarW * shadowScale, 12 * shadowScale);
      }
      pop();
    }

    // 2. Toxic Fume Button on the floor
    if (this.button.visible) {
      this._drawButton();
    }

    // 3. Scientist's forearm, rubber-gloved hand & inverted glass jar
    this._drawHandAndGlass();

    // 4. Rising green toxic fume clouds (drawn in front for dramatic effect)
    push();
    noStroke();
    for (let f of this.fumeClouds) {
      let a = map(f.life, 0, f.maxLife, 0, 195);
      fill(95, 235, 85, a);
      ellipse(f.x, f.y, f.size, f.size * 0.85);
      fill(190, 255, 145, a * 0.6);
      ellipse(f.x - f.size * 0.12, f.y - f.size * 0.1, f.size * 0.45, f.size * 0.4);
    }
    pop();
  };

  this._drawButton = function () {
    push();
    translate(this.button.x, this.button.y);
    noStroke();

    let pulse = (sin(frameCount * 0.14) + 1) * 0.5;
    // Glowing toxic-green attract aura
    fill(90, 240, 80, int(35 + pulse * 55));
    ellipse(0, -12, this.button.w + 26 + pulse * 8, 36 + pulse * 6);

    // Steel floor pedestal base
    fill(68, 76, 82);
    stroke(34, 40, 44);
    strokeWeight(2);
    rect(-this.button.w / 2, -11, this.button.w, 11, 3, 3, 0, 0);
    noStroke();

    // Big pressable crimson-red dome cap
    fill(228, 48, 48);
    rect(-this.button.w / 2 + 5, -this.button.h, this.button.w - 10, 13, 6, 6, 1, 1);
    fill(255, 128, 118, 180);
    rect(-this.button.w / 2 + 10, -this.button.h + 2, this.button.w - 20, 4, 2);

    // Bouncing downward arrow + "JUMP!" cue above button
    let bob = sin(frameCount * 0.16) * 4;
    fill(145, 255, 120);
    triangle(0, -this.button.h - 8 + bob, -7, -this.button.h - 17 + bob, 7, -this.button.h - 17 + bob);
    textSize(10);
    textAlign(CENTER, BOTTOM);
    textStyle(BOLD);
    text('TOXIC', 0, -this.button.h - 20 + bob);
    textStyle(NORMAL);
    pop();
  };

  this._drawHandAndGlass = function () {
    push();
    let shakeX = 0;
    if (this.state === 'telegraph') shakeX = sin(frameCount * 1.4) * 4;
    if (this.state === 'hurt' || this.state === 'defeated') shakeX = sin(frameCount * 1.2) * 8;

    translate(this.x + shakeX, this.y);
    noStroke();

    let hw = this.jarW / 2;
    let hh = this.jarH / 2;
    let isHurtTint = (this.hurtFlash > 0 && frameCount % 6 < 3);

    // ── White Lab Coat Sleeve extending up off the top of the canvas ──────
    fill(isHurtTint ? color(175, 235, 165) : color(236, 240, 242));
    stroke(132, 144, 150);
    strokeWeight(2);
    rect(-36, -hh - 460, 72, 415, 6);
    noStroke();
    // Sleeve cuff seam & button
    fill(204, 214, 218);
    rect(-38, -hh - 54, 76, 12, 3);
    fill(140, 152, 158);
    ellipse(22, -hh - 48, 6, 6);

    // ── Blue/Teal Nitrile Lab Glove Wrist & Palm gripping the jar base ───
    let gloveCol = isHurtTint ? color(110, 235, 120) : color(72, 148, 198);
    let gloveHi  = isHurtTint ? color(180, 255, 180) : color(114, 186, 230);
    let gloveDk  = isHurtTint ? color(52, 148, 65)   : color(44, 102, 144);

    // Wrist
    fill(gloveCol);
    rect(-28, -hh - 44, 56, 30, 8);
    // Palm gripping top of inverted jar
    fill(gloveCol);
    rect(-hw - 8, -hh - 18, this.jarW + 16, 28, 12);
    fill(gloveHi);
    rect(-hw, -hh - 14, this.jarW * 0.5, 8, 4);

    // ── Inverted Clear Glass Specimen Jar (open side facing DOWN) ────────
    if (this.state !== 'defeated') {
      // Translucent glass interior
      fill(200, 238, 248, 72);
      stroke(158, 212, 228, 225);
      strokeWeight(2.6);
      rect(-hw, -hh, this.jarW, this.jarH, 10, 10, 3, 3);
      noStroke();

      // Thick glass bottom (now at top because jar is inverted)
      fill(218, 246, 255, 150);
      rect(-hw + 3, -hh + 2, this.jarW - 6, 10, 6);

      // Curved specular glass highlights
      fill(255, 255, 255, 120);
      rect(-hw + 9, -hh + 14, 10, this.jarH - 26, 4);
      fill(255, 255, 255, 65);
      rect(hw - 16, -hh + 18, 5, this.jarH - 34, 3);

      // Lab beaker measurement tick marks
      stroke(125, 178, 194, 175);
      strokeWeight(1.5);
      for (let ty = -hh + 28; ty <= hh - 20; ty += 16) {
        let len = ((ty - (-hh + 28)) % 32 === 0) ? 16 : 9;
        line(hw - 6 - len, ty, hw - 6, ty);
      }
      noStroke();

      // Thick rounded glass rim lip at bottom
      fill(225, 248, 255, 195);
      rect(-hw - 3, hh - 7, this.jarW + 6, 8, 3);
    }

    // ── Gloved Fingers wrapping over the sides of the inverted jar ───────
    fill(gloveCol);
    stroke(gloveDk);
    strokeWeight(1.8);
    // Thumb on left side
    rect(-hw - 12, -hh + 2, 16, 34, 7);
    // Three fingers gripping right side
    rect(hw - 4, -hh + 2,  16, 26, 7);
    rect(hw - 3, -hh + 22, 15, 20, 7);
    rect(hw - 5, -hh + 36, 14, 16, 6);
    noStroke();

    pop();
  };

  this._drawBossHUD = function () {
    push();
    noStroke();

    // Compact Boss HP Bar centered under the top HUD
    let bw = 260, bh = 30;
    let bx = width / 2 - bw / 2, by = 74;
    fill(18, 14, 18, 205);
    rect(bx, by, bw, bh, 8);
    stroke(215, 72, 62, 190);
    strokeWeight(1.5);
    noFill();
    rect(bx, by, bw, bh, 8);
    noStroke();

    fill(255, 185, 175);
    textSize(10.5);
    textAlign(LEFT, CENTER);
    textStyle(BOLD);
    text('SCIENTIST', bx + 10, by + bh / 2);
    textStyle(NORMAL);

    // 5 segmented HP blocks
    let segX = bx + 86, segW = 28, segGap = 5;
    for (let i = 0; i < this.maxHp; i++) {
      let sx = segX + i * (segW + segGap);
      fill(48, 32, 34);
      rect(sx, by + 8, segW, 14, 3);
      if (i < this.hp) {
        fill(i < 2 ? color(245, 75, 55) : color(225, 55, 65));
        rect(sx + 1, by + 9, segW - 2, 12, 2);
        fill(255, 160, 150, 120);
        rect(sx + 2, by + 10, segW - 4, 4, 1);
      }
    }

    // "CAUGHT!" banner when trapped in the glass
    if (this.state === 'caught') {
      fill(0, 0, 0, 150);
      rect(0, height / 2 - 44, width, 88);
      fill(245, 68, 60);
      textSize(34);
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      text('CAUGHT IN THE GLASS!', width / 2, height / 2 - 12);
      textStyle(NORMAL);
      fill(240, 225, 220);
      textSize(15);
      text('Restarting Level 4...', width / 2, height / 2 + 22);
    }

    pop();
  };
}

// ──────────────────────────────────
//  Level 6 End Boss: Shady Stray Cat (2x mole rat size = 100×80, 5 hearts)
// ──────────────────────────────────
const CAT_MAX_HP           = 5;
const CAT_INVINCIBLE_FRAMES = 180; // 3 seconds at 60 fps

function StrayCatBoss() {
  this.hp              = CAT_MAX_HP;
  this.maxHp           = CAT_MAX_HP;
  this.w               = 100; // twice as big as mole rat (50×40)
  this.h               = 80;
  this.x               = exitDoor.x - exitDoor.w / 2 - 110;
  this.y               = FLOOR_Y - this.h / 2;
  this.velY            = 0;
  this.dir             = -1; // starts dashing left toward mole rat
  this.invincibleTimer = 0;  // 3 s blinking + spinning stars after hit

  // 'dash' | 'frenzy' | 'defeated'
  // Starts directly in whirlwind frenzy where she appears so she doesn't ambush immediately!
  this.state           = 'frenzy';
  this.frenzyTimer     = int(random(120, 185)); // ~2–3 s intro whirlwind
  this.defeatTimer     = 0;
  this.jumpCooldown    = 18;

  this.isPhase2 = function () {
    // After losing 3 hearts (hp <= 2), she jumps & scratches across the arena!
    return this.hp <= (this.maxHp - 3);
  };

  this.update = function () {
    let minX    = this.w / 2 + 24;
    let maxX    = max(minX + 260, exitDoor.x - exitDoor.w / 2 - this.w / 2 - 22);
    let isEasy  = (difficulty === 'easy');
    let diffMul = isEasy ? 0.64 : constrain(getDifficultyCfg().speedMul, 0.9, 1.40);

    if (this.invincibleTimer > 0) this.invincibleTimer--;

    // ── Defeated retreat ──────────────────────────────────────────────────
    if (this.state === 'defeated') {
      this.x += this.dir * 8;
      this.y -= 3;
      this.defeatTimer--;
      if (this.defeatTimer <= 0) {
        bossActive   = false;
        bossDefeated = true;
        hasKey       = true;
        if (keyItem) keyItem.collected = true;
        spawnParticles(exitDoor.x, exitDoor.y - 60, 'key', 26);
      }
      return;
    }

    // ── Vertical physics (used for Phase 2 leaping across the screen) ─────
    if (this.y < FLOOR_Y - this.h / 2 || this.velY < 0) {
      this.velY += 0.52;
      this.y    += this.velY;
      if (this.y >= FLOOR_Y - this.h / 2) {
        this.y    = FLOOR_Y - this.h / 2;
        this.velY = 0;
      }
    }

    // ── Boss State Machine ────────────────────────────────────────────────
    if (this.state === 'dash') {
      let dashSpd = (this.isPhase2() ? 7.8 : 6.8) * diffMul;
      this.x += this.dir * dashSpd;

      // Phase 2 (after losing 3 hearts): jump & scratch across the monitor!
      if (this.isPhase2() && this.y >= FLOOR_Y - this.h / 2 - 1) {
        if (this.jumpCooldown > 0) {
          this.jumpCooldown--;
        } else {
          this.velY         = -12.8;
          this.jumpCooldown = int(random(14, 24)) + (isEasy ? 8 : 0);
        }
      }

      // Reached opposite side of the monitor -> enter 2–4 s wild scratch frenzy
      if (this.dir < 0 && this.x <= minX) {
        this.x           = minX;
        this.dir         = 1;
        this.state       = 'frenzy';
        this.frenzyTimer = int(random(120, 241)); // 2 to 4 seconds
      } else if (this.dir > 0 && this.x >= maxX) {
        this.x           = maxX;
        this.dir         = -1;
        this.state       = 'frenzy';
        this.frenzyTimer = int(random(120, 241)); // 2 to 4 seconds
      }

    } else if (this.state === 'frenzy') {
      this.frenzyTimer--;
      if (this.frenzyTimer <= 0) {
        this.state        = 'dash';
        this.jumpCooldown = 10;
      }
    }

    // ── Player vs Cat Collision ───────────────────────────────────────────
    let catLeft  = this.x - this.w / 2 + 8;
    let catRight = this.x + this.w / 2 - 8;
    let catTop   = this.y - this.h / 2 + 6;
    let catBot   = this.y + this.h / 2;

    // Extended claw-scratch danger zone in front of her during dash, or all around in frenzy
    let scratchPadL = (this.state === 'frenzy') ? 22 : (this.dir < 0 ? 22 : 0);
    let scratchPadR = (this.state === 'frenzy') ? 22 : (this.dir > 0 ? 22 : 0);
    let scratchPadT = (this.state === 'frenzy') ? 22 : 0;

    let pLeft  = player.x - player.w / 2;
    let pRight = player.x + player.w / 2;
    let pTop   = player.y - player.h / 2;
    let pBot   = player.y + player.h / 2;

    let inBody = pRight > catLeft && pLeft < catRight && pBot > catTop && pTop < catBot;
    let inHazard = pRight > (catLeft - scratchPadL) && pLeft < (catRight + scratchPadR) &&
                   pBot   > (catTop  - scratchPadT) && pTop  < catBot;

    if (inBody || inHazard) {
      // Stomp check: ONLY possible when NOT in wild frenzy and NOT invincible
      let landingFromAbove = player.velY > 0 && (pBot <= this.y + 4) &&
                             (pRight > catLeft + 4 && pLeft < catRight - 4);

      if (this.state === 'dash' && this.invincibleTimer === 0 && landingFromAbove) {
        this.hp--;
        this.invincibleTimer = CAT_INVINCIBLE_FRAMES; // 3 seconds invincible + blinking + stars
        player.velY          = jumpStrength * 0.86;   // crisp high bounce off her head
        player.onGround      = false;
        spawnParticles(this.x, catTop, 'key', 16);
        spawnParticles(this.x, catTop, 'bee', 12);

        if (this.hp <= 0) {
          this.state       = 'defeated';
          this.defeatTimer = 75;
          score += 1200 * scoreMultiplier;
          spawnParticles(this.x, this.y, 'key', 30);
          spawnParticles(this.x, this.y, 'flash', 22);
        }
      } else if (this.invincibleTimer === 0 || this.state === 'frenzy') {
        // Side/front scratch hit or jumping onto her during wild frenzy damages player
        player.takeDamage();
        // Knock player safely upward/away if they tried to jump on her frenzy
        if (this.state === 'frenzy' && player.y < this.y) {
          player.velY = jumpStrength * 0.65;
        }
      }
    }
  };

  this.show = function () {
    push();
    translate(this.x, this.y);

    // Subtle contrast halo against Level 6 night backdrop
    if (typeof drawEnemyContrastHalo === 'function') {
      drawEnemyContrastHalo(this.w + 10, this.h + 6, true);
    }

    // Blinking while invincible (3 seconds after taking a hit)
    let blinkHide = (this.invincibleTimer > 0 && frameCount % 8 < 4);

    if (this.state === 'frenzy') {
      // Wild whirlwind vortex with flying claws (replaces normal cat stance!)
      if (!blinkHide) this._drawWhirlwindFrenzy();
    } else {
      if (!blinkHide) {
        push();
        if (this.dir > 0) scale(-1, 1); // sprite drawn facing LEFT by default
        this._drawStrayCat();
        pop();
        if (this.state === 'dash') this._drawFrontScratch();
      }
    }

    // Spinning stars around her head while stunned/invincible (always visible!)
    if (this.invincibleTimer > 0 && this.state !== 'defeated') {
      this._drawDizzyStars();
    }

    pop();
  };

  this._drawStrayCat = function () {
    let runAnim = sin(frameCount * 0.36) * 6;
    let airborne = (this.y < FLOOR_Y - this.h / 2 - 2);
    noStroke();

    // Crooked, jagged, bristling alley-cat tail (right)
    stroke(38, 40, 48);
    strokeWeight(7.5);
    noFill();
    beginShape();
    vertex(34, 4);
    vertex(50, -6 + sin(frameCount * 0.25) * 6);
    vertex(44, -20);
    vertex(58, -34 + sin(frameCount * 0.3) * 5);
    endShape();
    noStroke();

    // Scruffy mangy charcoal-brown alley-cat body (100×80 footprint)
    fill(48, 46, 54);
    ellipse(4, 10, 78, 46);

    // Spiky bristling matted fur tufts along arched spine
    fill(38, 36, 44);
    triangle(-18, -10, -8, -23, 0, -11);
    triangle( -4, -12,  7, -25, 16, -11);
    triangle( 12, -10, 24, -21, 30, -6);

    // Grimy muddy alley-cat smudges & ragged stripes (less clean!)
    fill(84, 72, 54, 175);
    ellipse(12, 16, 26, 16);
    ellipse(-8, 4, 18, 12);
    fill(30, 30, 38);
    rect(-12, -12, 7, 17, 2);
    rect(  4, -13, 8, 19, 2);
    rect( 19, -11, 6, 15, 2);
    // Dingy grey chest tuft
    fill(88, 84, 82);
    ellipse(-15, 18, 30, 18);

    // Prowling mean head facing LEFT with jagged cheek fur
    fill(52, 50, 58);
    ellipse(-32, -8, 44, 36);
    // Scruffy cheek spikes
    triangle(-14, -4, -4, -10, -12, 6);
    triangle(-16, 4, -6, 6, -18, 12);

    // Tattered ears (front ear heavily notched/chewed!)
    fill(42, 40, 48);
    triangle(-44, -22, -28, -24, -42, -42);
    triangle(-25, -24, -12, -18, -17, -38);
    // Deep V-notch bitten out of front ear + raw inner pink
    fill(142, 78, 88);
    triangle(-40, -24, -33, -24, -39, -35);
    fill(32, 34, 46);
    triangle(-43, -34, -37, -31, -41, -28);

    // Fierce narrow glowing amber-red eyes + heavy furious scowl brows
    fill(255, 196, 36);
    ellipse(-43, -11, 11, 7.5);
    ellipse(-28, -11, 10, 7.5);
    fill(200, 32, 24);
    ellipse(-43, -11, 6, 6);
    ellipse(-28, -11, 5.5, 5.5);
    fill(12);
    rect(-44, -14, 2.2, 6.5, 1);
    rect(-29, -14, 2.2, 6.5, 1);
    stroke(20, 18, 24); strokeWeight(3.2);
    line(-50, -18, -36, -12);
    line(-21, -18, -34, -12);

    // Diagonal battle scar across cheek/eye!
    stroke(176, 86, 94); strokeWeight(2);
    line(-35, -18, -23, 0);
    noStroke();

    // Open snarling mouth with jagged fangs & dark red hiss
    fill(130, 26, 36);
    ellipse(-44, 3, 18, 11);
    fill(245, 242, 224);
    triangle(-50, -1, -46, -1, -48, 7);
    triangle(-42, -1, -38, -1, -40, 7);
    triangle(-47, 8,  -44, 8,  -45.5, 3);
    // Dirty bruised nose
    fill(142, 82, 90);
    triangle(-51, -5, -45, -5, -48, -1);

    // Bent, crooked whiskers
    stroke(185, 182, 178, 190); strokeWeight(1.2);
    line(-46, -2, -64, -8);
    line(-46,  1, -63,  4);
    line(-45,  4, -58, 11);
    noStroke();

    // Animated legs & razor-sharp extended front claws
    let frontOff = airborne ? -8 : runAnim;
    let rearOff  = airborne ?  8 : -runAnim;
    fill(40, 38, 46);
    ellipse(-22 + frontOff * 0.5, 30, 20, 14);
    ellipse( 24 + rearOff * 0.5,  30, 22, 14);
    let py = 7 + sin(frameCount * 0.55) * 6;
    fill(54, 52, 62);
    ellipse(-47, py, 19, 13);
    stroke(250, 248, 240); strokeWeight(2.1);
    line(-54, py - 5, -65, py - 9);
    line(-55, py,     -67, py);
    line(-54, py + 5, -65, py + 9);
    noStroke();
  };

  this._drawFrontScratch = function () {
    // Flashing claw slash arcs in front of her while dashing
    push();
    if (this.dir > 0) scale(-1, 1);
    let cyc = (frameCount % 16) / 16;
    if (cyc < 0.7) {
      let a = int((1 - cyc / 0.7) * 235);
      stroke(255, 242, 195, a);
      strokeWeight(3);
      noFill();
      arc(-56, 4, 34, 48, PI * 0.65, PI * 1.35);
      stroke(255, 105, 85, a * 0.85);
      strokeWeight(2.2);
      arc(-64, 4, 30, 42, PI * 0.7, PI * 1.3);
      noStroke();
    }
    pop();
  };

  this._drawWhirlwindFrenzy = function () {
    // Wild cartoon tornado/whirlwind of swirling dark fur, dust puffs & flying claws!
    push();
    noStroke();

    // Funnel-shaped spinning fur/dust vortex tiers (wider at top, tapering to floor)
    for (let i = 0; i < 6; i++) {
      let t     = i / 5; // 0 = bottom, 1 = top
      let wy    = 32 - t * 68;
      let ww    = 58 + t * 56 + sin(frameCount * 0.45 + i * 1.3) * 10;
      let wh    = 20 + t * 8;
      let shift = sin(frameCount * 0.55 + i * 1.7) * 8;
      fill(44 + i * 7, 42 + i * 6, 52 + i * 7, 205);
      ellipse(shift, wy, ww, wh);
      // Inner lighter dusty swirl streak
      fill(135, 130, 142, 110);
      ellipse(shift + cos(frameCount * 0.6 + i) * 12, wy - 2, ww * 0.62, wh * 0.42);
    }

    // Angry glowing eyes flashing wildly inside the spinning tornado!
    let eyeX = sin(frameCount * 0.45) * 18;
    let eyeY = -12 + cos(frameCount * 0.35) * 6;
    fill(255, 200, 35);
    ellipse(eyeX - 8, eyeY, 9, 6);
    ellipse(eyeX + 8, eyeY, 9, 6);
    fill(195, 28, 22);
    ellipse(eyeX - 8, eyeY, 4.5, 4.5);
    ellipse(eyeX + 8, eyeY, 4.5, 4.5);

    // Orbiting jagged claw bursts slashing out from every angle of the whirlwind!
    for (let i = 0; i < 6; i++) {
      let ang = frameCount * 0.34 + i * (TWO_PI / 6);
      let rx  = cos(ang) * (this.w * 0.56);
      let ry  = sin(ang) * (this.h * 0.48) - 4;
      push();
      translate(rx, ry);
      rotate(ang);
      stroke(250, 246, 232, 235);
      strokeWeight(2.4);
      line(-6, -7, 11, -9);
      line(-6,  0, 14,  0);
      line(-6,  7, 11,  9);
      stroke(255, 88, 72, 200);
      strokeWeight(2);
      noFill();
      arc(0, 0, 26, 26, -0.7, 0.7);
      pop();
    }
    noStroke();

    // Flying dust & fur specks kicked up around the vortex
    fill(115, 110, 120, 175);
    for (let d = 0; d < 6; d++) {
      let ang = -frameCount * 0.25 + d * 1.05;
      ellipse(cos(ang) * 64, sin(ang) * 34 - 2, 8, 6);
    }

    // Clear warning tag above whirlwind
    fill(255, 110, 95);
    textSize(11);
    textAlign(CENTER, BOTTOM);
    textStyle(BOLD);
    text('CLAW WHIRLWIND!', 0, -this.h / 2 - 22);
    textStyle(NORMAL);
    pop();
  };

  this._drawDizzyStars = function () {
    // Spinning golden stars orbiting above the cat's head
    push();
    noStroke();
    for (let i = 0; i < 4; i++) {
      let ang = frameCount * 0.14 + i * (TWO_PI / 4);
      let sx  = cos(ang) * 34;
      let sy  = -this.h / 2 - 14 + sin(ang) * 9;
      fill(255, 225, 60);
      // Crisp 4-point star
      quad(sx, sy - 7, sx + 2.5, sy, sx, sy + 7, sx - 2.5, sy);
      quad(sx - 7, sy, sx, sy + 2.5, sx + 7, sy, sx, sy - 2.5);
    }
    pop();
  };

  this._drawBossHUD = function () {
    push();
    noStroke();
    let bw = 250, bh = 32;
    let bx = width / 2 - bw / 2, by = 74;
    fill(18, 16, 26, 210);
    rect(bx, by, bw, bh, 8);
    stroke(this.isPhase2() ? color(255, 95, 75, 220) : color(195, 120, 235, 195));
    strokeWeight(1.6);
    noFill();
    rect(bx, by, bw, bh, 8);
    noStroke();

    fill(235, 210, 255);
    textSize(10.5);
    textAlign(LEFT, CENTER);
    textStyle(BOLD);
    text(this.isPhase2() ? 'STRAY CAT!' : 'STRAY CAT', bx + 10, by + bh / 2);
    textStyle(NORMAL);

    // 5 Boss Hearts
    for (let i = 0; i < this.maxHp; i++) {
      let hx = bx + 104 + i * 28;
      if (i < this.hp) fill(228, 48, 72);
      else             fill(58, 46, 60);
      heart(hx, by + 11, 10);
    }
    pop();
  };
}
