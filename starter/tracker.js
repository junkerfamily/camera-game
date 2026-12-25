// Camera and body tracking. Everything runs on this computer; no video is saved or sent.
// Positions are mirrored, and measured in picture-heights: x runs 0..aspect, y runs 0..1 downward.
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
let landmarker = null, stamp = 0, lastFrame = -1, lastPos = null;
export const state = { body:null, seenAt:-1e9 };

async function loadModel(){
  let cache = null, res = null;
  try { cache = await caches.open('pose-model'); res = await cache.match(MODEL); } catch {}
  if (!res) {
    res = await fetch(MODEL);
    if (!res.ok) throw new Error('model ' + res.status);
    try { await cache?.put(MODEL, res.clone()); } catch {}
  }
  return new Uint8Array(await res.arrayBuffer());
}
export async function loadTracker(){
  if (landmarker) return;
  const { FilesetResolver, PoseLandmarker } = await import('./vendor/mediapipe/vision_bundle.mjs');
  const [files, model] = await Promise.all([FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm', location.href).href), loadModel()]);
  const make = delegate => PoseLandmarker.createFromOptions(files, { baseOptions:{ modelAssetBuffer:model.slice(), delegate }, runningMode:'VIDEO', numPoses:2 });
  try { landmarker = await make('GPU'); } catch { landmarker = await make('CPU'); }
}
export async function openCamera(video){
  if (!navigator.mediaDevices) throw Object.assign(new Error('no camera access here'), { name:'Insecure' });
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video:{ width:{ ideal:1280 }, height:{ ideal:720 }, facingMode:'user' }, audio:false });
  await video.play();
}
function toBody(lm, aspect){
  const p = i => ({ x:(1 - lm[i].x) * aspect, y:lm[i].y, v:lm[i].visibility ?? 1 }), L = p(11), R = p(12), hipY = (lm[23].y + lm[24].y) / 2;
  const c = { x:(L.x + R.x) / 2, y:(L.y + R.y) / 2 };
  const hand = (e, w) => ({ x:w.x + (w.x - e.x) * .3, y:w.y + (w.y - e.y) * .3 }); // a little past the wrist
  return { c, aspect, unit:Math.max(Math.hypot(L.x - R.x, L.y - R.y), .55 * Math.abs(hipY - c.y), .03), hands:[hand(p(13), p(15)), hand(p(14), p(16))], seen:Math.min(L.v, R.v) };
}
export function track(video, now){
  if (!landmarker || video.readyState < 2 || video.currentTime === lastFrame) return;
  lastFrame = video.currentTime; stamp = Math.max(stamp + 1, now); // the tracker needs times that always go up
  const aspect = video.videoWidth / video.videoHeight; let found;
  try { found = landmarker.detectForVideo(video, stamp).landmarks; }
  catch (e) { // a failed tracker stays failed, so start a fresh one
    console.error('Tracker restarted:', e.message.slice(0, 200));
    try { landmarker.close(); } catch {}
    landmarker = null; setTimeout(() => loadTracker().catch(() => {}), 500); return;
  }
  const all = found.map(l => toBody(l, aspect)).filter(b => b.seen > .5); if (!all.length) return;
  // If a helper is there too, stay with the person we were already following.
  const recent = lastPos && now - state.seenAt < 2500, score = b => recent ? Math.hypot(b.c.x - lastPos.x, b.c.y - lastPos.y) : Math.abs(b.c.x - aspect / 2) - b.unit;
  const b = all.sort((a, z) => score(a) - score(z))[0], was = now - state.seenAt < 700 && state.body;
  if (was) {
    const mix = (a, z, k) => ({ x:a.x + (z.x - a.x) * k, y:a.y + (z.y - a.y) * k });
    b.c = mix(was.c, b.c, .35); b.unit = was.unit + (b.unit - was.unit) * .12; b.hands = b.hands.map((h, i) => mix(was.hands[i], h, .7));
  }
  state.body = b; state.seenAt = now; lastPos = { ...b.c };
}
export const PROBLEMS = {
  NotAllowedError:'The camera is blocked, so you can play with the mouse. To use the camera, allow it in the address bar and refresh.',
  NotFoundError:'I can\'t find a camera, so you can play with the mouse.',
  NotReadableError:'Another app is using the camera. Close it and refresh, or play with the mouse.',
  Insecure:'This browser can\'t share the camera with this page, so you can play with the mouse.',
  other:'The hand tracking didn\'t load, so you can play with the mouse. The first time needs the internet.'
};
