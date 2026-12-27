// Headless Node.js runtime verification of public/campus_dash.js + public/campus_dash.wasm
const fs = require('fs');
const path = require('path');

let drawCalls = 0;
let textCalls = 0;
let surfacesCreated = 0;

function makeCtx() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    textAlign: 'left',
    textBaseline: 'top',
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    setTransform() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    rect() {},
    ellipse() {},
    clip() {},
    fill() { drawCalls++; },
    stroke() { drawCalls++; },
    fillRect() { drawCalls++; },
    strokeRect() { drawCalls++; },
    drawImage() { drawCalls++; },
    setLineDash() {},
    createLinearGradient() { return { addColorStop() {} }; },
    fillText() { textCalls++; },
    measureText(s) { return { width: String(s).length * 7 }; }
  };
}

function makeCanvas(w, h) {
  const ctx = makeCtx();
  return { width: w || 1280, height: h || 760, getContext() { return ctx; } };
}

const storage = new Map();
global.window = {
  localStorage: {
    getItem: (k) => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v))
  }
};
global.document = {
  createElement(tag) {
    if (tag === 'canvas') { surfacesCreated++; return makeCanvas(1, 1); }
    return {};
  },
  getElementById() { return makeCanvas(1280, 760); }
};

// Emscripten ENVIRONMENT=web uses fetch() for .wasm; shim fetch for local file
const publicDir = path.resolve(__dirname, 'public');
global.fetch = async (url) => {
  const filePath = path.join(publicDir, path.basename(String(url)));
  const buf = fs.readFileSync(filePath);
  return {
    ok: true,
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  };
};

// Load modularized factory
const jsSrc = fs.readFileSync(path.join(publicDir, 'campus_dash.js'), 'utf8');
const factory = new Function(jsSrc + '\nreturn createCampusDash;')();

(async () => {
  const mod = await factory({
    canvas: makeCanvas(1280, 760),
    locateFile: (p) => path.join(publicDir, p)
  });

  mod._wasm_init(1280, 760);
  console.log('Init OK. Surfaces created:', surfacesCreated, 'Initial state:', mod._wasm_get_state());

  // 1. Title screen frame
  drawCalls = 0; textCalls = 0;
  mod._wasm_frame(0.016);
  console.log('Title frame -> drawCalls:', drawCalls, 'textCalls:', textCalls, 'state:', mod._wasm_get_state());

  // 2. Press Enter -> Character Select (state 1)
  mod._wasm_key_down(13);
  mod._wasm_key_up(13);
  drawCalls = 0; textCalls = 0;
  mod._wasm_frame(0.016);
  console.log('CharSelect frame -> drawCalls:', drawCalls, 'textCalls:', textCalls, 'state:', mod._wasm_get_state());

  // 3. Press Right then Enter -> Trip Select (state 2)
  mod._wasm_key_down(39); mod._wasm_key_up(39);
  mod._wasm_key_down(13); mod._wasm_key_up(13);
  drawCalls = 0; textCalls = 0;
  mod._wasm_frame(0.016);
  console.log('TripSelect frame -> drawCalls:', drawCalls, 'textCalls:', textCalls, 'state:', mod._wasm_get_state());

  // 4. Press Enter -> Countdown (state 3), step 2.1s -> Playing (state 4)
  mod._wasm_key_down(13); mod._wasm_key_up(13);
  console.log('After start -> state:', mod._wasm_get_state());
  for (let i = 0; i < 60; i++) mod._wasm_frame(0.04);
  console.log('After countdown -> state:', mod._wasm_get_state());

  // 5. Hold D + Shift and run 30 frames
  mod._wasm_key_down(68);
  mod._wasm_key_down(16);
  drawCalls = 0; textCalls = 0;
  for (let i = 0; i < 30; i++) mod._wasm_frame(0.016);
  console.log('Playing 30 frames -> drawCalls:', drawCalls, 'textCalls:', textCalls, 'state:', mod._wasm_get_state());

  // 6. Verify C++ WASM audio synthesizer produces non-zero finite PCM samples
  const ptr = mod._malloc(2048 * 4);
  mod._wasm_render_audio(ptr, 2048, 44100);
  const samples = mod.HEAPF32.subarray(ptr >> 2, (ptr >> 2) + 2048);
  let maxAmp = 0;
  let allFinite = true;
  for (let i = 0; i < samples.length; i++) {
    if (!Number.isFinite(samples[i])) allFinite = false;
    const a = Math.abs(samples[i]);
    if (a > maxAmp) maxAmp = a;
  }
  mod._free(ptr);
  console.log('Audio PCM -> allFinite:', allFinite, 'maxAmp:', maxAmp.toFixed(4));

  // 7. Pause (Esc -> state 5) and Resume (Esc -> state 4)
  mod._wasm_key_down(27); mod._wasm_key_up(27);
  mod._wasm_frame(0.016);
  const pausedState = mod._wasm_get_state();
  mod._wasm_key_down(27); mod._wasm_key_up(27);
  mod._wasm_frame(0.016);
  const resumedState = mod._wasm_get_state();
  console.log('Pause/Resume -> pausedState:', pausedState, 'resumedState:', resumedState);

  if (surfacesCreated < 2 || !allFinite || maxAmp < 0.001 || pausedState !== 5 || resumedState !== 4) {
    console.error('VERIFICATION FAILED');
    process.exit(1);
  }
  console.log('ALL WASM VERIFICATION CHECKS PASSED!');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
