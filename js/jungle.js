// Super Mole Rat – Lab Escape
// Level 13: Psychedelic Jungle (Classic Side-Scrolling Platformer Mode)
// Includes:
//   - JungleSFX: Procedural Web Audio sound effects (snake hiss/bite, ape whoop/throw,
//     coconut bounce/crack, giant snake tail-stomp, phase craze roar & defeat fanfare)
//   - Psychedelic Jungle 3-layer parallax background, glowing vine/mushroom platforms,
//     carved neon totem hurdles & bioluminescent flytrap/spore floor hazards
//   - JungleSnake: slithers along the floor, coils briefly, and bites once quickly forward!
//   - TreeApe + ThrownCoconut: apes perched in the upper canopy hurling coconuts in arcs!
//   - GiantSnakeBoss: huge 5-heart undulating psychedelic serpent — jump on her glowing
//     rattling tail to hurt her; gets faster, wilder, hoppier & crazier with every hit!

// ══════════════════════════════════════════════════════════════════
//  1. PROCEDURAL WEB AUDIO SOUND EFFECTS (JungleSFX)
// ══════════════════════════════════════════════════════════════════
const JungleSFX = (function () {
  let ctx = null;
  let noiseBuf = null;

  function _init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return true;
  }

  return {
    unlock() { _init(); },

    coinPickup() {
      if (!_init()) return;
      const t = ctx.currentTime;
      // Classic bright two-tone retro coin chime (B5 -> E6)
      const notes = [[987.77, 0.0, 0.065], [1318.51, 0.06, 0.16]];
      for (let [freq, off, dur] of notes) {
        const osc = ctx.createOscillator();
        const g   = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + off);
        g.gain.setValueAtTime(0.14, t + off);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + dur);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t + off); osc.stop(t + off + dur + 0.01);
      }
    },

    snakeHissBite() {
      if (!_init()) return;
      const t = ctx.currentTime;
      // Sharp sibilant hiss
      const ns = ctx.createBufferSource();
      ns.buffer = noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(3800, t);
      flt.Q.value = 3.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      ns.connect(flt); flt.connect(g); g.connect(ctx.destination);
      ns.start(t); ns.stop(t + 0.15);

      // Quick fang-snap pitch drop
      const osc = ctx.createOscillator();
      const og  = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t + 0.04);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.15);
      og.gain.setValueAtTime(0.12, t + 0.04);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(og); og.connect(ctx.destination);
      osc.start(t + 0.04); osc.stop(t + 0.17);
    },

    apeThrow() {
      if (!_init()) return;
      const t = ctx.currentTime;
      // Playful two-note monkey "oo-ah!" + throw whoosh
      const notes = [[340, 480, 0.0, 0.08], [440, 660, 0.09, 0.11]];
      for (let [f0, f1, off, dur] of notes) {
        const osc = ctx.createOscillator();
        const g   = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f0, t + off);
        osc.frequency.exponentialRampToValueAtTime(f1, t + off + dur);
        g.gain.setValueAtTime(0.13, t + off);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + dur + 0.02);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t + off); osc.stop(t + off + dur + 0.03);
      }
    },

    coconutBonk() {
      if (!_init()) return;
      const t = ctx.currentTime;
      // Hollow woody "tok" percussion
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, t);
      osc.frequency.exponentialRampToValueAtTime(135, t + 0.075);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.09);
    },

    tailStomp(rageLevel) {
      if (!_init()) return;
      const t = ctx.currentTime;
      // Juicy psychedelic spring-zap + angry serpent screech
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(220 + rageLevel * 45, t);
      osc.frequency.exponentialRampToValueAtTime(880 + rageLevel * 90, t + 0.18);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.23);

      // Angry FM-like warble
      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(620 + rageLevel * 60, t + 0.1);
      o2.frequency.linearRampToValueAtTime(260, t + 0.36);
      g2.gain.setValueAtTime(0.13, t + 0.1);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      o2.connect(g2); g2.connect(ctx.destination);
      o2.start(t + 0.1); o2.stop(t + 0.39);
    },

    bossDefeat() {
      if (!_init()) return;
      const t = ctx.currentTime;
      const arp = [330, 415, 494, 659, 830, 988, 1318];
      arp.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g   = ctx.createGain();
        osc.type = (i % 2 === 0) ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + i * 0.075);
        g.gain.setValueAtTime(0.15, t + i * 0.075);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.075 + 0.28);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t + i * 0.075);
        osc.stop(t + i * 0.075 + 0.30);
      });
    },

    // ── Level 9 Cathedral Riddles, Beast & Limbo Hazards SFX ──────────────
    leverClunk(pos) {
      if (!_init()) return;
      const t = ctx.currentTime;
      const base = [190, 150, 118][pos || 0] || 150;
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base * 1.4, t);
      osc.frequency.exponentialRampToValueAtTime(base, t + 0.09);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.12);
    },

    gateRumble() {
      if (!_init()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(72, t);
      osc.frequency.linearRampToValueAtTime(48, t + 0.45);
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(240, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(flt); flt.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.50);
    },

    organNote(freq) {
      if (!_init()) return;
      const t = ctx.currentTime;
      // Rich cathedral pipe-organ chordlet (fundamental + octave + twelfth)
      [[1.0, 'triangle', 0.16], [2.0, 'sine', 0.09], [3.0, 'sine', 0.04]].forEach(([mul, type, vol]) => {
        const osc = ctx.createOscillator();
        const g   = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mul, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.57);
      });
    },

    organTriumph() {
      if (!_init()) return;
      const t = ctx.currentTime;
      [261.63, 329.63, 392.00, 523.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g   = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + i * 0.09);
        g.gain.setValueAtTime(0.15, t + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.55);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t + i * 0.09); osc.stop(t + i * 0.09 + 0.58);
      });
    },

    organDissonance() {
      if (!_init()) return;
      const t = ctx.currentTime;
      [185.0, 196.0].forEach(freq => {
        const osc = ctx.createOscillator();
        const g   = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.linearRampToValueAtTime(freq * 0.88, t + 0.32);
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(520, t);
        g.gain.setValueAtTime(0.10, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(flt); flt.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.37);
      });
    },

    beastRoar(intensity) {
      if (!_init()) return;
      const mul = intensity || 1.0;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(115 * mul, t);
      osc.frequency.exponentialRampToValueAtTime(46, t + 0.36);
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(480, t);
      g.gain.setValueAtTime(min(0.20, 0.14 * mul), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(flt); flt.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.40);
    },

    jawSnap() {
      if (!_init()) return;
      const t = ctx.currentTime;
      const ns = ctx.createBufferSource();
      ns.buffer = noiseBuf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1900, t);
      flt.Q.value = 2.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      ns.connect(flt); flt.connect(g); g.connect(ctx.destination);
      ns.start(t); ns.stop(t + 0.09);
    },

    leechSquelch() {
      if (!_init()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g   = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.14);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.17);
    }
  };
})();

// ══════════════════════════════════════════════════════════════════
//  2. PSYCHEDELIC JUNGLE THEME REGISTRATION & ARTWORK
// ══════════════════════════════════════════════════════════════════
if (typeof LEVEL_THEMES !== 'undefined') {
  LEVEL_THEMES.jungle13 = {
    id:          'jungle13',
    levelNum:    13,
    name:        'Psychedelic Jungle',
    subtitle:    'Bioluminescent Canopy · Act IV',
    darkBiome:   true,
    hurdleType:  'jungle_totem',
    hurdleSize:  { w: 80, h: 68 },
    hazardType:  'psy_spores',
    hazardSize:  { w: 74, h: 18 },
    hurdleLabel: 'Neon Jungle Totem Stump (Solid Hurdle)',
    hazardLabel: 'Psychedelic Venus-Spore Patch (Hazard)'
  };
}

// Fast smooth HSV-like rainbow RGB helper (h in 0..1)
function _psyRGB(h, sat, val) {
  h = ((h % 1) + 1) % 1;
  let i = Math.floor(h * 6);
  let f = h * 6 - i;
  let p = val * (1 - sat);
  let q = val * (1 - f * sat);
  let t = val * (1 - (1 - f) * sat);
  let r, g, b;
  switch (i % 6) {
    case 0: r = val; g = t;   b = p;   break;
    case 1: r = q;   g = val; b = p;   break;
    case 2: r = p;   g = val; b = t;   break;
    case 3: r = p;   g = q;   b = val; break;
    case 4: r = t;   g = p;   b = val; break;
    default:r = val; g = p;   b = q;   break;
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function drawJungleBackground(themeId, offsetX, floorY) {
  if (themeId !== 'jungle13') return false;
  push();
  noStroke();

  let t = frameCount * 0.012;

  // Deep ultraviolet twilight sky
  background(22, 10, 44);

  // Shimmering psychedelic aurora bands across upper sky
  for (let i = 0; i < 4; i++) {
    let col = _psyRGB(t * 0.18 + i * 0.22, 0.85, 0.95);
    fill(col[0], col[1], col[2], 32);
    let wy = 34 + i * 48 + sin(t * 1.5 + i) * 14;
    rect(0, wy, width, 36);
  }

  // Hypnotic glowing moon / mandala sun in upper-right sky
  let sunX = width * 0.78, sunY = 118;
  for (let r = 4; r >= 1; r--) {
    let c = _psyRGB(t * 0.25 + r * 0.14, 0.8, 1.0);
    fill(c[0], c[1], c[2], 42);
    ellipse(sunX, sunY, r * 38 + sin(t * 2 + r) * 8, r * 38 + sin(t * 2 + r) * 8);
  }
  fill(255, 245, 190, 210);
  ellipse(sunX, sunY, 34, 34);

  // ── FAR LAYER (x0.25): Giant Bioluminescent Jungle Trees & Glowing Vines ─
  const farSpan = 340;
  let farOff = offsetX * 0.25;
  let fStart = Math.floor(-farOff / farSpan) - 1;
  let fEnd   = fStart + Math.ceil(width / farSpan) + 3;

  for (let idx = fStart; idx <= fEnd; idx++) {
    let bx = idx * farSpan + farOff;
    let cCanopy = _psyRGB(idx * 0.19 + t * 0.08, 0.82, 0.72);

    // Distant twisted trunk
    fill(38, 18, 62);
    rect(bx + 135, 110, 38, floorY - 110);
    // Glowing bark spiral stripes
    fill(cCanopy[0], cCanopy[1], cCanopy[2], 95);
    rect(bx + 146, 150, 8, floorY - 180, 4);

    // Billowing psychedelic tree crown
    fill(cCanopy[0] * 0.45, cCanopy[1] * 0.45, cCanopy[2] * 0.55, 210);
    ellipse(bx + 154, 112, 230, 96);
    fill(cCanopy[0], cCanopy[1], cCanopy[2], 85);
    ellipse(bx + 154, 102, 175, 62);

    // Hanging neon liana vines
    stroke(cCanopy[0], cCanopy[1], cCanopy[2], 130);
    strokeWeight(2.2);
    noFill();
    let sway = sin(t * 1.6 + idx) * 10;
    bezier(bx + 70, 130, bx + 65 + sway, 210, bx + 80 + sway, 260, bx + 74, 310);
    bezier(bx + 235, 135, bx + 240 - sway, 195, bx + 225 - sway, 240, bx + 232, 285);
    noStroke();
  }

  // ── MID LAYER (x0.55): Giant Spotted Psychedelic Mushrooms & Neon Ferns ─
  const midSpan = 270;
  let midOff = offsetX * 0.55;
  let mStart = Math.floor(-midOff / midSpan) - 1;
  let mEnd   = mStart + Math.ceil(width / midSpan) + 3;

  for (let idx = mStart; idx <= mEnd; idx++) {
    let mx = idx * midSpan + midOff;
    let mCol = _psyRGB(idx * 0.31 - t * 0.12, 0.9, 0.95);
    let mh = 95 + ((idx * 53) & 31);

    // Mushroom stalk
    fill(225, 210, 245, 195);
    rect(mx + 86, floorY - mh, 18, mh, 6);
    // Glowing cap
    fill(mCol[0], mCol[1], mCol[2], 215);
    arc(mx + 95, floorY - mh + 8, 96, 58, PI, TWO_PI);
    // Trippy glowing spots on cap
    fill(255, 255, 220, 210);
    ellipse(mx + 74, floorY - mh - 4, 11, 8);
    ellipse(mx + 96, floorY - mh - 12, 13, 9);
    ellipse(mx + 116, floorY - mh - 4, 10, 7);

    // Bioluminescent jungle fern tufts along floor
    let fCol = _psyRGB(idx * 0.31 + 0.45, 0.85, 0.85);
    fill(fCol[0], fCol[1], fCol[2], 165);
    triangle(mx + 18, floorY, mx + 34, floorY - 42, mx + 48, floorY);
    triangle(mx + 34, floorY, mx + 54, floorY - 52, mx + 68, floorY);
  }

  // ── FOREGROUND FLOOR (x1.0): Electric Moss & Jungle Soil ───────────────
  fill(28, 16, 46);
  rect(0, floorY, width, height - floorY);
  // Vivid neon emerald/cyan/magenta moss turf ribbon
  fill(0, 235, 165);
  rect(0, floorY, width, 9);
  fill(185, 65, 255, 165);
  rect(0, floorY + 9, width, 5);

  const tileW = 90;
  let fx = ((offsetX % tileW) + tileW) % tileW;
  for (let x = fx - tileW; x < width + tileW; x += tileW) {
    let c = _psyRGB((x - offsetX) * 0.002 + t * 0.1, 0.85, 1.0);
    fill(c[0], c[1], c[2], 150);
    ellipse(x + 28, floorY + 26, 16, 7);
    ellipse(x + 68, floorY + 46, 12, 6);
  }

  pop();
  return true;
}

function drawJunglePlatform(themeId, x, y, w, h, moving, seed) {
  if (themeId !== 'jungle13') return false;
  push();
  noStroke();
  let c = _psyRGB((seed || 1) * 0.017 + frameCount * 0.008, 0.85, 1.0);
  if (moving) {
    // Floating glowing mushroom-pad hovercraft!
    fill(45, 20, 72);
    rect(x, y + 3, w, h - 3, 5);
    fill(c[0], c[1], c[2]);
    rect(x - 2, y, w + 4, 7, 4);
    fill(255, 255, 230, 210);
    ellipse(x + w * 0.25, y + 3.5, 8, 4);
    ellipse(x + w * 0.50, y + 3.5, 10, 4);
    ellipse(x + w * 0.75, y + 3.5, 8, 4);
  } else {
    // Twisted jungle branch wrapped in bioluminescent neon vines
    fill(74, 42, 28);
    rect(x, y, w, h, 6);
    fill(102, 60, 38);
    rect(x + 4, y + 2, w - 8, 5, 3);
    fill(0, 240, 165);
    rect(x + 2, y, w - 4, 4, 2);
    fill(c[0], c[1], c[2], 210);
    for (let vx = x + 14; vx < x + w - 12; vx += 24) {
      ellipse(vx, y + h * 0.55, 7, 7);
    }
  }
  pop();
  return true;
}

function drawJungleObstacle(type, x, floorY, w, h, phase) {
  if (type !== 'jungle_totem' && type !== 'psy_spores') return false;
  push();
  translate(x, floorY);
  noStroke();
  let c = _psyRGB(frameCount * 0.015 + (phase || 0), 0.9, 1.0);

  if (type === 'jungle_totem') {
    // Carved Neon-Painted Jungle Tiki / Serpent Stone Totem (Solid Jumpable Hurdle)
    let hw = w / 2;
    fill(58, 46, 76);
    stroke(28, 18, 42);
    strokeWeight(2);
    rect(-hw, -h, w, h, 6, 6, 0, 0);
    noStroke();
    // Glowing carved tribal eyes & mouth
    fill(c[0], c[1], c[2]);
    triangle(-hw + 12, -h + 22, -6, -h + 26, -hw + 16, -h + 14);
    triangle( hw - 12, -h + 22,  6, -h + 26,  hw - 16, -h + 14);
    fill(0, 245, 185);
    rect(-hw + 14, -24, w - 28, 10, 3);
    // Neon moss crown on top
    fill(0, 240, 165);
    rect(-hw - 2, -h, w + 4, 6, 3);
  } else {
    // Psychedelic Venus-Spore Hazard Patch
    let pulse = (sin(frameCount * 0.16 + (phase || 0)) + 1) * 0.5;
    fill(c[0], c[1], c[2], int(55 + pulse * 60));
    ellipse(0, -8, w + 16, 26 + pulse * 8);
    fill(165, 25, 220);
    ellipse(-w * 0.24, -7, 24, 14);
    ellipse( 0,        -9, 28, 16);
    ellipse( w * 0.24, -7, 24, 14);
    // Sharp white spore-teeth
    fill(255, 245, 180);
    for (let tx = -w * 0.34; tx <= w * 0.34; tx += 11) {
      triangle(tx - 3, -4, tx + 3, -4, tx, -15 - pulse * 4);
    }
  }
  pop();
  return true;
}

// ══════════════════════════════════════════════════════════════════
//  3. JUNGLE FLOOR SNAKE (Slithers along floor, then bites quickly forward!)
// ══════════════════════════════════════════════════════════════════
function JungleSnake(speedMul) {
  speedMul = speedMul || 1;
  this.x           = width + 55;
  this.y           = FLOOR_Y - 12;
  this.w           = 54;
  this.h           = 24;
  this.baseSpeed   = random(1.8, 3.1) * speedMul;
  this.hueSeed     = random(1);
  this.phase       = random(TWO_PI);
  // 'crawl' | 'coil' | 'bite'
  this.state       = 'crawl';
  this.timer       = 0;
  this.biteCooldown = int(random(30, 75));
  this.hasBittenNearPlayer = false;

  this.update = function () {
    let scroll = (scrollSpeed >= 0) ? scrollSpeed : 0;

    if (this.state === 'crawl') {
      this.x -= (this.baseSpeed + scroll);
      if (this.biteCooldown > 0) this.biteCooldown--;

      // Trigger quick coil -> forward bite when approaching in front of the mole rat
      // (or periodically on screen so the player sees the signature bite mechanic!)
      let distAhead = this.x - player.x;
      let triggerNear = (!this.hasBittenNearPlayer && distAhead > 75 && distAhead < 235);
      let triggerPeriodic = (this.biteCooldown <= 0 && this.x > 160 && this.x < width - 100 && random() < 0.02);

      if (this.biteCooldown <= 0 && (triggerNear || triggerPeriodic)) {
        this.state = 'coil';
        this.timer = 14; // brief coil-back telegraph!
        if (triggerNear) this.hasBittenNearPlayer = true;
      }
    } else if (this.state === 'coil') {
      // Pulls back slightly while coiling tight
      this.x -= (scroll - 0.8);
      this.timer--;
      if (this.timer <= 0) {
        this.state = 'bite';
        this.timer = 13; // lightning-fast forward bite!
        JungleSFX.snakeHissBite();
      }
    } else if (this.state === 'bite') {
      // Lunges rapidly forward (leftward) with jaws wide open!
      this.x -= (9.6 * constrain(speedMul, 0.75, 1.35) + scroll);
      this.timer--;
      if (this.timer <= 0) {
        this.state        = 'crawl';
        this.biteCooldown = int(random(95, 150));
      }
    }
  };

  this.checkPlayerCollision = function (pl) {
    // Extended forward bite reach during 'bite' state!
    let biteReach = (this.state === 'bite') ? 22 : 0;
    let sLeft     = this.x - this.w / 2 - biteReach;
    let sRight    = this.x + this.w / 2;
    let sTop      = this.y - this.h / 2;
    let sBot      = this.y + this.h / 2;

    let inX = pl.x + pl.w / 2 > sLeft && pl.x - pl.w / 2 < sRight;
    let inY = pl.y + pl.h / 2 > sTop  && pl.y - pl.h / 2 < sBot;
    if (!inX || !inY) return null;

    if (pl.torchTimer > 0) return 'torch';
    if (bigPlayerActive && pl.velY > 0 && pl.y < this.y) return 'stomp';
    if (hasHedgehogSuit && pl.velY < 0 && pl.y > this.y) return 'hedgehog';
    if (pl.invincibleTimer > 0) return null;
    return 'damage';
  };

  this.show = function () {
    push();
    translate(this.x, this.y);
    noStroke();

    let c1 = _psyRGB(this.hueSeed + frameCount * 0.015, 0.95, 1.0);
    let c2 = _psyRGB(this.hueSeed + 0.45 + frameCount * 0.015, 0.95, 1.0);
    let slither = (this.state === 'coil') ? 0.3 : (frameCount * 0.28 + this.phase);
    let coilCompress = (this.state === 'coil') ? 0.72 : (this.state === 'bite' ? 1.22 : 1.0);

    // 6 undulating body segments trailing right
    for (let i = 6; i >= 1; i--) {
      let sx = (i * 7.2 - 14) * coilCompress;
      let sy = sin(slither + i * 0.9) * (this.state === 'coil' ? 5 : 3.5);
      let sz = map(i, 1, 6, 17, 8);
      fill((i % 2 === 0) ? color(c1[0], c1[1], c1[2]) : color(c2[0], c2[1], c2[2]));
      ellipse(sx, sy, sz * 1.25, sz);
    }

    // Viper head facing left (wide-open snapping jaws during 'bite'!)
    let hx = -18 * coilCompress;
    if (this.state === 'bite') {
      // Strike slash streak
      fill(255, 80, 200, 150);
      triangle(hx - 24, 0, hx, -11, hx, 11);
      // Upper & lower jaws wide open + white fangs!
      fill(c1[0], c1[1], c1[2]);
      triangle(hx + 6, -2, hx - 18, -13, hx - 4, -10);
      triangle(hx + 6,  2, hx - 16,  12, hx - 4,   9);
      fill(255, 255, 240);
      triangle(hx - 14, -10, hx - 10, -9, hx - 12, -3);
      triangle(hx - 12,   9, hx - 9,   8, hx - 11,  3);
    } else {
      fill(c1[0], c1[1], c1[2]);
      ellipse(hx, -2, 22, 15);
      // Flickering forked neon tongue
      if (this.state === 'coil' || frameCount % 24 < 12) {
        stroke(255, 50, 140);
        strokeWeight(1.8);
        line(hx - 10, -1, hx - 19, -1);
        line(hx - 19, -1, hx - 24, -4);
        line(hx - 19, -1, hx - 24,  2);
        noStroke();
      }
    }

    // Glowing yellow slit eye
    fill(255, 240, 40);
    ellipse(hx - 3, -5, 6, 6);
    fill(15, 5, 20);
    rect(hx - 3.8, -7.5, 1.6, 5);
    pop();
  };
}

// ══════════════════════════════════════════════════════════════════
//  4. CANOPY TREE APE & THROWN COCONUTS
// ══════════════════════════════════════════════════════════════════
function TreeApe(worldScreenX, perchY, speedMul) {
  this.x             = worldScreenX;
  this.y             = perchY || random(96, 142);
  this.w             = 46;
  this.h             = 44;
  this.speedMul      = speedMul || 1;
  this.throwCooldown = int(random(55, 125));
  this.windupTimer   = 0;
  this.dead          = false;

  this.update = function () {
    if (this.dead) return;
    this.x -= scrollSpeed; // Perched up in the scrolling jungle canopy!

    if (this.x < -80 || this.x > width + 120) return;

    if (this.windupTimer > 0) {
      this.windupTimer--;
      if (this.windupTimer === 0) {
        // Throw a Coconut aimed in a ballistic arc toward the mole rat!
        let dx = player.x - this.x;
        let dy = player.y - this.y;
        let flightFrames = constrain(abs(dx) / 5.2, 34, 68);
        let grav = 0.28;
        let vx = constrain(dx / flightFrames, -7.5, 5.5);
        let vy = (dy - 0.5 * grav * flightFrames * flightFrames) / flightFrames;
        vy = constrain(vy, -6.5, 2.5);
        coconuts.push(new ThrownCoconut(this.x, this.y - 18, vx, vy, grav));
        JungleSFX.apeThrow();
        this.throwCooldown = int(random(105, 175) / constrain(this.speedMul, 0.75, 1.35));
      }
    } else if (this.throwCooldown > 0) {
      this.throwCooldown--;
    } else if (this.x > 80 && this.x < width - 40 && abs(this.x - player.x) < 560) {
      this.windupTimer = 24; // 0.4s overhead coconut windup!
    }
  };

  this.show = function () {
    if (this.dead || this.x < -80 || this.x > width + 80) return;
    push();
    translate(this.x, this.y);
    noStroke();

    // Glowing canopy branch perch beneath the ape
    fill(78, 44, 28);
    rect(-34, 16, 68, 9, 4);
    fill(0, 240, 165);
    rect(-32, 16, 64, 3, 2);

    let facingLeft = (player.x <= this.x);
    if (!facingLeft) scale(-1, 1);

    let hop = (this.windupTimer > 0) ? -abs(sin(frameCount * 0.55)) * 6 : sin(frameCount * 0.1) * 1.5;
    translate(0, hop);

    // Curled monkey tail
    stroke(86, 38, 128);
    strokeWeight(4);
    noFill();
    arc(18, 4, 22, 22, -HALF_PI, PI * 0.7);
    noStroke();

    // Psychedelic purple-indigo jungle ape body & head
    fill(92, 42, 138);
    ellipse(2, 4, 32, 28);
    ellipse(-6, -12, 24, 22);

    //Tan/neon muzzle & ears
    fill(218, 165, 125);
    ellipse(-10, -9, 15, 12);
    ellipse(4, -13, 7, 8);
    // Neon cyan warpaint stripe across eyes!
    fill(0, 245, 212);
    rect(-15, -16, 14, 4, 2);
    fill(255, 225, 40);
    ellipse(-11, -14, 4.5, 4.5);
    fill(15);
    ellipse(-11.5, -14, 2, 2);

    // Arms (raised overhead holding a coconut during windup!)
    stroke(82, 36, 124);
    strokeWeight(5.5);
    if (this.windupTimer > 0) {
      line(-2, -4, -8, -26);
      line( 6, -4,  4, -26);
      noStroke();
      // Coconut held overhead!
      fill(112, 68, 32);
      ellipse(-2, -30, 16, 15);
    } else {
      line(-4, -2, -14, 12);
      line( 8, -2,  14, 14);
      noStroke();
    }
    pop();
  };
}

function ThrownCoconut(x, y, vx, vy, grav) {
  this.x       = x;
  this.y       = y;
  this.vx      = vx;
  this.vy      = vy;
  this.grav    = grav || 0.28;
  this.r       = 10;
  this.rot     = 0;
  this.bounces = 0;
  this.dead    = false;

  this.update = function () {
    this.x   += this.vx - scrollSpeed;
    this.vy  += this.grav;
    this.y   += this.vy;
    this.rot += 0.22;

    if (this.y + this.r >= FLOOR_Y) {
      this.y = FLOOR_Y - this.r;
      JungleSFX.coconutBonk();
      if (this.bounces === 0) {
        this.bounces++;
        this.vy = -4.8;
        this.vx *= 0.72;
      } else {
        this.dead = true;
        spawnParticles(this.x, FLOOR_Y - 6, 'hedgehog', 6);
        spawnParticles(this.x, FLOOR_Y - 6, 'dropping', 4); // white coconut meat chunks!
      }
    }
  };

  this.checkPlayerCollision = function (pl) {
    let d = dist(this.x, this.y, pl.x, pl.y);
    if (d >= this.r + pl.w * 0.42) return null;
    if (pl.torchTimer > 0) return 'torch';
    if (pl.invincibleTimer > 0) return null;
    return 'damage';
  };

  this.show = function () {
    push();
    translate(this.x, this.y);
    rotate(this.rot);
    noStroke();
    // Subtle neon warning halo so coconuts pop cleanly against dark jungle foliage
    fill(255, 195, 70, 55);
    ellipse(0, 0, 28, 28);
    // Hairy brown coconut shell + 3 classic dark bowling-ball dimples
    fill(108, 62, 28);
    ellipse(0, 0, this.r * 2, this.r * 1.9);
    fill(142, 88, 46);
    ellipse(-2, -3, 8, 5);
    fill(48, 24, 10);
    ellipse(3, -2, 3, 3);
    ellipse(5,  2, 3, 3);
    ellipse(1,  3, 3, 3);
    pop();
  };
}

// ══════════════════════════════════════════════════════════════════
//  5. LEVEL 13 END BOSS: HUGE PSYCHEDELIC SNAKE (5 Lives, Jump on Tail!)
// ══════════════════════════════════════════════════════════════════
const GIANT_SNAKE_MAX_HP = 5;

function GiantSnakeBoss() {
  this.hp              = GIANT_SNAKE_MAX_HP;
  this.maxHp           = GIANT_SNAKE_MAX_HP;
  this.headW           = 62;
  this.headH           = 48;
  this.numSegs         = 13;
  this.x               = exitDoor.x - exitDoor.w / 2 - 140;
  this.y               = FLOOR_Y - 34;
  this.vy              = 0;
  this.dir             = -1; // -1 moving left, +1 moving right
  this.invincibleTimer = 50; // brief fair intro grace so player reads the arena
  this.defeatTimer     = 0;
  this.state           = 'slither'; // 'slither' | 'defeated'

  this.wavePhase       = 0;
  this.hopCooldown     = 70;
  this.whipCooldown    = 140;
  this.biteAnim        = 0;

  // Computed every frame for rendering & collision
  this.segments        = []; // [{ x, y, r }, ...]
  this.tailX           = this.x + 240;
  this.tailY           = FLOOR_Y - 22;
  this.tailR           = 24;

  // Spawn 2 helpful bouncy mushroom-vine canopy ledges inside the boss arena
  // so the mole rat can leap cleanly over the huge snake's head to stomp her tail!
  this._setupArenaPlatforms();
  this._rebuildSegments();
}

GiantSnakeBoss.prototype._setupArenaPlatforms = function () {
  // Keep only platforms off-screen and place two symmetrical jungle boss platforms
  platforms = platforms.filter(p => p.x + p.w < -100);
  platforms.push(new Platform(220, FLOOR_Y - 165, 130, 15));
  platforms.push(new Platform(width - 420, FLOOR_Y - 165, 130, 15));
};

GiantSnakeBoss.prototype._rebuildSegments = function () {
  let rage = this.maxHp - this.hp; // 0..4 (gets wilder & crazier every hit!)
  this.segments = [];
  let waveAmp  = 14 + rage * 7.5;
  let waveFreq = 0.52 + rage * 0.12;
  let segStep  = 21;

  for (let i = 1; i <= this.numSegs; i++) {
    let sx = this.x - this.dir * (i * segStep);
    // Keep trailing segments clamped inside arena walls so the tail is ALWAYS reachable!
    sx = constrain(sx, 58, exitDoor.x - exitDoor.w / 2 - 42);
    let arch = sin(this.wavePhase - i * waveFreq) * waveAmp;
    if (rage >= 3) arch += cos(this.wavePhase * 1.7 + i * 0.8) * 9;
    let r = map(i, 1, this.numSegs, 22, 11);
    let sy = constrain(this.y + 6 + arch, 140, FLOOR_Y - r);
    this.segments.push({ x: sx, y: sy, r: r });
  }

  let last = this.segments[this.segments.length - 1];
  this.tailX = constrain(last.x - this.dir * 20, 52, exitDoor.x - exitDoor.w / 2 - 38);
  this.tailY = constrain(last.y - 2, 160, FLOOR_Y - 18);
};

GiantSnakeBoss.prototype.update = function () {
  let rage    = this.maxHp - this.hp; // 0 (calm) -> 4 (MAXIMUM CRAZY!)
  let isEasy  = (difficulty === 'easy');
  let diffMul = isEasy ? 0.68 : (difficulty === 'hard' ? 1.18 : 1.0);

  if (this.invincibleTimer > 0) this.invincibleTimer--;

  // ── Defeated Kaleidoscopic Finale ──────────────────────────────────────
  if (this.state === 'defeated') {
    this.y -= 3.5;
    this.wavePhase += 0.35;
    this._rebuildSegments();
    if (simFrame % 4 === 0) {
      spawnParticles(this.x + random(-120, 120), this.y + random(-30, 30), 'surprise', 6);
    }
    this.defeatTimer--;
    if (this.defeatTimer <= 0) {
      bossActive   = false;
      bossDefeated = true;
      hasKey       = true;
      if (keyItem) keyItem.collected = true;
      spawnParticles(exitDoor.x, exitDoor.y - 60, 'key', 28);
    }
    return;
  }

  // ── Movement & Escalating Craze Behavior (stays crawling on the floor!) ─
  let minX = 115;
  let maxX = max(minX + 320, exitDoor.x - exitDoor.w / 2 - 115);

  let slitherSpd = (3.4 + rage * 0.55) * diffMul;
  this.x += this.dir * slitherSpd;
  this.y  = FLOOR_Y - 34; // Always stays crawling back & forth (no jumping!)
  this.vy = 0;
  this.wavePhase += (0.14 + rage * 0.045) * diffMul;

  // Periodic forward fang-snap animation (faster & wilder as rage climbs)
  if (simFrame % max(24, 65 - rage * 10) === 0) {
    this.biteAnim = 14;
    JungleSFX.snakeHissBite();
  }
  if (this.biteAnim > 0) this.biteAnim--;

  // Wall turnarounds (smooth back-and-forth crawling across the arena)
  if (this.dir < 0 && this.x <= minX) { this.x = minX; this.dir =  1; }
  if (this.dir > 0 && this.x >= maxX) { this.x = maxX; this.dir = -1; }

  this._rebuildSegments();

  // ── Collision: Check Stomp on Glowing Tail FIRST (generous & rewarding!) ─
  let dTail = dist(player.x, player.y + player.h * 0.25, this.tailX, this.tailY);
  let landingOnTail = (player.velY > 0 && player.y < this.tailY + 10 && dTail < (this.tailR + player.w * 0.52));

  if (landingOnTail && this.invincibleTimer === 0) {
    this.hp--;
    let newRage = this.maxHp - this.hp;
    this.invincibleTimer = 130; // ~2.15s stunned/blinking grace
    player.velY          = jumpStrength * 0.90;
    player.onGround      = false;
    JungleSFX.tailStomp(newRage);
    spawnParticles(this.tailX, this.tailY, 'key', 16);
    spawnParticles(this.tailX, this.tailY, 'surprise', 14);
    if (typeof awardStompCombo === 'function') {
      awardStompCombo(this.tailX, this.tailY, 200);
    } else {
      score += 200 * scoreMultiplier;
    }

    if (this.hp <= 0) {
      this.state       = 'defeated';
      this.defeatTimer = 90;
      score += 2000 * scoreMultiplier;
      JungleSFX.bossDefeat();
      spawnParticles(this.x, this.y, 'key', 32);
      spawnParticles(this.tailX, this.tailY, 'flash', 26);
    }
    return;
  }

  // ── Collision: Head & Body Segments Hurt Player (when not stunned) ─────
  if (this.invincibleTimer > 0) return;

  // Head check
  if (dist(player.x, player.y, this.x, this.y) < (this.headW * 0.42 + player.w * 0.38)) {
    player.takeDamage();
    return;
  }
  // Body segments check (excluding the last 2 segments right next to the tail target so tail stomps feel super fair!)
  for (let i = 0; i < this.segments.length - 2; i++) {
    let seg = this.segments[i];
    if (dist(player.x, player.y, seg.x, seg.y) < (seg.r + player.w * 0.34)) {
      player.takeDamage();
      return;
    }
  }
};

GiantSnakeBoss.prototype.show = function () {
  let rage = this.maxHp - this.hp; // 0..4
  let blinkHide = (this.invincibleTimer > 0 && this.hp < this.maxHp && frameCount % 8 < 4);
  let hueSpeed  = 0.012 + rage * 0.016;

  push();
  noStroke();

  // 1. Glowing Neon Target Rattle Tail (drawn first with pulsing target ring!)
  let pulse = (sin(frameCount * 0.22) + 1) * 0.5;
  if (this.state !== 'defeated') {
    stroke(255, 235, 65, int(130 + pulse * 120));
    strokeWeight(2.4);
    noFill();
    ellipse(this.tailX, this.tailY, 54 + pulse * 10, 54 + pulse * 10);
    noStroke();

    // Floating "JUMP TAIL!" cue
    fill(255, 240, 95, 225);
    textAlign(CENTER, BOTTOM);
    textStyle(BOLD);
    textSize(11);
    text('▼ TAIL!', this.tailX, this.tailY - 28 - pulse * 4);
    textStyle(NORMAL);
  }

  if (!blinkHide) {
    // Rattle rings on tail tip
    let rattleShake = sin(frameCount * (0.6 + rage * 0.25)) * (3 + rage);
    for (let r = 3; r >= 0; r--) {
      fill(255, 215 - r * 25, 40);
      ellipse(this.tailX - this.dir * (r * 7), this.tailY + rattleShake * (r * 0.3), 24 - r * 4, 18 - r * 3);
    }

    // 2. Undulating Rainbow Psychedelic Body Segments (back to front)
    for (let i = this.segments.length - 1; i >= 0; i--) {
      let seg = this.segments[i];
      let c   = _psyRGB(frameCount * hueSpeed + i * 0.085, 0.95, 1.0);
      let cIn = _psyRGB(frameCount * hueSpeed + i * 0.085 + 0.5, 0.9, 1.0);
      fill(c[0], c[1], c[2]);
      ellipse(seg.x, seg.y, seg.r * 2.2, seg.r * 2.0);
      // Hypnotic diamond dorsal spot
      fill(cIn[0], cIn[1], cIn[2]);
      ellipse(seg.x, seg.y - seg.r * 0.2, seg.r * 0.95, seg.r * 0.95);
    }

    // 3. Huge Flared Cobra/Viper Head
    push();
    translate(this.x, this.y);
    if (this.dir > 0) scale(-1, 1); // drawn facing LEFT by default

    let hc  = _psyRGB(frameCount * hueSpeed, 0.95, 1.0);
    let hc2 = _psyRGB(frameCount * hueSpeed + 0.35, 0.95, 1.0);

    // Flared psychedelic cobra hood behind head
    fill(hc2[0], hc2[1], hc2[2], 225);
    ellipse(12, 2, 46, 62 + rage * 3);
    fill(255, 255, 220);
    ellipse(14, -12, 12, 12);
    ellipse(14,  16, 12, 12);

    // Main serpent skull & snapping jaws
    let open = (this.biteAnim > 0) ? 12 : (3 + rage * 1.2);
    fill(hc[0], hc[1], hc[2]);
    ellipse(-4, -6 - open * 0.3, 56, 30);
    ellipse(-2, 10 + open * 0.4, 48, 18);

    // Giant curved venom fangs!
    fill(255, 255, 245);
    triangle(-24, 2 - open * 0.2, -17, 2 - open * 0.2, -21, 16);
    triangle(-13, 3 - open * 0.2,  -7, 3 - open * 0.2, -10, 14);

    // Forked neon tongue lashing out
    stroke(255, 45, 160);
    strokeWeight(3);
    let tLen = 36 + sin(frameCount * 0.7) * 8;
    line(-26, 4, -26 - tLen * 0.6, 4);
    line(-26 - tLen * 0.6, 4, -26 - tLen, -3);
    line(-26 - tLen * 0.6, 4, -26 - tLen, 11);
    noStroke();

    // Crazy swirling hypnotic multi-ring eyes!
    let eyeSpin = sin(frameCount * (0.2 + rage * 0.12)) * 3;
    fill(255, 250, 60);
    ellipse(-10, -12, 18, 16);
    fill(255, 30, 130);
    ellipse(-10 + eyeSpin * 0.4, -12, 11, 11);
    fill(10, 245, 220);
    ellipse(-10 - eyeSpin * 0.3, -12, 5.5, 5.5);
    pop();
  }

  // Spinning psychedelic stars around head while stunned after tail stomp
  if (this.invincibleTimer > 0 && this.hp < this.maxHp && this.state !== 'defeated') {
    for (let s = 0; s < 4; s++) {
      let a  = frameCount * 0.18 + s * HALF_PI;
      let sx = this.x + cos(a) * 36;
      let sy = this.y - 34 + sin(a) * 10;
      let sc = _psyRGB(s * 0.25 + frameCount * 0.03, 1, 1);
      fill(sc[0], sc[1], sc[2]);
      ellipse(sx, sy, 9, 9);
    }
  }

  pop();
};

GiantSnakeBoss.prototype._drawBossHUD = function () {
  let rage = this.maxHp - this.hp;
  push();
  noStroke();
  let bw = 310, bh = 32;
  let bx = width / 2 - bw / 2, by = 74;
  fill(20, 10, 36, 220);
  rect(bx, by, bw, bh, 8);
  let bc = _psyRGB(frameCount * 0.015, 0.9, 1.0);
  stroke(bc[0], bc[1], bc[2], 220);
  strokeWeight(1.8);
  noFill();
  rect(bx, by, bw, bh, 8);
  noStroke();

  fill(bc[0], bc[1], bc[2]);
  textSize(11);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  text(rage >= 3 ? 'CRAZY VIPER!' : 'PSYCHEDELIC VIPER', bx + 12, by + bh / 2);
  textStyle(NORMAL);

  let segX = bx + 136, segW = 28, segGap = 5;
  for (let i = 0; i < this.maxHp; i++) {
    let sx = segX + i * (segW + segGap);
    fill(42, 24, 58);
    rect(sx, by + 9, segW, 14, 3);
    if (i < this.hp) {
      let hc = _psyRGB(i * 0.18 + frameCount * 0.02, 0.9, 1.0);
      fill(hc[0], hc[1], hc[2]);
      rect(sx + 1, by + 10, segW - 2, 12, 2);
    }
  }
  pop();
};
