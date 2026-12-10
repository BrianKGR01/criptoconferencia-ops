'use client';

export function triggerAlertSignal(urgent: boolean = true) {
  if (typeof window === 'undefined') return;

  // Vibración móvil (Android / navegadores compatibles)
  if ('vibrate' in navigator) {
    try {
      navigator.vibrate(urgent ? [220, 100, 220, 100, 320] : [140, 80, 140]);
    } catch {
      // ignore
    }
  }

  // Señal sonora corta vía Web Audio API (sin archivos mp3 externos)
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = urgent ? [880, 1174, 880] : [660, 880];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.08, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.13);
    });
  } catch {
    // autoplay policy before user gesture
  }
}
