// Super Mole Rat – Lab Escape
// Procedural Web Audio API Retro Synth & Music Engine
// 5 original looping tracks inspired by classic game & spy soundtracks
// Zero external audio files — works completely offline.

const MUSIC_TRACKS = {
  dojo_sid: {
    id: 'dojo_sid',
    title: '1 · Dojo Synth',
    inspiration: 'Atari / C64 International Karate style',
    description: 'Exotic pentatonic lead, classic C64-style rapid chord arpeggios, driving octave bass.',
    bpm: 128,
    stepsPerBeat: 4, // 16th notes
    stepsPerBar: 16,
    totalSteps: 128, // 8 bars
    // MIDI notes (0 = rest)
    lead: [
      // Bar 1-2 (Am exotic motif)
      69,0,72,0, 76,0,77,76, 72,0,69,0, 64,0,0,0,
      69,0,71,72, 76,0,72,0, 71,0,69,0, 64,0,69,0,
      // Bar 3-4 (F -> E tension)
      77,0,76,0, 72,0,69,0, 71,0,76,0, 79,0,76,0,
      81,0,77,76, 72,0,71,0, 69,0,0,0,  0,0,64,69,
      // Bar 5-6 (High variation)
      81,0,84,0, 88,0,84,81, 77,0,76,0, 72,0,76,0,
      77,0,76,72, 71,0,69,0, 76,0,71,0, 64,0,0,0,
      // Bar 7-8 (Resolution back to Am)
      72,0,76,0, 77,0,76,72, 71,0,76,0, 72,0,71,0,
      69,0,72,0, 69,0,64,0, 69,0,0,0,  0,0,0,0
    ],
    bass: [
      45,0,57,0, 45,0,57,0, 45,0,57,0, 45,48,52,0,
      45,0,57,0, 45,0,57,0, 40,0,52,0, 40,43,45,0,
      41,0,53,0, 41,0,53,0, 40,0,52,0, 40,0,52,0,
      45,0,57,0, 43,0,55,0, 45,0,57,0, 45,0,52,0,
      45,0,57,0, 45,0,57,0, 41,0,53,0, 41,0,53,0,
      43,0,55,0, 43,0,55,0, 40,0,52,0, 40,44,47,0,
      41,0,53,0, 41,0,53,0, 40,0,52,0, 40,0,52,0,
      45,0,57,0, 45,0,52,0, 45,0,0,0,  40,0,43,0
    ],
    arpChords: [
      [57,60,64], [57,60,64], [53,57,60], [52,56,59],
      [57,60,64], [53,57,60], [53,57,60], [57,60,64]
    ],
    drums: 'rock'
  },

  arcade_bounce: {
    id: 'arcade_bounce',
    title: '2 · Arcade Bounce',
    inspiration: 'Pooyan / Classic 80s Arcade style',
    description: 'Cheerful, bouncy staccato pulse melody with playful walking bass and crisp arcade percussion.',
    bpm: 142,
    stepsPerBeat: 4,
    stepsPerBar: 16,
    totalSteps: 128, // 8 bars
    lead: [
      // Bar 1-2 (Bright C major bounce)
      72,0,76,0, 79,0,76,0, 81,0,79,76, 74,0,0,0,
      74,0,77,0, 83,0,79,0, 76,0,72,0, 74,0,76,0,
      // Bar 3-4 (Playful climb)
      72,0,76,0, 79,0,84,0, 83,0,81,0, 79,0,0,0,
      81,0,79,76, 74,0,76,74, 72,0,0,0, 0,0,74,76,
      // Bar 5-6 (B-section cheeky hop)
      77,0,77,0, 81,0,77,0, 76,0,76,0, 79,0,76,0,
      74,0,74,0, 77,0,74,0, 76,0,79,0, 84,0,0,0,
      // Bar 7-8 (Joyful turnaround)
      81,0,84,0, 83,0,79,0, 77,0,76,0, 74,0,79,0,
      76,0,74,0, 72,0,79,0, 72,0,0,0,  0,0,0,0
    ],
    bass: [
      48,0,0,0, 55,0,0,0, 48,0,0,0, 55,0,52,0,
      50,0,0,0, 55,0,0,0, 48,0,0,0, 55,0,50,0,
      48,0,0,0, 52,0,0,0, 55,0,0,0, 59,0,55,0,
      53,0,0,0, 55,0,0,0, 48,0,52,0, 55,0,0,0,
      53,0,0,0, 57,0,0,0, 48,0,0,0, 52,0,0,0,
      50,0,0,0, 55,0,0,0, 48,0,52,0, 55,0,52,0,
      53,0,0,0, 55,0,0,0, 50,0,0,0, 55,0,0,0,
      48,0,55,0, 48,0,0,0, 48,0,0,0, 55,0,0,0
    ],
    arpChords: [
      [60,64,67], [62,65,67], [60,64,67], [65,67,72],
      [65,69,72], [62,67,71], [65,67,71], [60,64,67]
    ],
    drums: 'polka'
  },

  spy_5_4: {
    id: 'spy_5_4',
    title: '3 · Secret Lab 5/4',
    inspiration: 'Mission: Impossible spy-thriller style',
    description: 'Stealthy 5/4 spy groove (3+3+2+2 pulse) with creeping bass ostinato and tense synth stabs.',
    bpm: 158,
    stepsPerBeat: 2, // eighth-note grid in 5/4 = 10 steps per bar!
    stepsPerBar: 10,
    totalSteps: 80,  // 8 bars of 5/4
    lead: [
      // Bar 1-2 (Stealthy silence + spy stabs over ostinato)
      0,0,0,0, 0,0,0,0, 0,0,
      0,0,0,0, 0,0,74,0, 77,0,
      // Bar 3-4 (G minor spy motif)
      79,0,0,77, 0,0,75,0, 74,0,
      70,0,0,74, 0,0,79,0, 0,0,
      // Bar 5-6 (Rising tension — Cm to D7)
      82,0,0,81, 0,0,79,0, 75,0,
      74,0,0,72, 0,0,70,0, 69,0,
      // Bar 7-8 (High stealth climax & drop)
      79,0,0,77, 0,0,74,0, 75,0,
      74,0,0,70, 0,0,67,0, 0,0
    ],
    // Classic 5/4 spy ostinato: beat 1 (3), beat 2.5 (3), beat 4 (2), beat 5 (2)
    bass: [
      43,0,0, 43,0,0, 46,0, 48,0,
      43,0,0, 43,0,0, 41,0, 42,0,
      43,0,0, 43,0,0, 46,0, 48,0,
      43,0,0, 43,0,0, 41,0, 42,0,
      48,0,0, 48,0,0, 51,0, 53,0,
      50,0,0, 50,0,0, 48,0, 46,0,
      43,0,0, 43,0,0, 46,0, 48,0,
      43,0,0, 43,0,0, 41,0, 42,0
    ],
    arpChords: [
      [55,58,62], [55,58,62], [55,58,62], [55,58,62],
      [60,63,67], [62,66,69], [55,58,62], [55,58,62]
    ],
    drums: 'spy54'
  },

  shadow_strings: {
    id: 'shadow_strings',
    title: '4 · Shadow Escape',
    inspiration: "Assassin's Creed atmospheric style",
    description: 'Flowing plucked harp/lute arpeggios, brooding low cello drone, and soaring minor-key melody.',
    bpm: 110,
    stepsPerBeat: 4,
    stepsPerBar: 16,
    totalSteps: 128, // 8 bars (Dm - Bb - F - C - Gm - Dm - A7 - Dm)
    lead: [
      // Bar 1-2 (Atmospheric intro arps + mournful entry)
      0,0,0,0,   0,0,0,0,   74,0,0,0, 76,0,77,0,
      74,0,0,0,  0,0,72,0,  70,0,0,0, 0,0,0,0,
      // Bar 3-4 (Soaring F -> C)
      77,0,0,0,  79,0,81,0, 77,0,0,0, 76,0,74,0,
      76,0,0,0,  0,0,72,0,  74,0,0,0, 0,0,0,0,
      // Bar 5-6 (Emotional rise Gm -> Dm)
      79,0,0,0,  81,0,82,0, 81,0,0,0, 79,0,77,0,
      74,0,0,0,  77,0,76,0, 74,0,0,0, 0,0,0,0,
      // Bar 7-8 (Heroic cadence A7 -> Dm)
      73,0,0,0,  76,0,79,0, 81,0,0,0, 76,0,73,0,
      74,0,0,0,  0,0,0,0,   0,0,0,0,  0,0,0,0
    ],
    bass: [
      38,0,0,0, 0,0,0,0, 38,0,0,0, 45,0,0,0,
      34,0,0,0, 0,0,0,0, 34,0,0,0, 41,0,0,0,
      41,0,0,0, 0,0,0,0, 41,0,0,0, 45,0,0,0,
      36,0,0,0, 0,0,0,0, 36,0,0,0, 43,0,0,0,
      43,0,0,0, 0,0,0,0, 43,0,0,0, 46,0,0,0,
      38,0,0,0, 0,0,0,0, 38,0,0,0, 45,0,0,0,
      45,0,0,0, 0,0,0,0, 45,0,0,0, 40,0,0,0,
      38,0,0,0, 0,0,0,0, 38,0,0,0, 0,0,0,0
    ],
    arpChords: [
      [50,57,62,65], [46,53,58,62], [53,57,60,65], [48,55,60,64],
      [55,58,62,67], [50,57,62,65], [45,52,57,61], [50,57,62,65]
    ],
    drums: 'cinematic',
    isPlucked: true
  },

  lab_dash: {
    id: 'lab_dash',
    title: '5 · Mole Rat Dash',
    inspiration: 'Original Upbeat Retro Platformer',
    description: 'Energetic lab-escape chiptune tailored for Super Mole Rat — funky bass and heroic lead.',
    bpm: 138,
    stepsPerBeat: 4,
    stepsPerBar: 16,
    totalSteps: 128, // 8 bars (Em -> G -> C -> B7)
    lead: [
      // Bar 1-2 (Punchy E minor run)
      76,0,79,0, 83,0,79,76, 74,0,76,0, 71,0,0,0,
      71,0,74,0, 76,0,79,0,  78,0,74,0, 71,0,0,0,
      // Bar 3-4 (Heroic jump C -> B7)
      72,0,76,0, 79,0,84,0,  83,0,79,0, 78,0,74,0,
      76,0,79,0, 76,0,71,0,  76,0,0,0,  0,0,74,76,
      // Bar 5-6 (Soaring chorus)
      83,0,83,0, 86,0,83,0,  79,0,79,0, 83,0,79,0,
      76,0,79,0, 81,0,79,76, 78,0,0,0,  0,0,76,78,
      // Bar 7-8 (Finish sprint)
      79,0,78,0, 76,0,74,0,  72,0,76,0, 79,0,76,0,
      78,0,76,0, 74,0,71,0,  76,0,0,0,  0,0,0,0
    ],
    bass: [
      40,0,52,0, 40,0,52,0, 43,0,55,0, 43,0,47,0,
      43,0,55,0, 43,0,55,0, 42,0,54,0, 47,0,42,0,
      48,0,60,0, 48,0,55,0, 47,0,59,0, 47,0,42,0,
      40,0,52,0, 40,0,47,0, 40,0,52,0, 47,0,43,0,
      43,0,55,0, 43,0,55,0, 48,0,60,0, 48,0,55,0,
      45,0,57,0, 45,0,52,0, 47,0,59,0, 47,50,54,0,
      48,0,60,0, 43,0,55,0, 45,0,57,0, 48,0,52,0,
      47,0,59,0, 47,0,54,0, 40,0,52,0, 40,0,0,0
    ],
    arpChords: [
      [52,55,59], [55,59,62], [60,64,67], [59,63,66],
      [55,59,62], [57,60,64], [60,64,67], [59,63,66]
    ],
    drums: 'rock'
  },

  psy_jungle: {
    id: 'psy_jungle',
    title: '6 · Psychedelic Jungle',
    inspiration: 'Hypnotic 16-bit Jungle Acid-Funk & Exotic Serpent Groove',
    description: 'Tribal conga/tom syncopation, resonant acid bassline, and detuned Phrygian-Dominant snake-charmer synth lead.',
    bpm: 132,
    stepsPerBeat: 4,
    stepsPerBar: 16,
    totalSteps: 128, // 8 bars
    arpStyle: 'psy',
    drums: 'jungle',
    lead: [
      64,0,65,68, 69,0,71,0, 72,71,69,68, 69,0,64,0,
      64,0,68,69, 71,0,74,72, 71,0,68,65, 64,0,0,0,
      76,0,74,0, 72,74,76,79, 76,0,72,71, 69,0,0,0,
      74,0,72,71, 69,71,72,69, 68,0,65,68, 64,0,71,0,
      76,79,80,79, 76,0,74,72, 71,74,76,0, 69,0,72,0,
      74,76,77,76, 74,72,71,69, 68,71,76,0, 64,0,0,0,
      69,0,72,0, 71,0,74,0, 76,74,72,71, 69,68,65,0,
      64,0,68,71, 76,0,71,68, 64,0,0,0,   0,0,65,68
    ],
    bass: [
      40,0,52,40, 0,40,50,0,  40,0,52,0,  41,0,43,45,
      40,0,52,40, 0,40,50,0,  41,0,53,0,  40,43,47,0,
      45,0,57,45, 0,45,55,0,  40,0,52,0,  40,43,45,47,
      43,0,55,43, 41,0,53,0,  40,0,52,0,  40,0,52,47,
      40,0,52,40, 43,0,55,0,  45,0,57,45, 48,0,45,0,
      43,0,55,0,  41,0,53,0,  40,0,52,40, 47,45,43,41,
      45,0,57,0,  47,0,59,0,  48,0,55,0,  45,0,41,0,
      40,0,52,40, 0,52,47,43, 40,0,0,0,   40,0,41,43
    ],
    arpChords: [
      [64,68,71,74], [64,68,71,72], [69,72,76,79], [65,69,72,76],
      [64,68,71,76], [62,65,69,74], [69,72,76,81], [64,68,71,74]
    ]
  }
};

// ══════════════════════════════════════════════════════════════════
//  WEB AUDIO LOOKAHEAD SYNTH ENGINE
// ══════════════════════════════════════════════════════════════════

const MusicEngine = (function () {
  let ctx         = null;
  let masterGain  = null;
  let compressor  = null;
  let noiseBuffer = null;
  let timerId     = null;

  let currentTrackId = null;
  let isPlaying      = false;
  let currentStep    = 0;
  let nextNoteTime   = 0;
  let volume         = 0.45;
  let lastLevels     = [0, 0, 0, 0]; // [lead, bass, arp, drums] for UI visualizer

  function _midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function _ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value     = 4;
      masterGain = ctx.createGain();
      masterGain.gain.value = volume;
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Pre-generate 0.5s white noise buffer for snare/hi-hat
      const len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function _playTone(freq, time, dur, type, vol, cutoff, detuneCents) {
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g   = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    if (detuneCents) osc.detune.setValueAtTime(detuneCents, time);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff || 2600, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(flt);
    flt.connect(g);
    g.connect(compressor);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function _playPluck(freq, time, dur, vol) {
    // Warm harp/lute pluck (triangle + filtered sawtooth with rapid brightness decay)
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g   = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(3400, time);
    flt.frequency.exponentialRampToValueAtTime(520, time + dur);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(flt);
    flt.connect(g);
    g.connect(compressor);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function _playKick(time, vol) {
    const osc = ctx.createOscillator();
    const g   = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    osc.connect(g);
    g.connect(compressor);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  function _playSnare(time, vol) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(1750, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
    src.connect(flt);
    flt.connect(g);
    g.connect(compressor);
    src.start(time);
    src.stop(time + 0.12);
  }

  function _playHat(time, vol) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.setValueAtTime(6500, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);
    src.connect(flt);
    flt.connect(g);
    g.connect(compressor);
    src.start(time);
    src.stop(time + 0.045);
  }

  function _scheduleStep(track, step, time) {
    const stepDur = (60 / track.bpm) / track.stepsPerBeat;
    const barIdx  = Math.floor(step / track.stepsPerBar) % track.arpChords.length;
    const inBar   = step % track.stepsPerBar;

    // Decay visualizer levels slightly
    lastLevels = lastLevels.map(v => v * 0.72);

    // 1. Lead voice
    const leadNote = track.lead[step % track.lead.length];
    if (leadNote > 0) {
      let dur = track.isPlucked ? stepDur * 3.2 : stepDur * 1.85;
      if (track.id === 'arcade_bounce') dur = stepDur * 1.15; // bouncy staccato
      if (track.isPlucked) {
        _playTone(_midiToFreq(leadNote), time, dur, 'triangle', 0.24, 2400, 0);
        _playTone(_midiToFreq(leadNote), time, dur, 'sawtooth', 0.08, 1800, 5);
      } else if (track.id === 'psy_jungle') {
        // Dual detuned sawtooth/triangle phaser-like psychedelic lead
        _playTone(_midiToFreq(leadNote), time, stepDur * 1.7, 'sawtooth', 0.13, 2600, -9);
        _playTone(_midiToFreq(leadNote), time, stepDur * 1.7, 'sawtooth', 0.13, 2600, +9);
      } else {
        _playTone(_midiToFreq(leadNote), time, dur, 'square', 0.16, 2200, 0);
      }
      lastLevels[0] = 1.0;
    }

    // 2. Bass voice
    const bassNote = track.bass[step % track.bass.length];
    if (bassNote > 0) {
      let bDur = track.isPlucked ? stepDur * 7.0 : stepDur * 1.75;
      let bType = (track.id === 'spy_5_4' || track.id === 'shadow_strings' || track.id === 'psy_jungle') ? 'sawtooth' : 'triangle';
      let bCut  = (track.id === 'psy_jungle') ? (780 + Math.sin(step * 0.35) * 340) : 680;
      _playTone(_midiToFreq(bassNote), time, bDur, bType, 0.26, bCut, 0);
      lastLevels[1] = 1.0;
    }

    // 3. Arpeggio / Pluck accompaniment
    const chord = track.arpChords[barIdx];
    if (chord && chord.length > 0) {
      if (track.isPlucked) {
        // Flowing 16th-note harp/lute arpeggio pattern
        const note = chord[inBar % chord.length];
        _playPluck(_midiToFreq(note), time, stepDur * 2.4, 0.13);
        lastLevels[2] = 0.85;
      } else if (track.arpStyle === 'psy') {
        // Swirling ping-pong psychedelic arpeggio with sweeping filter
        const idx  = (step % 6 < 4) ? (step % 4) : (6 - (step % 6));
        const note = chord[idx % chord.length];
        const cut  = 1600 + Math.sin(step * 0.25) * 900;
        _playTone(_midiToFreq(note), time, stepDur * 1.1, 'triangle', 0.10, cut, 6);
        lastLevels[2] = 0.88;
      } else if (track.id === 'dojo_sid' || track.arpStyle === 'sid') {
        // Iconic fast C64/SID arpeggio pulse on every 16th
        const note = chord[step % chord.length];
        _playTone(_midiToFreq(note), time, stepDur * 0.85, 'square', 0.065, 2800, 0);
        lastLevels[2] = 0.75;
      } else if (track.arpStyle === 'gfunk') {
        // Crisp West Coast staccato piano/clav chord stabs on every 8th note
        if (inBar % 2 === 0) {
          for (let n of chord) _playPluck(_midiToFreq(n), time, stepDur * 1.15, 0.095);
          lastLevels[2] = 0.95;
        }
      } else if (track.arpStyle === 'anthem') {
        // Lush warm pop-piano eighth-note chord pulse
        if (inBar % 2 === 0) {
          for (let n of chord) _playTone(_midiToFreq(n), time, stepDur * 1.9, 'triangle', 0.09, 2100, 0);
          lastLevels[2] = 0.85;
        }
      } else if (track.id === 'spy_5_4') {
        // Subtle tense spy off-beat chord stab on steps 3 and 8
        if (inBar === 3 || inBar === 8) {
          for (let n of chord) _playTone(_midiToFreq(n), time, stepDur * 0.9, 'sawtooth', 0.055, 1600, 0);
          lastLevels[2] = 0.8;
        }
      } else if (inBar % 2 === 1) {
        // Light off-beat arcade chiptune shimmer
        const note = chord[(inBar >> 1) % chord.length];
        _playTone(_midiToFreq(note), time, stepDur * 0.9, 'triangle', 0.08, 2200, 0);
        lastLevels[2] = 0.65;
      }
    }

    // 4. Percussion
    if (track.drums === 'rock') {
      if (inBar === 0 || inBar === 6 || inBar === 8 || inBar === 10) { _playKick(time, 0.34); lastLevels[3] = 1.0; }
      if (inBar === 4 || inBar === 12)                               { _playSnare(time, 0.22); lastLevels[3] = 0.9; }
      if (inBar % 2 === 0)                                           { _playHat(time, 0.08); }
    } else if (track.drums === 'polka') {
      if (inBar === 0 || inBar === 8)                                { _playKick(time, 0.30); lastLevels[3] = 1.0; }
      if (inBar === 4 || inBar === 12)                               { _playSnare(time, 0.18); lastLevels[3] = 0.85; }
      if (inBar % 2 === 1)                                           { _playHat(time, 0.06); }
    } else if (track.drums === 'spy54') {
      // 10-step 5/4 spy beat (3 + 3 + 2 + 2)
      if (inBar === 0 || inBar === 3 || inBar === 6)                 { _playKick(time, 0.32); lastLevels[3] = 1.0; }
      if (inBar === 4 || inBar === 8)                                { _playSnare(time, 0.20); lastLevels[3] = 0.9; }
      _playHat(time, inBar % 2 === 0 ? 0.08 : 0.045);
    } else if (track.drums === 'cinematic') {
      if (inBar === 0 || inBar === 10)                               { _playKick(time, 0.28); lastLevels[3] = 0.9; }
      if (inBar === 8)                                               { _playSnare(time, 0.10); lastLevels[3] = 0.6; }
      if (inBar % 4 === 2)                                           { _playHat(time, 0.04); }
    } else if (track.drums === 'anthem') {
      if (inBar === 0 || inBar === 3 || inBar === 8 || inBar === 10) { _playKick(time, 0.36); lastLevels[3] = 1.0; }
      if (inBar === 4 || inBar === 12)                               { _playSnare(time, 0.24); lastLevels[3] = 0.9; }
      if (inBar % 2 === 0)                                           { _playHat(time, 0.065); }
    } else if (track.drums === 'gfunk') {
      if (inBar === 0 || inBar === 7 || inBar === 10)                { _playKick(time, 0.38); lastLevels[3] = 1.0; }
      if (inBar === 4 || inBar === 12)                               { _playSnare(time, 0.26); lastLevels[3] = 0.95; }
      if (inBar % 2 === 0)                                           { _playHat(time, 0.075); }
    } else if (track.drums === 'march') {
      if (inBar === 0 || inBar === 4 || inBar === 8 || inBar === 12) { _playKick(time, 0.32); lastLevels[3] = 0.95; }
      if (inBar === 2 || inBar === 6 || inBar === 10 || inBar === 14 || inBar === 15) { _playSnare(time, 0.20); lastLevels[3] = 0.9; }
      _playHat(time, 0.05);
    } else if (track.drums === 'jungle') {
      // Syncopated tribal jungle groove + pitched conga/bongo hits!
      if (inBar === 0 || inBar === 6 || inBar === 10)                { _playKick(time, 0.35); lastLevels[3] = 1.0; }
      if (inBar === 4 || inBar === 12 || inBar === 15)               { _playSnare(time, inBar === 15 ? 0.14 : 0.22); lastLevels[3] = 0.9; }
      if (inBar === 3 || inBar === 7 || inBar === 11 || inBar === 14) {
        let congaFreq = (inBar === 3 || inBar === 11) ? 290 : 215;
        _playTone(congaFreq, time, 0.07, 'sine', 0.18, 900, 0);
      }
      _playHat(time, (inBar % 2 === 0) ? 0.065 : 0.035);
    }
  }

  function _scheduler() {
    if (!isPlaying || !currentTrackId || !ctx) return;
    const track = MUSIC_TRACKS[currentTrackId];
    if (!track) return;
    const stepDur = (60 / track.bpm) / track.stepsPerBeat;

    while (nextNoteTime < ctx.currentTime + 0.12) {
      _scheduleStep(track, currentStep, nextNoteTime);
      nextNoteTime += stepDur;
      currentStep = (currentStep + 1) % track.totalSteps;
    }
  }

  return {
    play(trackId) {
      if (!MUSIC_TRACKS[trackId]) return;
      _ensureContext();
      if (isPlaying && currentTrackId === trackId) return;
      this.stop();
      currentTrackId = trackId;
      currentStep    = 0;
      nextNoteTime   = ctx.currentTime + 0.04;
      isPlaying      = true;
      _scheduler();
      timerId = setInterval(_scheduler, 25);
    },
    stop() {
      isPlaying = false;
      if (timerId) { clearInterval(timerId); timerId = null; }
      lastLevels = [0, 0, 0, 0];
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
    },
    getState() {
      const track = currentTrackId ? MUSIC_TRACKS[currentTrackId] : null;
      return {
        isPlaying,
        trackId: currentTrackId,
        step: currentStep,
        totalSteps: track ? track.totalSteps : 1,
        levels: lastLevels.slice()
      };
    }
  };
})();
