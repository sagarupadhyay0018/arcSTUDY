let context;
let noiseSource;
let outputGain;
let currentLevel = 0.22;
const sources = [];
const nodes = [];

function getContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) throw new Error('Web Audio is not supported in this browser.');
  if (!context) context = new AudioContext();
  return context;
}

function track(node, isSource = false) {
  nodes.push(node);
  if (isSource) sources.push(node);
  return node;
}

function addNoise(ctx, type) {
  const bufferSize = 2 * ctx.sampleRate;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    if (type === 'brown' || type === 'interstellar') {
      last = (last + (type === 'brown' ? 0.02 : 0.012) * white) / (type === 'brown' ? 1.02 : 1.012);
      data[i] = last * (type === 'brown' ? 3.5 : 5);
    } else if (type === 'focus') {
      last = 0.96 * last + 0.04 * white;
      data[i] = (white - last) * 1.8;
    } else data[i] = white;
  }
  const source = track(ctx.createBufferSource(), true); source.buffer = buffer; source.loop = true;
  const filter = track(ctx.createBiquadFilter());
  filter.type = type === 'brown' ? 'lowpass' : type === 'white' ? 'lowpass' : 'bandpass';
  filter.frequency.value = type === 'brown' ? 520 : type === 'focus' ? 1450 : type === 'interstellar' ? 420 : type === 'space' ? 850 : 7600;
  filter.Q.value = type === 'focus' ? 0.6 : 0.45;
  source.connect(filter); filter.connect(outputGain); source.start(); noiseSource = source;
}

function addOscillator(ctx, frequency, volume, detune = 0) {
  const osc = track(ctx.createOscillator(), true); const level = track(ctx.createGain());
  osc.type = 'sine'; osc.frequency.value = frequency; osc.detune.value = detune; level.gain.value = volume;
  osc.connect(level); level.connect(outputGain); osc.start();
}

function addSlowModulation(ctx, target, rate, depth) {
  const lfo = track(ctx.createOscillator(), true); const amount = track(ctx.createGain());
  lfo.frequency.value = rate; amount.gain.value = depth;
  lfo.connect(amount); amount.connect(target); lfo.start();
}

export async function startNoise(type, volume = 0.55) {
  stopNoise();
  const ctx = getContext();
  if (ctx.state === 'suspended') await ctx.resume();
  const levels = { white: 0.2, brown: 0.24, space: 0.26, interstellar: 0.24, focus: 0.16 };
  currentLevel = levels[type] || 0.2;
  outputGain = track(ctx.createGain()); outputGain.gain.value = 0;
  outputGain.connect(ctx.destination);
  addNoise(ctx, type);
  if (type === 'space') {
    const tone = track(ctx.createOscillator(), true); tone.type = 'sine'; tone.frequency.value = 118;
    const toneGain = track(ctx.createGain()); toneGain.gain.value = 0.09; tone.connect(toneGain); toneGain.connect(outputGain); tone.start();
    addSlowModulation(ctx, tone.frequency, 0.07, 12);
    addSlowModulation(ctx, outputGain.gain, 0.11, 0.012);
  }
  if (type === 'interstellar') {
    addOscillator(ctx, 55, 0.14, -4); addOscillator(ctx, 82.41, 0.1, 3); addOscillator(ctx, 110, 0.055, -2);
    addSlowModulation(ctx, outputGain.gain, 0.045, 0.016);
  }
  if (type === 'focus') addSlowModulation(ctx, outputGain.gain, 0.09, 0.009);
  outputGain.gain.setTargetAtTime(volume * currentLevel, ctx.currentTime, 0.55);
}

export function setVolume(value) {
  if (outputGain && context) outputGain.gain.setTargetAtTime(value * currentLevel, context.currentTime, 0.32);
}

export function stopNoise() {
  if (outputGain && context) outputGain.gain.setTargetAtTime(0, context.currentTime, 0.12);
  for (const source of sources) { try { source.stop(); } catch { /* already stopped */ } }
  sources.length = 0;
  for (const node of nodes) { try { node.disconnect(); } catch { /* already disconnected */ } }
  nodes.length = 0; noiseSource = null; outputGain = null;
}

export function closeAudio() { stopNoise(); if (context && context.state !== 'closed') context.close(); context = null; }
