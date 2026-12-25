// Hand gestures: turns a stream of hand positions into swipes, chops and touches.
// Speeds are in shoulder-widths a second, so they mean the same near the camera or far away.
export const SWIPE = 1.7, CHOP = 4, TOUCH = .45; // easy swipe, deliberate chop, seconds to count as a touch

export class Hand {
  constructor(color = '#fff'){ this.color = color; this.trail = []; this.seen = new WeakMap(); }
  // Call once a frame. `clock` is game time in seconds, `u` is one shoulder-width in canvas pixels.
  move(x, y, clock, u){
    const last = this.trail.at(-1); this.trail = this.trail.filter(t => clock - t.at < .3); this.trail.push({ x, y, at:clock });
    this.last = last && clock - last.at < .25 ? last : null; this.x = x; this.y = y; this.clock = clock;
    // Speed over a tenth of a second: the camera gives ~30 positions a second and the screen draws 60,
    // so speed from one drawn frame to the next jumps between zero and double.
    const from = this.trail.findLast(t => clock - t.at >= .09) || this.trail[0];
    this.speed = Math.hypot(x - from.x, y - from.y) / Math.max(.05, clock - from.at) / u; this.angle = Math.atan2(y - from.y, x - from.x);
  }
  lose(){ this.trail = []; this.last = null; }
  // What this hand is doing to a round target {x, y, r}: null, or { swipe, chop, up, held }.
  on(target, grow = 1.12){
    let s = this.seen.get(target); if (!s) this.seen.set(target, s = { armed:false, since:null });
    if (!this.last) return null;
    const { x, y, last } = this, dx = x - last.x, dy = y - last.y, len = Math.hypot(dx, dy);
    const t = len ? Math.max(0, Math.min(1, ((target.x - last.x) * dx + (target.y - last.y) * dy) / len ** 2)) : 0; // fast hands jump between frames, so test the whole path
    if (Math.hypot(last.x + dx * t - target.x, last.y + dy * t - target.y) >= target.r * grow) { s.armed = true; s.since = null; return null; }
    if (!s.armed) return null; // a target that appears under a hand waits for the hand to leave first
    s.since ??= this.clock; const held = this.clock - s.since, up = Math.sin(this.angle) < -.5;
    const past = (px, py) => (px - target.x) * Math.cos(this.angle) + (py - target.y) * Math.sin(this.angle);
    const through = past(last.x, last.y) <= 0 && past(x, y) > 0; // crossed the middle in this frame
    return { swipe:this.speed > SWIPE, chop:this.speed > CHOP && through && !up && held < .2, up, held };
  }
  draw(g, H, clock){
    const T = this.trail.filter(t => clock - t.at < .25); g.lineCap = 'round'; g.strokeStyle = this.color;
    for (let i = 1; i < T.length; i++) { const k = i / T.length; g.globalAlpha = k * .8; g.lineWidth = H * .03 * k; g.beginPath(); g.moveTo(T[i - 1].x, T[i - 1].y); g.lineTo(T[i].x, T[i].y); g.stroke(); }
    g.globalAlpha = 1; const p = T.at(-1); if (!p) return; g.beginPath(); g.arc(p.x, p.y, H * .02, 0, 7); g.fillStyle = this.color; g.fill(); g.lineWidth = H * .005; g.strokeStyle = '#111'; g.stroke();
  }
}
// The camera picture covers the canvas, so its edges can be cropped. Returns [x, y, scale].
export function toScreen(p, aspect, W, H){ const s = Math.max(H, W / aspect); return [(W - s * aspect) / 2 + p.x * s, (H - s) / 2 + p.y * s, s]; }
// Where the player is: middle of the shoulders, and `u`, one shoulder-width. Null when nobody is there.
export function player(cam, W, H){
  const b = cam.body; if (!b || performance.now() - cam.seenAt > 1200) return null;
  const [x, y, s] = toScreen(b.c, b.aspect, W, H); return { x, y, u:Math.max(H * .12, Math.min(H * .2, b.unit * s)) };
}
