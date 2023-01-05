let ctx = null;
let heartbeatGain = null;
let heartbeatOsc = null;
let heartbeatInterval = null;
let heartbeatActive = false;

function ensureContext() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
  return ctx;
}

function createNoise(duration, volume) {
  const ac = ensureContext();
  const bufferSize = ac.sampleRate * duration;
  const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * volume;
  }
  return buffer;
}

function playTone(freq, duration, type, volume, detune) {
  const ac = ensureContext();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  if (detune) osc.detune.value = detune;
  gain.gain.setValueAtTime(volume || 0.15, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime);
  osc.stop(ac.currentTime + duration);
}

export function init() {
  ensureContext();
}

export function playStep() {
  const ac = ensureContext();
  const buffer = createNoise(0.04, 0.08);
  const source = ac.createBufferSource();
  const gain = ac.createGain();
  const filter = ac.createBiquadFilter();
  source.buffer = buffer;
  filter.type = 'highpass';
  filter.frequency.value = 2000;
  gain.gain.setValueAtTime(0.06, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.04);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  source.start();
}

export function playCollect() {
  playTone(880, 0.12, 'sine', 0.15);
  setTimeout(() => playTone(1320, 0.15, 'sine', 0.12), 60);
  setTimeout(() => playTone(1760, 0.2, 'sine', 0.08), 130);
}

export function playDash() {
  const ac = ensureContext();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(200, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(800, ac.currentTime + 0.08);
  osc.frequency.exponentialRampToValueAtTime(100, ac.currentTime + 0.2);
  gain.gain.setValueAtTime(0.12, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.2);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime);
  osc.stop(ac.currentTime + 0.2);
}

export function playDetected() {
  playTone(440, 0.1, 'square', 0.2);
  setTimeout(() => playTone(330, 0.1, 'square', 0.18), 80);
  setTimeout(() => playTone(220, 0.15, 'square', 0.15), 160);
}

export function playDeath() {
  const ac = ensureContext();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(400, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(40, ac.currentTime + 0.8);
  gain.gain.setValueAtTime(0.2, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.8);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime);
  osc.stop(ac.currentTime + 0.8);

  const buffer = createNoise(0.6, 0.15);
  const source = ac.createBufferSource();
  const noiseGain = ac.createGain();
  source.buffer = buffer;
  noiseGain.gain.setValueAtTime(0.001, ac.currentTime);
  noiseGain.gain.linearRampToValueAtTime(0.15, ac.currentTime + 0.3);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.6);
  source.connect(noiseGain);
  noiseGain.connect(ac.destination);
  source.start(ac.currentTime + 0.2);
}

export function playLevelWin() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.25, 'sine', 0.12), i * 100);
  });
}

export function playMenuHover() {
  playTone(1200, 0.05, 'sine', 0.05);
}

export function playButtonClick() {
  playTone(600, 0.08, 'square', 0.08);
  setTimeout(() => playTone(900, 0.06, 'sine', 0.06), 40);
}

function doHeartbeat(rate, volume) {
  const ac = ensureContext();

  const osc1 = ac.createOscillator();
  const gain1 = ac.createGain();
  osc1.type = 'sine';
  osc1.frequency.value = 50;
  gain1.gain.setValueAtTime(volume, ac.currentTime);
  gain1.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.1);
  osc1.connect(gain1);
  gain1.connect(ac.destination);
  osc1.start(ac.currentTime);
  osc1.stop(ac.currentTime + 0.1);

  const osc2 = ac.createOscillator();
  const gain2 = ac.createGain();
  osc2.type = 'sine';
  osc2.frequency.value = 40;
  gain2.gain.setValueAtTime(volume * 0.7, ac.currentTime + 0.12);
  gain2.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.22);
  osc2.connect(gain2);
  gain2.connect(ac.destination);
  osc2.start(ac.currentTime + 0.12);
  osc2.stop(ac.currentTime + 0.22);
}

export function updateHeartbeat(proximity) {
  if (proximity < 0.1) {
    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
      heartbeatActive = false;
    }
    return;
  }

  const clampedProximity = Math.min(1, Math.max(0, proximity));
  const intervalMs = 800 - clampedProximity * 550;
  const volume = 0.05 + clampedProximity * 0.2;

  if (!heartbeatActive) {
    heartbeatActive = true;
    doHeartbeat(intervalMs, volume);
    heartbeatInterval = setInterval(() => doHeartbeat(intervalMs, volume), intervalMs);
  }
}

export function stopHeartbeat() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
  heartbeatActive = false;
}
