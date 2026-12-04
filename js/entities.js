// Super Mole Rat – Lab Escape
// Entities, Surprise Box Effects & Particles

// ──────────────────────────────────
//  Player
// ──────────────────────────────────
function Player() {
  this.x    = 100;
  this.y    = FLOOR_Y - 20;
  this.velX = 0;
  this.velY = 0;
  this.w    = 50;
  this.h    = 40;

  this.onGround         = false;
  this.standingPlatform = null; // reference to Platform currently stood on
  this.invincibleTimer  = 0;
  this.torchTimer       = 0;    // frames remaining for torch power (300 = 5 s)
  this.flashTimer       = 0;    // frames remaining for flash power (600 = 10 s)
  this.facingRight      = true;
  this.stompCombo       = 0;    // consecutive airborne stomps / hedgehog kills
  this.jetpackFiring    = false;

  // ─── Physics ───────────────────────────────────────────────────────────
  this.update = function () {
    // Freeze player inside the glass jar during the Boss caught-restart animation
    if (bossActive && boss && boss.state === 'caught') {
      scrollSpeed = 0;
      this.velX   = 0;
      this.velY   = 0;
      return;
    }

    // Carry player smoothly with moving platform they stood on last frame
    let carryX = 0;
    if (this.standingPlatform && this.standingPlatform.moving) {
      carryX  = this.standingPlatform.moveDeltaX;
      this.y += this.standingPlatform.moveDeltaY;
    }

    let prevOnGround      = this.onGround;
    this.onGround         = false;
    this.standingPlatform = null;
    this.jetpackFiring    = false;

    // ── Horizontal input via keyIsDown (fixes sticky turns & Flash expiry) ─
    let pressRight = keyIsDown(RIGHT_ARROW) || keyIsDown(68); // Right / D
    let pressLeft  = keyIsDown(LEFT_ARROW)  || keyIsDown(65); // Left  / A
    if (mirrorControls) {
      let tmp = pressRight; pressRight = pressLeft; pressLeft = tmp;
    }
    let pillMul   = (speedPillLevel === 1) ? 1.15 : (speedPillLevel >= 2 ? 1.30 : 1.0);
    let baseSpeed = (testMode ? 10 : 5) * pillMul;
    let runSpeed  = (this.flashTimer > 0) ? 10 : baseSpeed;

    if (pressRight && !pressLeft) {
      this.velX = runSpeed;
    } else if (pressLeft && !pressRight) {
      this.velX = -runSpeed;
    } else {
      this.velX = 0;
    }

    if (this.velX > 0) this.facingRight = true;
    if (this.velX < 0) this.facingRight = false;

    // ── Horizontal movement with scroll threshold (+ moving platform carry) ─
    let prevX      = this.x;
    let totalMoveX = this.velX + carryX;
    let arenaLock  = (bossActive || bossDefeated);

    if (arenaLock) {
      // Boss arena: screen is locked, mole rat runs freely left & right across arena
      scrollSpeed = 0;
      this.x     += totalMoveX;
      let maxArenaX = bossActive
        ? (exitDoor.x - exitDoor.w / 2 - this.w / 2 - 6)
        : (exitDoor.x + exitDoor.w / 2);
      this.x = constrain(this.x, this.w / 2 + 10, maxArenaX);
    } else if (totalMoveX > 0) {
      if (this.x >= SCROLL_THRESHOLD) {
        this.x      = SCROLL_THRESHOLD;
        scrollSpeed = totalMoveX;
      } else {
        let nextX = this.x + totalMoveX;
        if (nextX > SCROLL_THRESHOLD) {
          scrollSpeed = nextX - SCROLL_THRESHOLD;
          this.x      = SCROLL_THRESHOLD;
        } else {
          this.x      = nextX;
          scrollSpeed = 0;
        }
      }
    } else if (totalMoveX < 0) {
      // Moving left: player moves, world doesn't scroll
      this.x     += totalMoveX;
      this.x      = max(this.x, this.w / 2);
      scrollSpeed = 0;
    } else {
      scrollSpeed = 0;
    }

    // ── Solid floor hurdle side-block (when player moves in screen-space) ──
    for (let ob of floorObstacles) {
      if (ob.kind !== 'hurdle') continue;
      let obTop   = FLOOR_Y - ob.h;
      let obLeft  = ob.x - ob.w / 2;
      let obRight = ob.x + ob.w / 2;
      // Only collide horizontally when feet are clearly below the hurdle top
      if (this.y + this.h / 2 > obTop + 10) {
        if (totalMoveX > 0 && scrollSpeed === 0 &&
            prevX + this.w / 2 <= obLeft + 8 && this.x + this.w / 2 > obLeft) {
          this.x = obLeft - this.w / 2;
        } else if (totalMoveX < 0 &&
            prevX - this.w / 2 >= obRight - 8 && this.x - this.w / 2 < obRight) {
          this.x = obRight + this.w / 2;
        }
      }
    }

    // ── Vertical + Jetpack mid-air thrust ────────────────────────────────
    let jumpHeld = keyIsDown(32) || keyIsDown(UP_ARROW) || keyIsDown(87); // Space / Up / W
    if (hasJetpack && !prevOnGround && jumpHeld) {
      this.velY = max(this.velY - 0.92, -5.5);
      this.jetpackFiring = true;
      if (simFrame % 2 === 0) {
        let jx = this.x + (this.facingRight ? -18 : 18);
        spawnParticles(jx, this.y + 14, 'jetpack', 2);
      }
    } else {
      this.velY += gravity;
    }
    this.y += this.velY;

    // Ceiling clamp (prevents Jetpack from flying above the HUD)
    if (this.y - this.h / 2 < 24) {
      this.y    = 24 + this.h / 2;
      this.velY = max(0, this.velY);
    }

    // Floor collision
    if (this.y + this.h / 2 >= FLOOR_Y) {
      this.y        = FLOOR_Y - this.h / 2;
      this.velY     = 0;
      this.onGround = true;
    }

    // Solid floor hurdle top-landing (jump onto & stand on hurdles)
    for (let ob of floorObstacles) {
      if (ob.kind !== 'hurdle') continue;
      let obX    = ob.x - scrollSpeed;
      let obTop  = FLOOR_Y - ob.h;
      let inX    = this.x + this.w / 2 > obX - ob.w / 2 + 2 &&
                   this.x - this.w / 2 < obX + ob.w / 2 - 2;
      let bottom = this.y + this.h / 2;
      if (inX && this.velY >= 0 && bottom >= obTop && bottom <= obTop + 16) {
        this.y        = obTop - this.h / 2;
        this.velY     = 0;
        this.onGround = true;
      }
    }

    // Platform collision (platforms have already updated oscillation for this frame;
    // subtract scrollSpeed so landing checks match end-of-frame screen positions)
    for (let pl of platforms) {
      let plX    = pl.x - scrollSpeed;
      let inX    = this.x + this.w / 2 > plX && this.x - this.w / 2 < plX + pl.w;
      let bottom = this.y + this.h / 2;
      if (inX && this.velY >= 0 && bottom >= pl.y && bottom <= pl.y + pl.h + 12) {
        this.y                = pl.y - this.h / 2;
        this.velY             = 0;
        this.onGround         = true;
        this.standingPlatform = pl;
      }
    }

    // Reset stomp chain as soon as player lands on ground or any platform
    if (this.onGround) this.stompCombo = 0;

    // Skin cosmetic trail particles while running
    if (this.velX !== 0 && simFrame % 4 === 0) {
      if (equippedSkin === 'cyber') {
        spawnParticles(this.x + (this.facingRight ? -20 : 20), this.y + random(-8, 12), 'cyber', 1);
      } else if (equippedSkin === 'albino') {
        spawnParticles(this.x + (this.facingRight ? -20 : 20), this.y + random(-10, 12), 'albino', 1);
      }
    }

    if (this.invincibleTimer > 0) this.invincibleTimer--;
    if (this.torchTimer      > 0) this.torchTimer--;
    if (this.flashTimer      > 0) this.flashTimer--;
  };

  // ─── Rendering ─────────────────────────────────────────────────────────
  this.show = function () {
    // Post-damage flashing only when NOT in torch mode (fire effect replaces it)
    if (this.invincibleTimer > 0 && this.torchTimer === 0 && frameCount % 8 < 4) return;
    push();
    let anim    = (this.velX !== 0) ? sin(frameCount * 0.32) : 0;
    let bodyBob = (this.onGround && this.velX !== 0) ? -abs(anim) * 2 : 0;
    translate(this.x, this.y + bodyBob);
    if (!this.facingRight) scale(-1, 1);

    // ── Flash speed-lines (drawn behind the mole rat) ────────────────────
    if (this.flashTimer > 0 && this.velX !== 0) {
      noStroke();
      for (let i = 0; i < 4; i++) {
        let lx  = -(24 + i * 11);
        let ly  = -8 + sin(frameCount * 0.5 + i * 1.3) * 10;
        let len = 18 - i * 3;
        let a   = 110 - i * 22;
        fill(160, 230, 255, a);
        rect(lx - len / 2, ly - 2, len, 4, 2);
      }
    }

    // Double-size scale applied around the sprite only
    if (bigPlayerActive) scale(2, 2);
    drawMoleRat(anim, equippedSkin, {
      jetpack:   hasJetpack,
      hedgehog:  hasHedgehogSuit,
      jetFiring: this.jetpackFiring
    });

    // ── Torch fire aura (drawn on top of mole rat) ───────────────────────
    if (this.torchTimer > 0) {
      let flicker = sin(frameCount * 0.5) * 0.5 + 0.5; // 0–1
      noStroke();
      // Outer glow
      fill(255, 100 + int(flicker * 60), 0, int(55 + flicker * 35));
      ellipse(0, -4, 68 + flicker * 10, 58 + flicker * 8);
      // Inner glow
      fill(255, 180 + int(flicker * 40), 0, int(80 + flicker * 40));
      ellipse(0, -4, 44 + flicker * 8, 38 + flicker * 6);
      // Flame above head
      fill(255, 60 + int(flicker * 80), 0, int(140 + flicker * 60));
      ellipse(0, -24 - flicker * 4, 20 + flicker * 6, 26 + flicker * 8);
      fill(255, 220, 50, int(160 + flicker * 60));
      ellipse(0, -28 - flicker * 5, 10, 14 + flicker * 6);
    }

    pop();
  };

  // ─── Actions ───────────────────────────────────────────────────────────
  this.jump = function () {
    if (this.onGround) {
      this.velY             = superJumpActive ? jumpStrength * 1.7 : jumpStrength;
      this.onGround         = false;
      this.standingPlatform = null;
    }
  };

  this.bounce = function () {
    this.velY             = jumpStrength * 0.55;
    this.onGround         = false;
    this.standingPlatform = null;
  };

  this.stop = function () { this.velX = 0; };

  this.takeDamage = function () {
    if (this.invincibleTimer === 0 && this.torchTimer === 0) {
      this.stompCombo = 0;
      if (babyMoleRat > 0) {
        // One baby absorbs the hit — no life lost (Jetpack stays intact!)
        babyMoleRat = max(0, babyMoleRat - 1);
        this.invincibleTimer = 90;
        spawnParticles(player.x - (player.facingRight ? 28 : -28) * 0.5,
                       player.y + 6, 'baby', 14);
      } else {
        lives--;
        this.invincibleTimer = 90;
        // Jetpack breaks if a heart is actually lost
        if (hasJetpack) {
          hasJetpack = false;
          this.jetpackFiring = false;
          spawnParticles(this.x, this.y, 'flash', 18);
          spawnFloatingText(this.x, this.y - 36, 'JETPACK DAMAGED!', [255, 95, 70], 18);
        }
      }
    }
  };

  // ─── Collision helpers ─────────────────────────────────────────────────
  this.checkBeeCollision = function (bee) {
    let d    = dist(this.x, this.y, bee.x, bee.y);
    let minD = this.w / 2 + bee.w / 2;
    if (d >= minD) return null;
    if (this.torchTimer > 0) return 'torch';
    if (this.velY > 0 && this.y <= bee.y) return 'eat';
    // Hedgehog Suit: upward jump kills enemy from below before damage check
    if (hasHedgehogSuit && this.velY < 0 && this.y > bee.y) return 'hedgehog';
    if (this.invincibleTimer > 0) return null; // pass through safely while flashing
    return 'damage';
  };

  // Ants always damage; Big Player stomps from above; Hedgehog Suit kills from below
  this.checkAntCollision = function (ant) {
    let inX = this.x + this.w / 2 > ant.x - ant.w / 2 &&
              this.x - this.w / 2 < ant.x + ant.w / 2;
    let inY = this.y + this.h / 2 > ant.y - ant.h / 2 &&
              this.y - this.h / 2 < ant.y + ant.h / 2;
    if (!inX || !inY) return null;
    if (bigPlayerActive && this.velY > 0 && this.y < ant.y) return 'stomp';
    if (hasHedgehogSuit && this.velY < 0 && this.y > ant.y) return 'hedgehog';
    if (this.invincibleTimer > 0) return null;
    return 'damage';
  };

  // Spiders always damage – circle-distance check against their hanging body
  this.checkSpiderCollision = function (sp) {
    if (this.invincibleTimer > 0) return false;
    let d = dist(this.x, this.y, sp.x, sp.y);
    return d < this.w / 2 + sp.w / 2;
  };
}

// ──────────────────────────────────
//  Bee  (or City Pigeon on Levels 5–6)
// ──────────────────────────────────
function Bee(speedMul, variant) {
  speedMul = speedMul || 1;
  this.variant     = variant || 'bee'; // 'bee' | 'pigeon'
  this.x           = width + 40;
  this.phaseOffset = random(TWO_PI);

  if (this.variant === 'pigeon') {
    this.w            = 42;
    this.h            = 28;
    this.baseY        = random(135, FLOOR_Y - 145);
    this.y            = this.baseY;
    this.speed        = random(1.4, 3.6) * speedMul;
    this.bobAmp       = random(44, 72); // pronounced up-and-down swooping flight
    this.bobFreq      = random(0.048, 0.068);
    this.pauseTimer   = 0;              // brief hover before continuing after dropping
    this.dropCooldown = int(random(50, 125));
  } else {
    this.w            = 30;
    this.h            = 22;
    this.baseY        = random(72, FLOOR_Y - 108);
    this.y            = this.baseY;
    this.speed        = random(1.3, 4.6) * speedMul; // tuned for 16:9 sightline
    this.bobAmp       = (level >= 2) ? random(8, 15) : 0; // gentle flight bob from Level 2+
    this.bobFreq      = 0.045;
    this.pauseTimer   = 0;
    this.dropCooldown = 99999;
  }

  this.update = function () {
    // Pigeon briefly stops in the air to drop a bird dropping, then continues flying
    if (this.variant === 'pigeon') {
      if (this.pauseTimer > 0) {
        this.x -= scrollSpeed; // stays hovering over same world spot
        this.pauseTimer--;
        if (this.pauseTimer === 12 && typeof BirdDropping === 'function') {
          droppings.push(new BirdDropping(this.x + 8, this.y + this.h / 2));
        }
        return;
      }
      if (this.dropCooldown > 0) {
        this.dropCooldown--;
      } else if (this.x > 160 && this.x < width - 110 && random() < 0.045) {
        this.pauseTimer   = 26; // ~0.43 s mid-air hover
        this.dropCooldown = int(random(140, 230));
        return;
      }
    }

    let effective = scrollSpeed >= 0 ? this.speed + scrollSpeed : this.speed;
    this.x -= effective;
    if (this.bobAmp > 0) {
      let tick = (typeof simFrame !== 'undefined') ? simFrame : frameCount;
      this.y = constrain(
        this.baseY + sin(tick * this.bobFreq + this.phaseOffset) * this.bobAmp,
        78, FLOOR_Y - 64
      );
    }
  };

  this.show = function () {
    push();
    translate(this.x, this.y);
    let flutterSpeed = (this.pauseTimer > 0) ? 0.85 : 0.35; // rapid hover-flap while dropping
    let wf = sin(frameCount * flutterSpeed + this.phaseOffset) * 4;
    if (this.variant === 'pigeon' && typeof drawPigeon === 'function') {
      let theme = (typeof getActiveTheme === 'function') ? getActiveTheme() : null;
      if (theme && theme.darkBiome && typeof drawEnemyContrastHalo === 'function') {
        drawEnemyContrastHalo(this.w, this.h, true);
      }
      drawPigeon(this.w, this.h, wf);
    } else {
      drawBee(this.w, this.h, wf);
    }
    pop();
  };
}

// ──────────────────────────────────
//  Bird Dropping (dropped by hovering City Pigeons — harms player)
// ──────────────────────────────────
function BirdDropping(x, y) {
  this.x    = x;
  this.y    = y;
  this.w    = 12;
  this.h    = 16;
  this.velY = 1.6;
  this.dead = false;

  this.update = function () {
    this.x   -= scrollSpeed;
    this.velY = min(this.velY + 0.28, 7.8);
    this.y   += this.velY;
    if (this.y + this.h / 2 >= FLOOR_Y) {
      this.dead = true;
      spawnParticles(this.x, FLOOR_Y - 3, 'dropping', 4);
    }
  };

  this.show = function () {
    push();
    translate(this.x, this.y);
    noStroke();
    // Classic teardrop bird dropping (crisp white + olive-grey core)
    fill(242, 245, 236);
    ellipse(0, 2, 11, 12);
    triangle(-5, 0, 5, 0, 0, -9);
    fill(142, 152, 122);
    ellipse(1, 3, 5, 5);
    pop();
  };

  this.checkPlayerCollision = function (pl) {
    if (pl.invincibleTimer > 0 || pl.torchTimer > 0) return false;
    let d = dist(this.x, this.y, pl.x, pl.y);
    return d < (pl.w * 0.42 + this.w * 0.45);
  };
}

// ──────────────────────────────────
//  Ant  (or jumping City Rat on Levels 5–6)
// ──────────────────────────────────
function Ant(speedMul, variant) {
  speedMul = speedMul || 1;
  this.variant     = variant || 'ant'; // 'ant' | 'rat'
  this.w           = (this.variant === 'rat') ? 46 : 32;
  this.h           = (this.variant === 'rat') ? 24 : 20;
  this.x           = width + 40;
  this.y           = FLOOR_Y - this.h / 2; // sit on the floor
  this.speed       = (this.variant === 'rat')
                     ? random(1.4, 2.8) * speedMul
                     : random(1.1, 2.7) * speedMul;
  this.phaseOffset = random(TWO_PI); // leg animation offset
  this.hasJumped   = false;
  this.velY        = 0;
  this.jumpBoost   = 0;

  this.update = function () {
    // City Rat: leaps forward early (~78% across screen) so it lands in the mole rat's path!
    if (this.variant === 'rat') {
      if (!this.hasJumped && this.x <= width * 0.78 && this.x >= width * 0.62) {
        this.hasJumped = true;
        this.velY      = -11.2;
        this.jumpBoost = 2.6;
      }
      if (this.velY !== 0 || this.y < FLOOR_Y - this.h / 2) {
        this.velY += 0.48;
        this.y    += this.velY;
        if (this.y >= FLOOR_Y - this.h / 2) {
          this.y         = FLOOR_Y - this.h / 2;
          this.velY      = 0;
          this.jumpBoost = 0;
        }
      }
    }

    let base      = this.speed + this.jumpBoost;
    let effective = scrollSpeed >= 0 ? base + scrollSpeed : base;
    this.x -= effective;
  };

  this.show = function () {
    push();
    translate(this.x, this.y);
    let theme = (typeof getActiveTheme === 'function') ? getActiveTheme() : null;
    if (theme && theme.darkBiome && typeof drawEnemyContrastHalo === 'function') {
      drawEnemyContrastHalo(this.w, this.h, true);
    }
    if (this.variant === 'rat' && typeof drawCityRat === 'function') {
      let airborne = this.y < FLOOR_Y - this.h / 2 - 1;
      drawCityRat(this.w, this.h, this.phaseOffset, airborne);
    } else {
      drawAnt(this.w, this.h, this.phaseOffset);
    }
    pop();
  };
}

// ──────────────────────────────────
//  Platform
// ──────────────────────────────────
function Platform(x, y, w, h, opts) {
  this.x          = x;
  this.y          = y;
  this.w          = w;
  this.h          = h;
  this.baseY      = y; // vertical oscillation anchor
  this.baseWorldX = x; // world-space x anchor for horizontal platforms

  // Moving platform options (all optional)
  this.moving    = opts && opts.moving    || false;
  this.moveDir   = opts && opts.moveDir   || 'vertical'; // 'vertical' | 'horizontal'
  this.moveRange = opts && opts.moveRange || 50;         // amplitude in px
  this.moveSpeed = opts && opts.moveSpeed || 0.022;      // radians/frame
  this.movePhase = opts && opts.movePhase || 0;          // phase offset

  // Per-frame oscillation tracking (used to carry standing player cleanly)
  let _t0 = (typeof simFrame !== 'undefined') ? simFrame : frameCount;
  this.prevOscX   = (this.moving && this.moveDir === 'horizontal')
                    ? sin(_t0 * this.moveSpeed + this.movePhase) * this.moveRange : 0;
  this.prevOscY   = (this.moving && this.moveDir === 'vertical')
                    ? sin(_t0 * this.moveSpeed + this.movePhase) * this.moveRange : 0;
  this.moveDeltaX = 0;
  this.moveDeltaY = 0;

  if (this.moving && this.moveDir === 'horizontal') this.x = this.baseWorldX + this.prevOscX;
  if (this.moving && this.moveDir === 'vertical')   this.y = this.baseY + this.prevOscY;

  this.show = function () {
    // Cull off-screen platforms to avoid drawing 40+ platforms every frame
    if (this.x + this.w < -60 || this.x > width + 60) return;
    let theme = (typeof getActiveTheme === 'function') ? getActiveTheme() : null;
    if (theme && typeof drawThemedPlatform === 'function') {
      drawThemedPlatform(theme.id, this.x, this.y, this.w, this.h, this.moving, Math.floor(this.baseWorldX));
      return;
    }
    push();
    noStroke();
    if (this.moving) {
      // Blue-steel tint to signal movement
      fill(58, 78, 118);
      rect(this.x, this.y, this.w, this.h, 3);
      fill(88, 114, 158);
      rect(this.x + 3, this.y + 2, this.w - 6, 4, 2);
      fill(138, 158, 198);
    } else {
      fill(72, 92, 72);
      rect(this.x, this.y, this.w, this.h, 3);
      fill(102, 128, 98);
      rect(this.x + 3, this.y + 2, this.w - 6, 4, 2);
      fill(142, 158, 136);
    }
    ellipse(this.x + 7,          this.y + this.h / 2, 6, 6);
    ellipse(this.x + this.w - 7, this.y + this.h / 2, 6, 6);
    pop();
  };

  // Phase 1 (before player.update): advance oscillation and expose dx/dy for player carry
  this.updateOscillation = function () {
    this.moveDeltaX = 0;
    this.moveDeltaY = 0;
    if (!this.moving) return;

    let tick = (typeof simFrame !== 'undefined') ? simFrame : frameCount;
    if (this.moveDir === 'horizontal') {
      let oscX        = sin(tick * this.moveSpeed + this.movePhase) * this.moveRange;
      this.moveDeltaX = oscX - this.prevOscX;
      this.prevOscX   = oscX;
      this.x          = (this.baseWorldX - worldOffset) + oscX;
    } else if (this.moveDir === 'vertical') {
      let oscY        = sin(tick * this.moveSpeed + this.movePhase) * this.moveRange;
      this.moveDeltaY = oscY - this.prevOscY;
      this.prevOscY   = oscY;
      this.y          = this.baseY + oscY;
    }
  };

  // Phase 2 (after worldOffset has been updated with scrollSpeed): sync screen x
  this.applyScroll = function () {
    if (this.moving && this.moveDir === 'horizontal') {
      // World-space anchor: full x recomputed each frame so it never drifts
      this.x = (this.baseWorldX - worldOffset) + this.prevOscX;
    } else {
      this.x -= scrollSpeed;
    }
  };
}

// ──────────────────────────────────
//  Key Item
// ──────────────────────────────────
function KeyItem(x, y) {
  this.x         = x;
  this.y         = y;
  this.collected = false;

  this.update = function () {
    this.x -= scrollSpeed;
  };

  this.show = function () {
    if (this.collected) return;
    push();
    let bob = sin(frameCount * 0.07) * 5;
    translate(this.x, this.y + bob);
    // Golden glow halo
    noStroke();
    fill(255, 215, 0, 60 + sin(frameCount * 0.1) * 40);
    ellipse(0, 0, 44, 44);
    drawKeyShape();
    pop();
  };
}

// ──────────────────────────────────
//  Power Item  (torch | flash)
// ──────────────────────────────────
function PowerItem(x, y, type) {
  this.x         = x;
  this.y         = y;
  this.type      = type; // 'torch' | 'flash'
  this.collected = false;

  this.update = function () {
    this.x -= scrollSpeed;
  };

  this.show = function () {
    if (this.collected) return;
    push();
    let bob = sin(frameCount * 0.07) * 5;
    translate(this.x, this.y + bob);
    noStroke();

    if (this.type === 'torch') {
      let pulse = sin(frameCount * 0.12) * 0.5 + 0.5;
      fill(255, 110, 0, int(30 + pulse * 30));
      ellipse(0, 4, 46 + pulse * 6, 46 + pulse * 6);
      fill(255, 160, 0, int(50 + pulse * 30));
      ellipse(0, 4, 30, 30);
      drawTorchItem();
    } else {
      let pulse = sin(frameCount * 0.15) * 0.5 + 0.5;
      fill(200, 255, 100, int(30 + pulse * 30));
      ellipse(0, 0, 46 + pulse * 6, 46 + pulse * 6);
      fill(255, 240, 0, int(50 + pulse * 30));
      ellipse(0, 0, 30, 30);
      drawFlashItem();
    }
    pop();
  };
}

// ──────────────────────────────────
//  Exit Door
// ──────────────────────────────────
function ExitDoor(x, y) {
  this.x = x;
  this.y = y; // bottom of door = floor surface
  this.w = 64;
  this.h = 116;

  this.update = function () {
    this.x -= scrollSpeed;
  };

  this.show = function (hasKey, shakeTimer) {
    push();
    let shakeX = (shakeTimer > 0) ? sin(frameCount * 0.8) * 5 : 0;
    translate(this.x + shakeX, this.y);
    drawExitDoor(this.w, this.h, hasKey, shakeTimer);
    pop();
  };
}

// ──────────────────────────────────
//  Surprise Box
// ──────────────────────────────────
function SurpriseBox(x, y) {
  this.x         = x;
  this.y         = y;
  this.collected = false;

  this.update = function () {
    this.x -= scrollSpeed;
  };

  this.show = function () {
    if (this.collected) return;
    push();
    let bob   = sin(frameCount * 0.07) * 5;
    let pulse = sin(frameCount * 0.1) * 0.5 + 0.5;
    translate(this.x, this.y + bob);

    // Purple glow halo
    noStroke();
    fill(180, 80, 255, int(35 + pulse * 45));
    ellipse(0, 0, 50 + pulse * 8, 50 + pulse * 8);

    // Box body — amber/gold lab crate
    fill(220, 160, 30);
    stroke(110, 60, 0);
    strokeWeight(2);
    rect(-15, -15, 30, 30, 5);

    // Cross straps
    stroke(160, 100, 10);
    strokeWeight(1.5);
    line(-15, 0, 15, 0);
    line(0, -15, 0, 15);

    // Question mark
    noStroke();
    fill(255, 240, 200);
    textSize(18);
    textAlign(CENTER, CENTER);
    text('?', 0, 1);
    pop();
  };
}

// ──────────────────────────────────
//  Trigger Surprise Effect
// ──────────────────────────────────
function triggerSurpriseEffect() {
  const effects = [
    'mirror', 'upsidedown', 'extraheart', 'score2x',
    'bigplayer', 'superjump', 'darkness', 'beeswarm',
    'teleport', 'babymolerat'
  ];
  // Filter out lastSurpriseEffect to guarantee no consecutive duplicates
  let candidates = effects.filter(e => e !== lastSurpriseEffect);
  let chosen     = candidates[floor(random(candidates.length))];
  lastSurpriseEffect  = chosen;
  activeEffect        = chosen;
  effectAnnounceTimer = 240; // 4 s at 60 fps

  if (chosen === 'mirror') {
    mirrorControls = true;

  } else if (chosen === 'upsidedown') {
    upsideDown = true;

  } else if (chosen === 'extraheart') {
    bonusHeartsEarned = min(bonusHeartsEarned + 1, 4);
    lives = min(lives + 1, 7);

  } else if (chosen === 'score2x') {
    scoreMultiplier = 2;

  } else if (chosen === 'bigplayer') {
    bigPlayerActive = true;
    // Double dimensions and shift centre so player lands correctly on floor
    player.y -= player.h / 2; // compensate for extra half-height
    player.w  = 100;
    player.h  = 80;

  } else if (chosen === 'superjump') {
    superJumpActive = true;

  } else if (chosen === 'darkness') {
    darknessActive = true;
    darknessTimer  = 600; // 10 s

  } else if (chosen === 'beeswarm') {
    let speedMul = getEnemySpeedMul();
    if (!testMode && level >= 13 && typeof JungleSnake === 'function') {
      for (let i = 0; i < 4; i++) jungleSnakes.push(new JungleSnake(speedMul));
      beeSwarmWaveTimer = 240;
    } else {
      let flierType = (!testMode && (level === 5 || level === 6)) ? 'pigeon' : 'bee';
      for (let i = 0; i < 6; i++) bees.push(new Bee(speedMul, flierType));
      beeSwarmWaveTimer = 240; // second wave of 6 in 4 seconds
    }

  } else if (chosen === 'teleport') {
    // Auto-collect key so player is never stranded past it
    if (!hasKey) {
      hasKey            = true;
      keyItem.collected = true;
      spawnParticles(keyItem.x, keyItem.y, 'key', 18);
    }
    // Forward teleport — cap so we never skip past 2 500 px before the door
    let maxDist = max(0, currentExitDoorX - worldOffset - 2500);
    let td      = min(random(1500, 3000), maxDist);
    if (td > 100) {
      worldOffset += td;
      bgOffsetX   -= td; // keep background landmarks aligned with worldOffset
      // Shift all screen-space objects
      for (let p of platforms) {
        if (p.moving && p.moveDir === 'horizontal') {
          p.x = (p.baseWorldX - worldOffset) + p.prevOscX;
        } else {
          p.x -= td;
        }
      }
      for (let b of bees)          b.x -= td;
      for (let a of ants)          a.x -= td;
      for (let d of droppings)     d.x -= td;
      for (let sn of jungleSnakes) sn.x -= td;
      for (let ap of treeApes)     ap.x -= td;
      for (let co of coconuts)     co.x -= td;
      for (let c of coinItems)     c.x -= td;
      for (let ob of floorObstacles) ob.x -= td;
      for (let par of particles) par.x -= td;
      torchItem.x -= td;
      flashItem.x -= td;
      if (!keyItem.collected) keyItem.x -= td;
      if (surpriseBox && !surpriseBox.collected) surpriseBox.x -= td;
      exitDoor.x -= td;
      player.standingPlatform = null;
      player.invincibleTimer  = max(player.invincibleTimer, 60); // 1 s arrival grace
    }
    spawnParticles(player.x, player.y, 'flash', 30);

  } else if (chosen === 'babymolerat') {
    babyMoleRat = (babyMoleRat === true ? 1 : (babyMoleRat || 0)) + 1;
  }

  spawnParticles(surpriseBox.x, surpriseBox.y, 'surprise', 22);
}

// ──────────────────────────────────
//  Spider  (hangs on thread, always damages)
// ──────────────────────────────────
function Spider(platform, maxThreadLen, initState, initThreadLen) {
  this.platform   = platform;
  this.maxThread  = maxThreadLen;
  this.threadLen  = initThreadLen;
  this.state      = initState; // 'falling' | 'climbing' | 'pause'
  this.pauseTimer = 0;
  this.velY       = (initState === 'falling') ? 0.5 : 0;
  this.w          = 28;
  this.h          = 24;
  this.x          = 0;
  this.y          = 0;
  this.dead       = false;     // true once killed by torch

  this.update = function () {
    if (this.dead) return;
    // x always follows the platform centre (scrolls automatically)
    this.x = this.platform.x + this.platform.w / 2;

    // Difficulty-aware, gently level-scaled tempo
    let spdMul       = getEnemySpeedMul();
    let maxFallSpeed = constrain(5 * spdMul, 3.2, 9.5);
    let climbSpeed   = constrain(1.2 * spdMul, 0.8, 2.8);
    let pauseFrames  = constrain(int(45 / spdMul), 18, 65);

    // ── State machine ──────────────────────────────────────────────────
    if (this.state === 'pause') {
      this.pauseTimer--;
      if (this.pauseTimer <= 0) {
        this.state = 'falling';
        this.velY  = 0;
      }

    } else if (this.state === 'falling') {
      this.velY      += 0.35;                     // accelerate downward
      this.velY       = min(this.velY, maxFallSpeed);
      this.threadLen += this.velY;
      if (this.threadLen >= this.maxThread) {
        this.threadLen = this.maxThread;
        this.velY      = 0;
        this.state     = 'climbing';
      }

    } else if (this.state === 'climbing') {
      this.threadLen -= climbSpeed;
      if (this.threadLen <= 0) {
        this.threadLen  = 0;
        this.state      = 'pause';
        this.pauseTimer = pauseFrames;
      }
    }

    // Body centre = platform bottom + thread length
    this.y = this.platform.y + this.platform.h + this.threadLen;
  };

  this.show = function () {
    if (this.dead) return;
    if (this.x < -80 || this.x > width + 80) return; // cull off-screen spiders
    let threadTopY = this.platform.y + this.platform.h;
    let bodyTopY   = this.y - this.h / 2;

    // Silk thread
    if (bodyTopY > threadTopY) {
      stroke(195, 195, 210, 210);
      strokeWeight(1.4);
      line(this.x, threadTopY, this.x, bodyTopY);
      noStroke();
    }

    // Spider body
    push();
    translate(this.x, this.y);
    let theme = (typeof getActiveTheme === 'function') ? getActiveTheme() : null;
    if (theme && theme.darkBiome && typeof drawEnemyContrastHalo === 'function') {
      drawEnemyContrastHalo(this.w, this.h, true);
    }
    drawSpider(this.w, this.h);
    pop();
  };
}

// ──────────────────────────────────
//  Floor Obstacle (Solid Hurdle | Floor Hazard)
// ──────────────────────────────────
function FloorObstacle(worldX, kind, type, w, h, phase, variant) {
  this.x       = worldX; // screen-space centre x
  this.y       = FLOOR_Y;
  this.kind    = kind;   // 'hurdle' | 'hazard'
  this.type    = type;   // 'lab_equipment' | 'bio_drums' | 'duct_filter' | 'pipe_manifold' | 'acid_spill' | 'spark_cable' | 'floor_fan' | 'steam_vent'
  this.w       = w;
  this.h       = h;
  this.phase   = phase   || 0;
  this.variant = variant || 0;

  this.update = function () {
    this.x -= scrollSpeed;
  };

  this.show = function () {
    if (this.x + this.w < -120 || this.x - this.w > width + 120) return;
    if (typeof drawFloorObstacle === 'function') {
      drawFloorObstacle(this.type, this.x, this.y, this.w, this.h, this.phase, this.variant);
    }
  };

  this.isHazardActive = function () {
    if (this.kind !== 'hazard') return false;
    if (this.type === 'steam_vent' || this.type === 'manhole_steam') {
      let tick = (typeof simFrame !== 'undefined') ? simFrame : frameCount;
      let cyc  = (tick + Math.floor(this.phase * 60)) % 180;
      return cyc >= 125; // active only during vertical steam blast
    }
    return true;
  };

  this.checkHazardCollision = function (pl) {
    if (!this.isHazardActive()) return false;
    if (pl.invincibleTimer > 0 || pl.torchTimer > 0) return false;

    let hx1, hx2, hy1, hy2;
    if (this.type === 'steam_vent' || this.type === 'manhole_steam') {
      // Narrow tall vertical jet hitbox matching the steam plume
      let halfW = this.w * 0.34;
      hx1 = this.x - halfW;
      hx2 = this.x + halfW;
      hy1 = this.y - 15 - 82;
      hy2 = this.y - 10;
    } else {
      // Generous fair hitbox slightly inset horizontally from visual edges
      let halfW = max(12, this.w / 2 - 7);
      hx1 = this.x - halfW;
      hx2 = this.x + halfW;
      hy1 = this.y - max(14, this.h);
      hy2 = this.y;
    }

    let px1 = pl.x - pl.w / 2 + 5;
    let px2 = pl.x + pl.w / 2 - 5;
    let py1 = pl.y - pl.h / 2 + 4;
    let py2 = pl.y + pl.h / 2;

    return px2 > hx1 && px1 < hx2 && py2 > hy1 && py1 < hy2;
  };
}

// ── Platform Reachability & Vertical Tier Analysis ────────────────────────
// Computes exact physics-verified reachability from FLOOR_Y (jump apex = 225 px,
// run speed = 5 px/frame -> max horizontal jump gap ~285 px at equal height).
// Tags every platform with:
//   p.reachable   (bool)   – reachable via floor or stepping-stone chain
//   p.tier        (string) – 'low' (y >= 380) | 'mid' (300..379) | 'high' (y < 300)
//   p.climbTarget (Platform|null) – next higher reachable platform to jump to
function analyzePlatformLayout() {
  if (!platforms || platforms.length === 0) return;

  for (let p of platforms) {
    p.reachable   = false;
    p.climbTarget = null;
    p.tier        = (p.y < 300) ? 'high' : (p.y < 380 ? 'mid' : 'low');
  }

  // Seed: platforms directly reachable in one jump from the floor
  let queue = [];
  for (let p of platforms) {
    let lowestY = p.baseY + (p.moving && p.moveDir === 'vertical' ? p.moveRange : 0);
    if (FLOOR_Y - lowestY <= 218) {
      p.reachable = true;
      queue.push(p);
    }
  }

  // BFS multi-hop reachability across stepping stones & moving platforms
  let head = 0;
  while (head < queue.length) {
    let a   = queue[head++];
    let ax1 = a.baseWorldX - (a.moving && a.moveDir === 'horizontal' ? a.moveRange : 0);
    let ax2 = a.baseWorldX + a.w + (a.moving && a.moveDir === 'horizontal' ? a.moveRange : 0);
    let ay  = a.baseY - (a.moving && a.moveDir === 'vertical' ? a.moveRange : 0);

    for (let b of platforms) {
      if (b === a) continue;
      let bx1 = b.baseWorldX - (b.moving && b.moveDir === 'horizontal' ? b.moveRange : 0);
      let bx2 = b.baseWorldX + b.w + (b.moving && b.moveDir === 'horizontal' ? b.moveRange : 0);
      let by  = b.baseY + (b.moving && b.moveDir === 'vertical' ? b.moveRange : 0);

      let dy = ay - by; // positive = climbing up from a to b
      if (dy > 216) continue;
      let maxH = (dy > 0) ? Math.floor(20 * Math.sqrt(Math.max(0, 222 - dy))) : 295;
      let hGap = Math.max(0, bx1 - ax2, ax1 - bx2);
      if (hGap <= maxH) {
        if (!b.reachable) {
          b.reachable = true;
          queue.push(b);
        }
        // Track upward stepping-stone links (forward to the right) for breadcrumb coin arcs!
        if (b.baseWorldX > a.baseWorldX + 40 && b.baseY < a.baseY - 32 && hGap >= 50 && hGap <= maxH - 12) {
          if (!a.climbTarget || b.baseY < a.climbTarget.baseY) {
            a.climbTarget = b;
          }
        }
      }
    }
  }
}

// ── Deterministic, fair floor-obstacle placement with High/Low-Road Synergy ─
// Best-practice platformer pacing:
//   - Clear intro (x < 720) & exit/boss runway (x > exitDoorX - 740)
//   - Introduce -> Develop: first encounter is always a safe solid hurdle
//   - High Road / Low Road: hazards prefer sitting beneath safe overhead platform
//     bridges so players are rewarded for climbing upper routes to bypass them!
//   - Tactical Hurdles: solid hurdles double as +48 px stepping stones near high
//     platform approaches while never cramping low ceilings.
//   - Scales cleanly across the entire level length (never stops halfway).
function generateFloorObstacles(theme) {
  if (!theme) return [];

  const rng       = mulberry32(1000 + theme.levelNum * 97 + currentLevelLength);
  const obstacles = [];
  const startX    = 740;
  const endX      = currentExitDoorX - 740;
  const maxObs    = constrain(Math.floor((endX - startX) / 620), 10, 20);
  const spiderXs  = spiders.map(s => s.platform.baseWorldX + s.platform.w / 2);

  function isSafeSpot(candX, wantKind) {
    if (candX < startX || candX >= endX) return false;

    // Spider clearance: wider buffer for hazards than hurdles
    let spMinDist = (wantKind === 'hazard') ? 210 : 125;
    if (spiderXs.some(sx => Math.abs(candX - sx) < spMinDist)) return false;

    // Never place a floor hazard directly inside a descending platform's drop-off landing zone
    // (10..115 px right of a high/mid platform edge) without overhead shelter
    if (wantKind === 'hazard') {
      let underLowPlat = platforms.some(p =>
        p.baseY > FLOOR_Y - 172 && candX > p.baseWorldX - 55 && candX < p.baseWorldX + p.w + 55
      );
      if (underLowPlat) return false;
    }

    // Solid hurdle clearance: keep jump clearance under low platform ceilings generous
    if (wantKind === 'hurdle') {
      let crampedCeiling = platforms.some(p =>
        p.baseY > FLOOR_Y - 158 && candX > p.baseWorldX - 36 && candX < p.baseWorldX + p.w + 36
      );
      if (crampedCeiling) return false;
    }

    return true;
  }

  // Score candidate X to encourage High-Road / Low-Road interplay
  function scoreSpot(candX, wantKind) {
    let s = 0;
    if (wantKind === 'hazard') {
      // Bonus: sits directly underneath a safe overhead mid/high platform bridge!
      let underBridge = platforms.some(p =>
        p.baseY <= FLOOR_Y - 175 && p.baseY >= 140 &&
        candX >= p.baseWorldX + 10 && candX <= p.baseWorldX + p.w - 10
      );
      if (underBridge) s += 30;
      // Bonus: sits beneath a horizontal moving bridge
      let underMover = platforms.some(p =>
        p.moving && p.moveDir === 'horizontal' &&
        Math.abs(candX - (p.baseWorldX + p.w / 2)) < p.moveRange + 40
      );
      if (underMover) s += 25;
    } else {
      // Bonus for solid hurdles: placed 85..185 px before a mid/high platform entry
      // so jumping onto the hurdle acts as a clever stepping stone upward!
      let aidsClimb = platforms.some(p =>
        !p.moving && p.baseY <= FLOOR_Y - 175 && p.baseY >= FLOOR_Y - 265 &&
        (p.baseWorldX - candX) >= 70 && (p.baseWorldX - candX) <= 185
      );
      if (aidsClimb) s += 28;
    }
    return s;
  }

  let cursorX   = startX;
  let count     = 0;
  let lastKind  = '';
  let hurdleIdx = 0;

  while (cursorX < endX && obstacles.length < maxObs) {
    // 1st = safe hurdle, 2nd = first hazard, then balanced mix (never two hazards back-to-back)
    let wantKind;
    if (count === 0) {
      wantKind = 'hurdle';
    } else if (count === 1) {
      wantKind = 'hazard';
    } else if (lastKind === 'hazard') {
      wantKind = 'hurdle';
    } else {
      wantKind = (rng() < 0.48) ? 'hazard' : 'hurdle';
    }

    // Evaluate candidate spots in [cursorX - 60, cursorX + 240] and pick best synergistic safe spot
    let bestX     = null;
    let bestScore = -999;
    let minCandX  = (obstacles.length > 0) ? (obstacles[obstacles.length - 1].x + 360) : startX;
    for (let shift = -40; shift <= 240; shift += 35) {
      let candX = cursorX + shift;
      if (candX < minCandX || candX >= endX) continue;
      if (!isSafeSpot(candX, wantKind)) continue;
      let sc = scoreSpot(candX, wantKind) - Math.abs(shift) * 0.04;
      if (sc > bestScore) {
        bestScore = sc;
        bestX     = candX;
      }
    }

    if (bestX !== null) {
      if (wantKind === 'hurdle') {
        let sz = theme.hurdleSize;
        obstacles.push(new FloorObstacle(
          bestX, 'hurdle', theme.hurdleType, sz.w, sz.h, rng() * 3, hurdleIdx++
        ));
      } else {
        let sz = theme.hazardSize;
        obstacles.push(new FloorObstacle(
          bestX, 'hazard', theme.hazardType, sz.w, sz.h, rng() * 3, 0
        ));
      }
      lastKind = wantKind;
      count++;
      // Tension-release pacing: breathing stretch every 3rd obstacle
      let isBreath = (count % 3 === 0);
      let step = isBreath
        ? Math.floor(780 + rng() * 220)
        : Math.floor(520 + rng() * 170);
      cursorX = bestX + step;
    } else {
      cursorX += 260;
    }
  }

  return obstacles;
}

// ══════════════════════════════════
//  PARTICLES
// ══════════════════════════════════

function Particle(x, y, type) {
  this.x       = x;
  this.y       = y;
  this.velX    = random(-4, 4);
  this.velY    = random(-6, -0.5);
  this.life    = 45;
  this.maxLife = 45;

  if (type === 'bee') {
    // Yellow-orange burst
    this.r = 255; this.g = int(random(185, 215)); this.b = 0;
    this.size = random(5, 10);
  } else if (type === 'damage') {
    // Red burst
    this.r = int(random(210, 255)); this.g = int(random(15, 55)); this.b = int(random(15, 55));
    this.size = random(5, 13);
  } else if (type === 'torch') {
    // Fire burst: orange-red, fast upward
    this.r       = int(random(220, 255));
    this.g       = int(random(60, 160));
    this.b       = 0;
    this.size    = random(4, 10);
    this.velY    = random(-5, -1);
    this.life    = int(random(20, 36));
    this.maxLife = this.life;
  } else if (type === 'flash') {
    // Electric burst: yellow-cyan
    this.r       = int(random(180, 255));
    this.g       = int(random(220, 255));
    this.b       = int(random(100, 200));
    this.size    = random(3, 9);
    this.life    = 30;
    this.maxLife = 30;
  } else if (type === 'surprise') {
    // Purple/pink burst for surprise box pickup
    this.r       = int(random(180, 255));
    this.g       = int(random(40,  120));
    this.b       = int(random(200, 255));
    this.size    = random(5, 13);
    this.velX    = random(-5, 5);
    this.velY    = random(-7, -1);
    this.life    = 50;
    this.maxLife = 50;
  } else if (type === 'baby') {
    // Soft pink puff when baby absorbs a hit
    this.r       = 255;
    this.g       = int(random(160, 210));
    this.b       = int(random(160, 220));
    this.size    = random(4, 10);
    this.velX    = random(-3, 3);
    this.velY    = random(-5, -1);
    this.life    = 40;
    this.maxLife = 40;
  } else if (type === 'dropping') {
    // Tiny white/olive splat puffs when bird dropping hits the ground
    this.r       = 235;
    this.g       = 240;
    this.b       = 225;
    this.size    = random(3, 6);
    this.velX    = random(-2.5, 2.5);
    this.velY    = random(-3, -0.8);
    this.life    = 18;
    this.maxLife = 18;
  } else if (type === 'coin') {
    // Crisp golden sparkle burst
    this.r       = 255;
    this.g       = int(random(205, 245));
    this.b       = int(random(20, 90));
    this.size    = random(4, 8);
    this.velX    = random(-3.5, 3.5);
    this.velY    = random(-5.5, -1);
    this.life    = 28;
    this.maxLife = 28;
  } else if (type === 'jetpack') {
    // Thruster flame + puff downward
    let hot      = random() < 0.65;
    this.r       = hot ? 255 : 210;
    this.g       = hot ? int(random(110, 220)) : 215;
    this.b       = hot ? 25 : 225;
    this.size    = random(5, 10);
    this.velX    = random(-1.4, 1.4);
    this.velY    = random(1.8, 4.5);
    this.life    = 18;
    this.maxLife = 18;
  } else if (type === 'cyber') {
    // Electric cyan / magenta neon afterimage
    let cyan     = random() < 0.55;
    this.r       = cyan ? 0 : 255;
    this.g       = cyan ? 245 : 42;
    this.b       = cyan ? 212 : 133;
    this.size    = random(4, 8);
    this.velX    = random(-1.2, 1.2);
    this.velY    = random(-1.8, 0.5);
    this.life    = 22;
    this.maxLife = 22;
  } else if (type === 'albino') {
    // Trailing white/pink pixel sparkle
    let pink     = random() < 0.4;
    this.r       = 255;
    this.g       = pink ? 170 : 255;
    this.b       = pink ? 200 : 255;
    this.size    = random(3.5, 7);
    this.velX    = random(-1.2, 1.2);
    this.velY    = random(-2.2, 0.2);
    this.life    = 24;
    this.maxLife = 24;
  } else if (type === 'hedgehog') {
    // Spiky tan/gold impact burst
    this.r       = int(random(205, 245));
    this.g       = int(random(150, 195));
    this.b       = int(random(60, 110));
    this.size    = random(5, 9);
    this.velX    = random(-4.5, 4.5);
    this.velY    = random(-5.5, -1);
    this.life    = 30;
    this.maxLife = 30;
  } else { // 'key'
    // Gold sparkle
    this.r = 255; this.g = int(random(195, 225)); this.b = int(random(0, 60));
    this.size = random(4, 9);
    this.life = 60; this.maxLife = 60;
  }

  this.update = function () {
    this.x    += this.velX - scrollSpeed; // follow world scroll
    this.y    += this.velY;
    this.velY += 0.18;  // gravity
    this.velX *= 0.96;  // horizontal drag
    this.life--;
  };

  this.show = function () {
    let a = map(this.life, 0, this.maxLife, 0, 220);
    let s = max(map(this.life, this.maxLife * 0.3, this.maxLife, 0, this.size), 0);
    fill(this.r, this.g, this.b, a);
    noStroke();
    ellipse(this.x, this.y, s, s);
  };

  this.isDead = function () { return this.life <= 0; };
}

function spawnParticles(x, y, type, count) {
  let cap = (typeof MAX_PARTICLES !== 'undefined') ? MAX_PARTICLES : 120;
  for (let i = 0; i < count; i++) {
    if (particles.length >= cap) particles.shift();
    particles.push(new Particle(x, y, type));
  }
}

// ──────────────────────────────────
//  Collectible Coin (CoinItem) & Procedural Spawner
// ──────────────────────────────────
function CoinItem(x, y) {
  this.x         = x;
  this.y         = y;
  this.collected = false;
  this.phase     = random(TWO_PI);

  this.update = function () {
    this.x -= scrollSpeed;
  };

  this.show = function () {
    if (this.collected) return;
    if (this.x < -40 || this.x > width + 40) return;
    push();
    let bob = sin(frameCount * 0.08 + this.phase) * 4;
    translate(this.x, this.y + bob);
    // Golden radial glow halo
    noStroke();
    fill(255, 215, 30, 42 + sin(frameCount * 0.11 + this.phase) * 24);
    ellipse(0, 0, 34, 34);
    if (typeof drawCoinShape === 'function') {
      drawCoinShape(frameCount * 0.07 + this.phase);
    } else {
      fill(255, 214, 42);
      ellipse(0, 0, 20, 20);
    }
    pop();
  };
}

function generateLevelCoins() {
  const list   = [];
  const rng    = mulberry32(5000 + level * 131 + currentLevelLength);
  const maxC   = constrain(Math.floor(currentLevelLength / 285), 34, 46);
  const qCap   = Math.ceil(maxC / 4) + 2; // prevents front-loading all coins in Q1/Q2
  const qCount = [0, 0, 0, 0];
  const spanX  = max(1, currentExitDoorX - 750);

  const avoid = [];
  if (keyItem)     avoid.push({ x: keyItem.x,     y: keyItem.y     });
  if (torchItem)   avoid.push({ x: torchItem.x,   y: torchItem.y   });
  if (flashItem)   avoid.push({ x: flashItem.x,   y: flashItem.y   });
  if (surpriseBox) avoid.push({ x: surpriseBox.x, y: surpriseBox.y });

  function getQuarter(cx) {
    return constrain(Math.floor(((cx - 300) / spanX) * 4), 0, 3);
  }

  function canPlace(cx, cy, ignoreQCap) {
    if (cx < 320 || cx > currentExitDoorX - 520) return false;
    if (cy < 78 || cy > FLOOR_Y - 28) return false;
    let qi = getQuarter(cx);
    if (!ignoreQCap && qCount[qi] >= qCap) return false;

    // Keep clean distance from special pickups (Key, Torch, Flash, Surprise Box)
    for (let av of avoid) {
      if (Math.hypot(cx - av.x, cy - av.y) < 54) return false;
    }
    // Never place a coin clipping inside any static platform beam
    for (let p of platforms) {
      if (!p.moving &&
          cx >= p.baseWorldX - 10 && cx <= p.baseWorldX + p.w + 10 &&
          cy >= p.baseY - 12 && cy <= p.baseY + p.h + 12) {
        return false;
      }
    }
    // Never place a low coin inside a floor hazard's danger zone
    for (let ob of floorObstacles) {
      if (ob.kind === 'hazard' && Math.abs(cx - ob.x) < ob.w / 2 + 18 && cy > FLOOR_Y - 96) {
        return false;
      }
    }
    // Minimum spacing between coins so arcs look crisp and readable
    for (let c of list) {
      if (Math.hypot(cx - c.x, cy - c.y) < 30) return false;
    }
    return true;
  }

  function addCoin(cx, cy, ignoreQCap) {
    if (list.length >= maxC) return false;
    if (!canPlace(cx, cy, ignoreQCap)) return false;
    list.push(new CoinItem(cx, cy));
    qCount[getQuarter(cx)]++;
    return true;
  }

  // Helper: spread candidates evenly across X instead of always front-loading from index 0
  function pickEvenly(arr, targetCount) {
    if (arr.length <= targetCount) return arr.slice();
    let out = [];
    for (let i = 0; i < targetCount; i++) {
      let idx = Math.floor((i + 0.5) * arr.length / targetCount);
      out.push(arr[idx]);
    }
    return out;
  }

  // ── 1. Moving-Platform Guides (vertical elevators & horizontal sky bridges) ─
  for (let p of platforms) {
    if (list.length >= maxC) break;
    if (!p.moving) continue;
    let cx = p.baseWorldX + p.w / 2;
    let cy = p.baseY - 34;
    if (p.moveDir === 'horizontal') {
      // Sweeping bridge arc inviting the player to ride across
      addCoin(cx - p.moveRange * 0.65, cy + 4);
      addCoin(cx,                      cy - 14);
      addCoin(cx + p.moveRange * 0.65, cy + 4);
    } else {
      // Vertical elevator column guiding upward toward upper floors
      let topY = p.baseY - p.moveRange - 34;
      addCoin(cx, topY + 52);
      addCoin(cx, topY + 22);
      addCoin(cx, topY - 8);
    }
  }

  // ── 2. Reachable Upper-Floor Sky Ribbons (tier === 'high', y < 300) ───────
  // Primary reward magnet pulling players off the floor onto upper routes!
  const highPlats = platforms
    .filter(p => !p.moving && p.reachable && p.tier === 'high' && p.baseWorldX > 360 && p.baseWorldX < currentExitDoorX - 540)
    .sort((a, b) => a.baseWorldX - b.baseWorldX);

  const chosenHigh = pickEvenly(highPlats, Math.min(highPlats.length, 5));
  for (let p of chosenHigh) {
    if (list.length >= maxC) break;
    let n = (p.w >= 115) ? 4 : 3;
    for (let k = 0; k < n && list.length < maxC; k++) {
      let frac = (n === 1) ? 0.5 : (k / (n - 1));
      let cx   = p.baseWorldX + 12 + frac * (p.w - 24);
      let arc  = Math.sin(frac * Math.PI) * 20;
      addCoin(cx, p.baseY - 30 - arc);
    }
  }

  // ── 3. Parabolic Jump-Arc Breadcrumbs (lower platform -> higher platform) ─
  // Draws curved 3-coin jump arcs guiding the eye UP to the upper floors!
  const climbers = platforms
    .filter(p => !p.moving && p.reachable && p.climbTarget && p.climbTarget.baseY < p.baseY - 35)
    .sort((a, b) => a.baseWorldX - b.baseWorldX);

  const chosenClimbs = pickEvenly(climbers, Math.min(climbers.length, 4));
  for (let a of chosenClimbs) {
    if (list.length >= maxC) break;
    let b  = a.climbTarget;
    let x1 = a.baseWorldX + a.w - 6;
    let y1 = a.baseY - 30;
    let x2 = b.baseWorldX + 12;
    let y2 = b.baseY - 30;
    if (x2 - x1 < 75 || x2 - x1 > 290) continue;
    let apexY = Math.min(y1, y2) - 34;
    addCoin(lerp(x1, x2, 0.28), lerp(y1, apexY, 0.78));
    addCoin(lerp(x1, x2, 0.54), apexY);
    addCoin(lerp(x1, x2, 0.80), lerp(apexY, y2, 0.55));
  }

  // ── 4. High-Road Bridge & Spider Risk Rewards ─────────────────────────────
  // Reward platforms that bridge safely over a floor hazard or host a spider
  const midBridges = platforms
    .filter(p => !p.moving && p.reachable && p.tier === 'mid' && p.baseWorldX > 420 && p.baseWorldX < currentExitDoorX - 540)
    .sort((a, b) => a.baseWorldX - b.baseWorldX);

  const hazardBridges = midBridges.filter(p =>
    floorObstacles.some(ob => ob.kind === 'hazard' && ob.x >= p.baseWorldX - 30 && ob.x <= p.baseWorldX + p.w + 30)
  );
  for (let p of pickEvenly(hazardBridges, 3)) {
    if (list.length >= maxC) break;
    let cx = p.baseWorldX + p.w / 2;
    addCoin(cx - 32, p.baseY - 28);
    addCoin(cx,      p.baseY - 40);
    addCoin(cx + 32, p.baseY - 28);
  }

  for (let s of spiders) {
    if (list.length >= maxC) break;
    let sx = s.platform.baseWorldX + s.platform.w / 2;
    addCoin(sx - 22, s.platform.baseY - 32);
    addCoin(sx + 22, s.platform.baseY - 32);
  }

  // ── 5. Selective Low-Road Hurdle Arcs (spread evenly, capped so high road pays more) ─
  const hurdles = floorObstacles.filter(ob => ob.kind === 'hurdle');
  for (let ob of pickEvenly(hurdles, 3)) {
    if (list.length >= maxC) break;
    let apexY = FLOOR_Y - ob.h - 68;
    addCoin(ob.x - 40, apexY + 20);
    addCoin(ob.x,      apexY);
    addCoin(ob.x + 40, apexY + 20);
  }

  // ── 6. Quarter-Balancing Fill Pass (ensures back half / Q3 & Q4 never feel bare) ─
  const fillPlats = platforms
    .filter(p => !p.moving && p.reachable && p.baseWorldX > 400 && p.baseWorldX < currentExitDoorX - 540)
    .sort((a, b) => {
      // Prioritize quarters that currently have the fewest coins, and prefer mid/high tiers
      let qa = qCount[getQuarter(a.baseWorldX)];
      let qb = qCount[getQuarter(b.baseWorldX)];
      if (qa !== qb) return qa - qb;
      return a.baseY - b.baseY;
    });

  for (let p of fillPlats) {
    if (list.length >= maxC) break;
    if (rng() > 0.85 && list.length > maxC - 6) continue;
    let cx = p.baseWorldX + p.w / 2;
    addCoin(cx - 28, p.baseY - 30, true);
    addCoin(cx,      p.baseY - 42, true);
    addCoin(cx + 28, p.baseY - 30, true);
  }

  return list;
}

// ──────────────────────────────────
//  Floating Text Popups ("+1", "2x COMBO! +150", "JETPACK DAMAGED!")
// ──────────────────────────────────
function FloatingText(x, y, label, col, size) {
  this.x       = x;
  this.y       = y;
  this.label   = label;
  this.col     = col  || [255, 230, 80];
  this.size    = size || 16;
  this.life    = 52;
  this.maxLife = 52;

  this.update = function () {
    this.x -= scrollSpeed;
    this.y -= 1.25;
    this.life--;
  };

  this.show = function () {
    let a = constrain(map(this.life, 0, 18, 0, 255), 0, 255);
    push();
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(this.size);
    fill(0, 0, 0, a * 0.72);
    text(this.label, this.x + 1.5, this.y + 1.5);
    fill(this.col[0], this.col[1], this.col[2], a);
    text(this.label, this.x, this.y);
    textStyle(NORMAL);
    pop();
  };

  this.isDead = function () { return this.life <= 0; };
}

function spawnFloatingText(x, y, label, col, size) {
  if (floatingTexts.length >= 24) floatingTexts.shift();
  floatingTexts.push(new FloatingText(x, y, label, col, size));
}
