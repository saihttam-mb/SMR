// Super Mole Rat – Lab Escape
// Constants & Global State

// ──────────────────────────────────
//  Constants
// ──────────────────────────────────
const CANVAS_W           = 1066; // 16:9 logical viewport width
const CANVAS_H           = 600;  // logical viewport height (keeps all physics/levels intact)
const SCROLL_THRESHOLD   = 520;  // px from left – player locks here, world scrolls beyond
const FLOOR_Y            = 520;  // y of the floor surface (canvas height - 80)
const LEVEL_LENGTH     = 5500; // total worldOffset before the level end zone
const LEVEL_TIME_LIMIT   = 120;  // seconds per level
const TORCH_DURATION     = 420;  // fire mode duration: 7 s at 60 fps
const FLASH_DURATION     = 720;  // speed mode duration: 12 s at 60 fps
const FIXED_STEP_MS      = 1000 / 60; // 60 Hz fixed physics timestep
const MAX_PARTICLES      = 120;  // cap particles to prevent bursts from stalling frames
const LEVEL_DATA_VERSION = 6;    // bump to force regeneration after generator changes

// ── Difficulty Presets (gentle per-level speed scaling) ───────────────────
const DIFFICULTY_CONFIG = {
  easy:   { id: 'easy',   label: 'Easy',   speedMul: 0.72, spawnMul: 0.62, levelStep: 0.05, col: [95, 225, 130]  },
  normal: { id: 'normal', label: 'Normal', speedMul: 1.00, spawnMul: 1.00, levelStep: 0.06, col: [255, 210, 75]  },
  hard:   { id: 'hard',   label: 'Hard',   speedMul: 1.55, spawnMul: 1.25, levelStep: 0.07, col: [255, 95, 85]   }
};
let difficulty = 'normal'; // 'easy' | 'normal' | 'hard'

function getDifficultyCfg() {
  return DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.normal;
}

function setDifficulty(mode) {
  if (!DIFFICULTY_CONFIG[mode]) return;
  difficulty = mode;
  try { localStorage.setItem('smr_difficulty', mode); } catch (e) {}
}

function getEnemySpeedMul(lvl) {
  let cfg = getDifficultyCfg();
  let l   = (lvl !== undefined) ? lvl : level;
  return cfg.speedMul * (1 + (l - 1) * cfg.levelStep);
}

// ──────────────────────────────────
//  Global State
// ──────────────────────────────────
let player;
let bees      = [];
let ants      = [];
let spiders        = [];
let platforms      = [];
let floorObstacles = [];
let droppings      = [];
let jungleSnakes   = [];
let treeApes       = [];
let coconuts       = [];
let coinItems      = [];
let floatingTexts  = [];
let keyItem;
let torchItem;
let flashItem;
let exitDoor;

let gravity      = 0.5;
let jumpStrength = -15;
let scrollSpeed  = 0;
let bgOffsetX    = 0;
let worldOffset  = 0;

let lives     = 3;
let beesEaten = 0;
let startTime;
let finalTime = 0;
let level     = 1;

let hasKey         = false;
let doorShakeTimer = 0;         // frames of locked-door shake feedback
let gameState      = 'playing'; // 'playing' | 'paused' | 'title' | 'gameOver' | 'levelComplete' | 'victory' | 'shop' | 'testRating'
let gameMode       = 'LAB';     // 'LAB' (Lv 1-6) | 'SEWER_SIDEVIEW' (Lv 7-9) | 'SEWER_TOPDOWN' (Lv 10-12)
let timerActive    = true;      // 120s countdown active only in Levels 1-6
let sewerSide      = null;      // Active SewerSideviewStage instance (Lv 7-9)
let sewerTop       = null;      // Active SewerTopdownStage instance (Lv 10-12)
let pauseStartTime = 0;

function getLevelMode(lvl) {
  if (testMode) return 'LAB';
  let n = (lvl !== undefined) ? lvl : level;
  if (n === 99) return 'SEWER_SIDEVIEW';
  if (n >= 13) return 'LAB';
  if (n >= 10) return 'SEWER_TOPDOWN';
  if (n >= 7)  return 'SEWER_SIDEVIEW';
  return 'LAB';
}

const SEWER_LEVEL_META = {
  7:  { name: 'Upper Drains',     short: 'Drains',    act: 'SEWER' },
  8:  { name: 'Flooded Junction', short: 'Junction',  act: 'SEWER' },
  9:  { name: 'Deep Sump',        short: 'Deep Sump', act: 'SEWER' },
  99: { name: 'Drowned Shaft',    short: '99 Shaft',  act: 'SEWER' },
  10: { name: 'Catacombs Entry',  short: 'Catacombs', act: 'CHASE' },
  11: { name: 'Cistern Maze',     short: 'Cistern',   act: 'CHASE' },
  12: { name: 'Gator Nest',       short: 'Gator Nest', act: 'CHASE' }
};
let particles      = [];
let simFrame       = 0;         // fixed 60 Hz simulation tick counter
let physicsAccum   = 0;         // ms accumulator for frame-rate-independent 60 Hz physics
let hitstopFrames  = 0;         // brief tactile freeze frames on stomp combos

// ── Coins, Gadgets & Cosmetic Skins ───────────────────────────────────────
let coins           = 0;          // run currency (persists across levels, resets on full restart)
let speedPillLevel  = 0;          // 0, 1 (+15%), or 2 (+30% base move speed)
let hasHedgehogSuit = false;      // upward jump kills enemies from below
let hasJetpack      = false;      // hold jump in mid-air to fly; breaks on losing a heart
let unlockedSkins   = ['default']; // persisted in localStorage ('smr_shop_data')
let equippedSkin    = 'default';   // 'default' | 'hazmat' | 'cyber' | 'albino'

let score           = 0;     // cumulative score for the current run
let highScore       = 0;     // all-time best score (persisted via localStorage)
let timeLeft        = 120;   // seconds remaining in current level (countdown)
let timeBonus       = 0;     // time bonus awarded at last level complete (for display)
let newHighScoreSet = false; // true only when this run beat the stored best

// ── Dynamic level length (= LEVEL_LENGTH for the default level; overridden in test/best mode) ─
let currentLevelLength = LEVEL_LENGTH;
let currentExitDoorX   = 6600; // matches default exit door x in hardcoded layout

// ── Best levels (loaded from levels/best_levels.js via index.html) ────────
let useBestLevels = false;

// ── Surprise Box ───────────────────────────────────────────────────────────
let surpriseBox         = null; // SurpriseBox entity (null once collected)
let activeEffect        = '';   // currently active effect key (for HUD / announce)
let effectAnnounceTimer = 0;    // frames remaining for big announcement banner
let lastSurpriseEffect  = '';   // prevents same effect two levels in a row

// Persistent effects — survive level-advance (keepLevel=true); reset on full restart
let bonusHeartsEarned = 0;     // effect 3: permanent extra hearts counter (max +3)
let babyMoleRat       = 0;     // effect 17: companion count; each absorbs 1 hit

// Level-scoped effects — reset every resetGame() call
let mirrorControls    = false; // effect 1: LEFT ↔ RIGHT swapped, this level only
let upsideDown        = false; // effect 2: canvas flipped this level
let scoreMultiplier   = 1;     // effect 7: 2× score this level
let bigPlayerActive   = false; // effect 8b: double size this level
let superJumpActive   = false; // effect 9: higher jumps this level
let darknessActive    = false; // effect 10: darkness overlay active
let darknessTimer     = 0;     // effect 10: frames remaining (600 = 10 s)
let beeSwarmWaveTimer = 0;     // effect 8 (beeswarm): frames until second wave of 6 bees

// ── Level 4 End Boss ──────────────────────────────────────────────────────
let boss         = null;  // ScientistBoss instance when fighting at end of Level 4
let bossActive   = false; // true while arena is locked for the Scientist fight
let bossDefeated = false; // true once Scientist is defeated (unlocks exit door)

// ── Dev Cheat Mode (level selector overlay) ───────────────────────────────
let cheatMenuOpen = false;

// ── Background Music Toggle (default OFF; auto-starts on Lv 13 unless manually toggled) ─
let musicEnabled     = false;
let userToggledMusic = false;

// ── Test mode globals ─────────────────────────────────────────────────────
let testMode     = false; // true while a test session is active
let testLevelId  = -1;    // 0-99 index of the level currently being played
let testOutcome  = '';    // 'complete' | 'gameover' | 'skipped'
let testQueue    = [];    // shuffled 0-99 play order for this session
let testQueueIdx = 0;     // current position in testQueue
let testLevels   = [];    // 100 generated level definitions (loaded on startup)
