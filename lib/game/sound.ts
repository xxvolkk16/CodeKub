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
