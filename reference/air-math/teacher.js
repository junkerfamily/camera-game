// The teacher's voice. Her lines are recordings: teacher.mp3 holds every clip and teacher.json says where each one starts.
// After changing a line here, record it again:  ~/kokoro/venv/bin/python tools/teacher.py ~/kokoro
export const LINES = {
  hello:['Hi there, mathematician! Let\'s get those arms moving!', 'Welcome to class! Today we do math with our muscles!', 'Hello, superstar! Are you ready to chop some numbers?'],
  both:['Swipe a number with each hand!'],
  left:['Swipe a number with your left hand!'],
  right:['Now one with your right hand!'],
  yes:['Yes!', 'That\'s it!', 'You got it!', 'Wonderful!', 'Fantastic!', 'Super thinking!', 'Beautiful chop!', 'Nicely done!', 'Way to go!', 'Excellent!'],
  quick:['Wow, that was fast!', 'Lightning quick!'],
  streak:['You\'re on a roll!', 'Look at you go!', 'You\'re unstoppable!'],
  oops:['Ooh, so close! Try again!', 'Not quite. You can do this!', 'Good try! Take another look.'],
  glow:['That\'s okay! Chop the glowing one.', 'No problem! Go for the glowing one.'],
  learned:['Now you know it!', 'There it is!'],
  through:['Chop right through it!'],
  away:['Come on back! Step in front of the camera.'],
  perfect:['Perfect! Every single one! I am so proud of you!'],
  great:['Great work today! You should feel proud!'],
  keep:['You kept on trying, and that\'s how we learn!'],
  best:['And that\'s a brand new best!'],
  earned:['You earned'],
  what:['What\'s']
};
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const under100 = n => n < 20 ? ONES[n] : TENS[(n / 10 | 0) - 2] + (n % 10 ? '-' + ONES[n % 10] : '');
// A clip is named "words|tone": mid = more is coming, end = the last word.
export function number(n, tone){
  const p = []; if (n < 0) { p.push('negative'); n = -n; }
  if (n >= 1000) p.push('one thousand'); const h = (n % 1000) / 100 | 0; if (h) p.push(ONES[h] + ' hundred'); if (n % 100 || !n) p.push(under100(n % 100));
  return p.map((w, i) => `${w}|${i === p.length - 1 ? tone : 'mid'}`);
}
export const WORDS = { add:'plus', sub:'minus', mul:'times', div:'divided by' };
export const equation = (op, a, b, ans) => [...(ans === undefined ? LINES.what : []), ...number(a, 'mid'), `${WORDS[op]}|mid`, ...(ans === undefined ? number(b, 'end') : [...number(b, 'mid'), 'equals|mid', ...number(ans, 'end')])];
// Everything to record.
export function script(){
  const nums = [...Array(100).keys()].map(under100).concat(ONES.slice(1, 10).map(w => w + ' hundred'), 'one thousand'), out = [];
  for (const t of ['mid', 'end']) nums.forEach(w => out.push(`${w}|${t}`));
  return { words:[...out, 'negative|mid', 'equals|mid', 'points|end', ...Object.values(WORDS).map(w => w + '|mid')], lines:Object.values(LINES).flat() };
}

export class Teacher {
  constructor(){ this.on = true; this.last = {}; this.playing = []; this.log = []; }
  // Loads once. If it fails, the computer's own voice reads the same words.
  async load(ac, base = '.'){
    this.ac = ac; if (this.buf) return;
    try { const [m, j] = await Promise.all([fetch(base + '/teacher.mp3'), fetch(base + '/teacher.json')]); if (!m.ok || !j.ok) throw new Error('missing'); this.clips = await j.json(); this.buf = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await m.arrayBuffer()); }
    catch (e) { console.warn('The teacher\'s clips did not load', e); this.buf = null; }
  }
  get busy(){ return this.on && !!this.buf && this.playing.length > 0; }
  pick(kind){ const l = LINES[kind]; let i = Math.random() * l.length | 0; if (l.length > 1 && i === this.last[kind]) i = (i + 1) % l.length; this.last[kind] = i; return l[i]; }
  hush(){ for (const { s, v } of this.playing) { try { const t = this.ac.currentTime; v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(1, t); v.gain.linearRampToValueAtTime(0, t + .05); s.stop(t + .06); } catch {} } this.playing = []; window.speechSynthesis?.cancel(); }
  // say('yes', [clips]…): a string is a kind of line, an array is a list of clips. Speaking replaces whatever she was saying.
  say(...parts){
    if (!this.on) return; this.hush();
    const list = parts.flatMap(p => Array.isArray(p) ? p : [this.pick(p)]); this.log.push(list.join(' ')); if (this.log.length > 200) this.log.shift();
    if (!this.buf || list.some(c => !this.clips[c])) return this.computer(list);
    let at = this.ac.currentTime + .03;
    for (const c of list) {
      const [from, len] = this.clips[c], s = this.ac.createBufferSource(), v = this.ac.createGain(); s.buffer = this.buf; s.connect(v).connect(this.ac.destination); s.start(at, from, len); this.playing.push({ s, v });
      s.onended = () => { this.playing = this.playing.filter(p => p.s !== s); }; at += len + (c.includes('|') ? (/hundred|thousand|negative/.test(c) ? 0 : .03) : c === 'What\'s' || c === 'You earned' ? 0 : .14);
    }
    this.until = at;
  }
  computer(list){ if (!('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(list.map(c => c.split('|')[0]).join(' ')); u.pitch = 1.2; const v = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')); u.voice = v.find(v => /Samantha|Ava|Google US/.test(v.name)) || v.find(v => v.default) || null; speechSynthesis.speak(u); }
}
