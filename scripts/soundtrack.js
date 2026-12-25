// Place the approved, pre-looped instrumental at this path, then set enabled to true.
const soundtrack = { enabled: false, path: './assets/sushi-loop.mp3', volume: .09 };

export function installAudio(button, storage, announce) {
  const key = 'sushi.audio';
  let preferred = storage.get(key) === 'on';
  let audio;
  let ramp;
  let pauseTimer;
  let operation = 0;
  let context;
  let gain;

  function showPlaying(playing) {
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'Mute background audio' : 'Unmute background audio');
  }

  function fade(to, done = () => {}) {
    const duration = 280;
    cancelAnimationFrame(ramp);
    clearTimeout(pauseTimer);
    if (gain) {
      const now = context.currentTime;
      if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(now);
      else {
        const volume = gain.gain.value;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(volume, now);
      }
      gain.gain.linearRampToValueAtTime(to, now + duration / 1000);
      pauseTimer = setTimeout(done, duration);
      return;
    }
    const from = audio.volume;
    const start = performance.now();
    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      audio.volume = from + (to - from) * progress;
      if (progress < 1) ramp = requestAnimationFrame(step);
      else done();
    }
    ramp = requestAnimationFrame(step);
  }

  async function play() {
    const request = ++operation;
    clearTimeout(pauseTimer);
    cancelAnimationFrame(ramp);
    try {
      if (!audio) {
        audio = new Audio(soundtrack.path);
        audio.loop = true;
        if (window.AudioContext) {
          context = new AudioContext();
          gain = context.createGain();
          gain.gain.value = 0;
          context.createMediaElementSource(audio).connect(gain).connect(context.destination);
        } else audio.volume = 0;
      }
      await Promise.all([context?.resume(), audio.play()]);
      if (request !== operation) return;
      fade(soundtrack.volume);
      showPlaying(true);
    } catch {
      if (request !== operation) return;
      preferred = false;
      audio?.pause();
      showPlaying(false);
      announce('Background audio couldn’t be played.');
    }
  }

  button.addEventListener('click', () => {
    if (!soundtrack.enabled) {
      announce('Background audio isn’t available yet.');
      return;
    }
    preferred = !preferred || !audio;
    storage.set(key, preferred ? 'on' : 'off');
    if (preferred) void play();
    else {
      operation += 1;
      fade(0, () => audio.pause());
      showPlaying(false);
    }
  });

  function resumePreference(event) {
    if (!event.isTrusted || button.contains(event.target)) return;
    document.removeEventListener('click', resumePreference);
    if (preferred && !audio) void play();
  }

  if (soundtrack.enabled && preferred) document.addEventListener('click', resumePreference);
}
