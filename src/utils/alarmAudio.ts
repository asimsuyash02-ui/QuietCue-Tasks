import type { AlarmTone } from '../types';

let sharedAudioCtx: AudioContext | null = null;
let ringIntervalId: number | null = null;
let audioPrimed = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx || audioPrimed) return;
  try {
    // Playing a 1-sample silent buffer inside a user gesture unlocks Web Audio reliably on iOS Safari
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    audioPrimed = true;
  } catch {
    // Ignore if blocked before gesture
  }
}

export function supportsVibration(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

function playNote(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playAlarmToneOnce(tone: AlarmTone): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (tone) {
    case 'chime':
      playNote(ctx, 523.25, 0, 0.35, 'sine', 0.24);
      playNote(ctx, 659.25, 0.16, 0.42, 'sine', 0.24);
      playNote(ctx, 783.99, 0.34, 0.55, 'sine', 0.2);
      break;
    case 'marimba':
      playNote(ctx, 440, 0, 0.18, 'triangle', 0.25);
      playNote(ctx, 554.37, 0.14, 0.18, 'triangle', 0.25);
      playNote(ctx, 659.25, 0.28, 0.2, 'triangle', 0.22);
      playNote(ctx, 880, 0.42, 0.36, 'triangle', 0.24);
      break;
    case 'bell':
      playNote(ctx, 1046.5, 0, 0.65, 'sine', 0.22);
      playNote(ctx, 2093, 0, 0.3, 'sine', 0.08);
      playNote(ctx, 1046.5, 0.42, 0.65, 'sine', 0.18);
      break;
    case 'pulse':
      playNote(ctx, 880, 0, 0.12, 'square', 0.09);
      playNote(ctx, 880, 0.18, 0.12, 'square', 0.09);
      playNote(ctx, 880, 0.36, 0.16, 'square', 0.11);
      break;
  }
}

export function triggerVibration(enabled: boolean): void {
  if (!enabled || !supportsVibration()) return;
  try {
    navigator.vibrate([300, 150, 300, 150, 450]);
  } catch {
    // Vibration may be blocked before user gesture
  }
}

export function startAlarmLoop(tone: AlarmTone, vibrate: boolean): void {
  stopAlarmLoop();
  playAlarmToneOnce(tone);
  triggerVibration(vibrate);
  ringIntervalId = window.setInterval(() => {
    playAlarmToneOnce(tone);
    triggerVibration(vibrate);
  }, 2400);
}

export function stopAlarmLoop(): void {
  if (ringIntervalId !== null) {
    window.clearInterval(ringIntervalId);
    ringIntervalId = null;
  }
  if (supportsVibration()) {
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore
    }
  }
}

export async function showAlarmNotification(
  title: string,
  body: string,
  tag: string,
): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const baseOptions: NotificationOptions = {
    body,
    tag,
    icon: '/apple-touch-icon.png',
    badge: '/pwa-192x192.png',
  };

  const richOptions: NotificationOptions & {
    vibrate?: number[];
    actions?: { action: string; title: string }[];
  } = {
    ...baseOptions,
    requireInteraction: true,
    ...(supportsVibration() ? { vibrate: [300, 150, 300, 150, 450] } : {}),
    actions: [
      { action: 'stop', title: 'Stop for now' },
      { action: 'snooze', title: 'Snooze 5m' },
    ],
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        try {
          await reg.showNotification(title, richOptions);
        } catch {
          // iOS Safari Web Push rejects unsupported options like actions/requireInteraction
          await reg.showNotification(title, baseOptions);
        }
        return;
      }
    }
    new Notification(title, baseOptions);
  } catch {
    // Fallback ignored if notification API restricted inside iframe or non-standalone iOS tab
  }
}
