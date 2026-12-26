// The game's voice. Every line is a recording: voice.mp3 holds the clips and voice.json says where each one starts.
// Change the lines here, then record them again (setup is at the top of tools/record-voice.py):
//   ~/kokoro/venv/bin/python tools/record-voice.py ~/kokoro
// A line with no recording is read by the computer's own voice, so the game works before you record.
export const LINES = {
  hello:['Hi there! Let\'s get those arms moving!', 'Hello, superstar! Are you ready to play?', 'Welcome! Let\'s have some fun!'],
  yes:['Yes!', 'You got it!', 'Wonderful!', 'Fantastic!', 'Nicely done!', 'Way to go!'],
  streak:['You\'re on a roll!', 'Look at you go!', 'You\'re unstoppable!'],
  oops:['Ooh, so close! Try again!', 'Good try! You can do this!'],
  away:['Come on back! Step in front of the camera.'],
  done:['You did it! Great work today!', 'All done! You should feel proud!'],
  again:['Do you want to play again?']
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
// Everything to record. For single words of your own, add 'word|mid' or 'word|end' to the list.
export function script(){
  const nums = [...Array(100).keys()].map(under100).concat(ONES.slice(1, 10).map(w => w + ' hundred'), 'one thousand'), out = [];
  for (const t of ['mid', 'end']) nums.forEach(w => out.push(`${w}|${t}`));
  return { words:[...out, 'negative|mid', 'points|end'], lines:Object.values(LINES).flat() };
}

export class Voice {
  constructor(){ this.on = true; this.last = {}; this.playing = []; this.log = []; }
  // Loads once. If it fails, the computer's own voice reads the same words.
  async load(ac, base = '.'){
    this.ac = ac; if (this.buf) return;
    try { const [m, j] = await Promise.all([fetch(base + '/voice.mp3'), fetch(base + '/voice.json')]); if (!m.ok || !j.ok) throw new Error('missing'); this.clips = await j.json(); this.buf = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await m.arrayBuffer()); }
    catch (e) { console.warn('The voice clips did not load', e); this.buf = null; }
  }
  get busy(){ return this.on && !!this.buf && this.playing.length > 0; }
  pick(kind){ const l = LINES[kind]; let i = Math.random() * l.length | 0; if (l.length > 1 && i === this.last[kind]) i = (i + 1) % l.length; this.last[kind] = i; return l[i]; }
  hush(){ for (const { s, v } of this.playing) { try { const t = this.ac.currentTime; v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(1, t); v.gain.linearRampToValueAtTime(0, t + .05); s.stop(t + .06); } catch {} } this.playing = []; window.speechSynthesis?.cancel(); }
  // say('yes', [clips]…): a string is a kind of line, an array is a list of clips. Speaking replaces whatever it was saying.
  say(...parts){
    if (!this.on) return; this.hush();
    const list = parts.flatMap(p => Array.isArray(p) ? p : [this.pick(p)]); this.log.push(list.join(' ')); if (this.log.length > 200) this.log.shift();
    if (!this.buf || list.some(c => !this.clips[c])) return this.computer(list);
    let at = this.ac.currentTime + .03;
    for (const c of list) {
      const [from, len] = this.clips[c], s = this.ac.createBufferSource(), v = this.ac.createGain(); s.buffer = this.buf; s.connect(v).connect(this.ac.destination); s.start(at, from, len); this.playing.push({ s, v });
      s.onended = () => { this.playing = this.playing.filter(p => p.s !== s); }; at += len + (c.includes('|') ? (/hundred|thousand|negative/.test(c) ? 0 : .03) : .14);
    }
    this.until = at;
  }
  computer(list){ if (!('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(list.map(c => c.split('|')[0]).join(' ')); u.pitch = 1.2; const v = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')); u.voice = v.find(v => /Samantha|Ava|Google US/.test(v.name)) || v.find(v => v.default) || null; speechSynthesis.speak(u); }
}
