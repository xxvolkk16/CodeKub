export type GameSoundEffect = 'pass' | 'retry' | 'badge' | 'bossHit' | 'bossDefeat';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainPeak = 0.08,
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Lightweight Web Audio API sound effects (0 KB external assets, offline-safe, toggleable).
 */
export function playGameSound(effect: GameSoundEffect, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (effect) {
      case 'pass':
        playTone(ctx, 523.25, 0, 0.14); // C5
        playTone(ctx, 659.25, 0.09, 0.16); // E5
        playTone(ctx, 783.99, 0.18, 0.24); // G5
        break;
      case 'retry':
        playTone(ctx, 330, 0, 0.12, 'sine', 0.05);
        playTone(ctx, 293.66, 0.1, 0.15, 'sine', 0.05);
        break;
      case 'badge':
        playTone(ctx, 587.33, 0, 0.12);
        playTone(ctx, 783.99, 0.09, 0.14);
        playTone(ctx, 1046.5, 0.18, 0.28);
        break;
      case 'bossHit':
        playTone(ctx, 220, 0, 0.1, 'square', 0.05);
        playTone(ctx, 440, 0.06, 0.14, 'triangle', 0.07);
        break;
      case 'bossDefeat':
        playTone(ctx, 523.25, 0, 0.12);
        playTone(ctx, 659.25, 0.09, 0.12);
        playTone(ctx, 783.99, 0.18, 0.14);
        playTone(ctx, 1046.5, 0.28, 0.35);
        break;
    }
  } catch {
    // Gracefully ignore audio playback errors
  }
}

// ---------------------------------------------------------------------------
// Cozy Pixel Town Ambient BGM Synth (soft lo-fi / music-box chord loop)
// ---------------------------------------------------------------------------

// Cmaj9 -> Fmaj7 -> Am7 -> G6 (calm 8-step bar progression)
const BGM_CHORDS: readonly (readonly number[])[] = [
  [261.63, 329.63, 392.0], // C4, E4, G4
  [174.61, 261.63, 329.63], // F3, C4, E4
  [220.0, 261.63, 329.63], // A3, C4, E4
  [196.0, 246.94, 329.63], // G3, B3, E4
];

// Gentle pentatonic music-box melody (null = soft rest)
const BGM_MELODY: readonly (number | null)[] = [
  523.25,
  null,
  659.25,
  587.33,
  523.25,
  null,
  440.0,
  null,
  523.25,
  587.33,
  659.25,
  null,
  783.99,
  null,
  659.25,
  587.33,
  523.25,
  null,
  440.0,
  523.25,
  587.33,
  null,
  659.25,
  null,
  587.33,
  null,
  523.25,
  440.0,
  392.0,
  null,
  440.0,
  null,
];

const BGM_STEP_MS = 430; // ~70 BPM eighth-note pulse
const BGM_MASTER_VOLUME = 0.045; // Very gentle ambient level

let bgmTimer: number | null = null;
let bgmStep = 0;
let bgmMasterGain: GainNode | null = null;
let bgmFilter: BiquadFilterNode | null = null;
let bgmRunning = false;

function ensureBgmBus(ctx: AudioContext): GainNode {
  if (bgmMasterGain && bgmFilter) {
    return bgmMasterGain;
  }

  bgmFilter = ctx.createBiquadFilter();
  bgmFilter.type = 'lowpass';
  bgmFilter.frequency.setValueAtTime(920, ctx.currentTime);
  bgmFilter.Q.setValueAtTime(0.7, ctx.currentTime);

  bgmMasterGain = ctx.createGain();
  bgmMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

  bgmFilter.connect(bgmMasterGain);
  bgmMasterGain.connect(ctx.destination);
  return bgmMasterGain;
}

function scheduleBgmStep(ctx: AudioContext): void {
  if (!bgmRunning || !bgmFilter) return;
  const now = ctx.currentTime;

  // Trigger a warm pad chord every 8 steps (1 bar)
  if (bgmStep % 8 === 0) {
    const chordIndex = Math.floor(bgmStep / 8) % BGM_CHORDS.length;
    const chord = BGM_CHORDS[chordIndex] ?? BGM_CHORDS[0]!;
    const chordDuration = (BGM_STEP_MS * 8) / 1000;

    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + chordDuration);

      osc.connect(gain);
      gain.connect(bgmFilter);

      osc.start(now);
      osc.stop(now + chordDuration + 0.05);
    }
  }

  // Trigger gentle music-box melody note
  const note = BGM_MELODY[bgmStep % BGM_MELODY.length];
  if (note) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(note, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

    osc.connect(gain);
    gain.connect(bgmFilter);

    osc.start(now);
    osc.stop(now + 0.85);
  }

  bgmStep = (bgmStep + 1) % BGM_MELODY.length;
}

export function startAmbientBgm(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    const bus = ensureBgmBus(ctx);
    const now = ctx.currentTime;

    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
    bus.gain.linearRampToValueAtTime(BGM_MASTER_VOLUME, now + 0.6);

    if (bgmRunning) return true;
    bgmRunning = true;

    scheduleBgmStep(ctx);
    bgmTimer = window.setInterval(() => {
      if (!bgmRunning || ctx.state !== 'running') return;
      scheduleBgmStep(ctx);
    }, BGM_STEP_MS);

    return true;
  } catch {
    return false;
  }
}

export function stopAmbientBgm(): void {
  bgmRunning = false;
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }

  if (sharedAudioContext && bgmMasterGain) {
    try {
      const now = sharedAudioContext.currentTime;
      bgmMasterGain.gain.cancelScheduledValues(now);
      bgmMasterGain.gain.setValueAtTime(Math.max(0.0001, bgmMasterGain.gain.value), now);
      bgmMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    } catch {
      // Ignore fade-out errors
    }
  }
}
