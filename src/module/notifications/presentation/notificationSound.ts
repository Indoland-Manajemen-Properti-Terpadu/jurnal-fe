const MUTED_KEY = 'notification_sound_muted';
let context: AudioContext | null = null;

export const isSoundMuted = (): boolean => {
  try {
    return localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
};
export const setSoundMuted = (muted: boolean): void => {
  try {
    localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
  } catch {
    // The current page still keeps the user's choice in component state.
  }
};

export const unlockSound = (): void => {
  if (typeof AudioContext === 'undefined') return;
  if (context) {
    context.resume().catch(() => undefined);
    return;
  }
  context = new AudioContext();
  context.resume().catch(() => undefined);
};

export const playNotificationSound = (): void => {
  if (isSoundMuted() || !context || context.state !== 'running') return;
  const current = context;
  [880, 1318.5].forEach((frequency, index) => {
    const start = current.currentTime + index * 0.14;
    const oscillator = current.createOscillator();
    const gain = current.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
    oscillator.connect(gain).connect(current.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.32);
  });
};
