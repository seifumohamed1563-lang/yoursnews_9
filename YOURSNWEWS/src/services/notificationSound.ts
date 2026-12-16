// Pleasant Web Audio API notification chime with persistent mute preference

const SOUND_MUTE_KEY = 'gv_notification_sound_muted_v1';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isNotificationSoundMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setNotificationSoundMuted(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

export function playNotificationChime(
  kind: 'message' | 'activity' | 'live' = 'activity'
): void {
  if (isNotificationSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes =
      kind === 'message'
        ? [
            { freq: 659.25, start: 0, dur: 0.14, gain: 0.11 }, // E5
            { freq: 987.77, start: 0.085, dur: 0.24, gain: 0.13 }, // B5
          ]
        : kind === 'live'
        ? [
            { freq: 587.33, start: 0, dur: 0.12, gain: 0.1 }, // D5
            { freq: 880.0, start: 0.08, dur: 0.22, gain: 0.11 }, // A5
          ]
        : [
            { freq: 783.99, start: 0, dur: 0.12, gain: 0.09 }, // G5
            { freq: 1046.5, start: 0.075, dur: 0.22, gain: 0.11 }, // C6
          ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(
        note.gain,
        now + note.start + 0.015
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + note.start + note.dur
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
  } catch {
    // Ignore autoplay restriction before user interaction
  }
}
