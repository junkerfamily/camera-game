// A drawn person who stands in for the camera, so a game can be tested through the real tracker with nobody there.
// Load it in the page, then:  figure.install(() => ({ W, H }));  start the game;  await figure.chop(target)
// Targets are {x, y} in canvas pixels. Never ship this file.
window.figure = (() => {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  const L = (p, w, col) => { x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.lineWidth = w; x.strokeStyle = col; x.stroke(); };
  const rest = [[720, 520], [560, 520]], shoulder = i => [i ? 590 : 690, 330], REACH = 200; // hand 0 is on the picture's right, which the mirror shows on the screen's left
  let pos = rest.map(p => p.slice()), move = () => {}, dims, last = performance.now();
  const f = { present:true, rest, wait:ms => new Promise(r => setTimeout(r, ms)) };
  function draw(){
    x.fillStyle = '#c9c4b8'; x.fillRect(0, 0, 1280, 720); if (!f.present) return;
    L([[610, 510], [605, 710]], 46, '#26324f'); L([[670, 510], [675, 710]], 46, '#26324f'); x.fillStyle = '#b02f3a'; x.beginPath(); x.roundRect(575, 310, 130, 220, 30); x.fill();
    L([[640, 320], [640, 280]], 36, '#d9a07a'); x.fillStyle = '#e0a982'; x.beginPath(); x.ellipse(640, 245, 38, 50, 0, 0, 7); x.fill(); x.fillStyle = '#3a2415'; x.beginPath(); x.ellipse(640, 210, 42, 26, 0, 0, 7); x.fill();
    x.fillStyle = '#222'; for (const e of [625, 655]) { x.beginPath(); x.arc(e, 240, 4, 0, 7); x.fill(); } L([[627, 268], [653, 268]], 4, '#933');
    for (const i of [0, 1]) { // bend the elbow so each arm keeps a real length
      const s = i ? -1 : 1, o = shoulder(i), q = pos[i], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, len = Math.sqrt(Math.max(0, 105 * 105 - d * d / 4)), n = [-dy / d, dx / d], k = n[0] * s > 0 ? 1 : -1, e = [(o[0] + q[0]) / 2 + n[0] * k * len, (o[1] + q[1]) / 2 + n[1] * k * len];
      L([o, e, q], 30, '#b98262'); L([o, e, q], 24, '#d9a07a'); x.fillStyle = '#f0c09a'; x.beginPath(); x.arc(...q, 17, 0, 7); x.fill();
    }
  }
  f.install = getDims => { dims = getDims; navigator.mediaDevices.getUserMedia = async () => c.captureStream(30); setInterval(() => { const n = performance.now(); move((n - last) / 1000); last = n; draw(); }, 33); };
  // Canvas pixels to the drawn picture: undo the crop and the mirror.
  f.toPicture = p => { const { W, H } = dims(), s = Math.max(H / 720, W / 1280); return [1280 - (p.x - (W - 1280 * s) / 2) / s, (p.y - (H - 720 * s) / 2) / s]; };
  f.handFor = p => f.toPicture(p)[0] > 640 ? 0 : 1;
  // Move a hand in a straight line. 230 is a drift, 700 a quick reach, 900 a chop (picture pixels a second).
  f.glide = (i, to, speed) => new Promise(done => {
    const o = shoulder(i), d = Math.hypot(to[0] - o[0], to[1] - o[1]); if (d > REACH) to = [o[0] + (to[0] - o[0]) * REACH / d, o[1] + (to[1] - o[1]) * REACH / d]; // no farther than the arm
    move = dt => { const dx = to[0] - pos[i][0], dy = to[1] - pos[i][1], D = Math.hypot(dx, dy), st = speed * dt; if (D <= st) { pos[i] = to.slice(); move = () => {}; done(); } else pos[i] = [pos[i][0] + dx / D * st, pos[i][1] + dy / D * st]; };
  });
  // Wind up above the target, come down through it, and go back to rest.
  f.chop = async (p, speed = 900) => { const q = f.toPicture(p), i = f.handFor(p); await f.glide(i, [q[0], q[1] - 80], 700); await f.wait(200); await f.glide(i, [q[0], q[1] + 80], speed); await f.wait(100); await f.glide(i, rest[i], 900); await f.wait(80); };
  return f;
})();
