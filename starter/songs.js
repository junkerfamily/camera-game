// Songs for the eight chimes. All of the tunes and words are old enough to be free for anyone to use.
// Notes: C D E F G A B are the chimes from the left, c is the high C. A number is how many beats it lasts (1 if left out).
// Words: one piece per note. A dash joins a piece to the next one, and | starts a new line. No words = show the note names.
// chords: the band's part when the song is played back. `per` is beats for each chord, `pickup` is beats before the first one.
export const SONGS = {
  twinkle:{ name:'Twinkle, Twinkle', beat:.5, per:2, pickup:0, notes:'C C G G A A G2 F F E E D D C2 G G F F E E D2 G G F F E E D2 C C G G A A G2 F F E E D D C2',
    words:'Twin- kle twin- kle lit- tle star | how I won- der what you are | Up a- bove the world so high | like a dia- mond in the sky | Twin- kle twin- kle lit- tle star | how I won- der what you are', chords:'C C F C F C G C C F C G C F C G C C F C F C G C' },
  mary:{ name:'Mary Had a Little Lamb', beat:.46, per:4, pickup:0, notes:'E D C D E E E2 D D D2 E G G2 E D C D E E E E D D E D C4',
    words:'Ma- ry had a lit- tle lamb | lit- tle lamb lit- tle lamb | Ma- ry had a lit- tle lamb its | fleece was white as snow', chords:'C C G C C C G C' },
  row:{ name:'Row, Row, Row Your Boat', beat:.24, per:6, pickup:0, notes:'C3 C3 C2 D E3 E2 D E2 F G6 c c c G G G E E E C C C G2 F E2 D C6',
    words:'Row row row your boat | gent- ly down the stream | mer- ri- ly mer- ri- ly mer- ri- ly mer- ri- ly | life is but a dream', chords:'C C C C C C G C' },
  jingle:{ name:'Jingle Bells', beat:.36, per:4, pickup:0, notes:'E E E2 E E E2 E G C1.5 D.5 E4 F F F1.5 F.5 F E E E.5 E.5 E D D E D2 G2 E E E2 E E E2 E G C1.5 D.5 E4 F F F1.5 F.5 F E E E.5 E.5 G G F D C4',
    words:'Jin- gle bells jin- gle bells | jin- gle all the way | Oh what fun it is to ride in a | one- horse o- pen sleigh hey | Jin- gle bells jin- gle bells | jin- gle all the way | Oh what fun it is to ride in a | one- horse o- pen sleigh', chords:'C C C C F C G G C C C C F C G C' },
  birthday:{ name:'Happy Birthday', beat:.55, per:3, pickup:1, flat:true, notes:'C.75 C.25 D C F E2 C.75 C.25 D C G F2 C.75 C.25 c A F E D B.75 B.25 A F G F2',
    words:'Hap- py birth- day to you | hap- py birth- day to you | hap- py birth- day dear some- one | hap- py birth- day to you', chords:'F C C F F Bb F F' },
  saints:{ name:'When the Saints', beat:.34, per:4, pickup:3, notes:'C E F G5 C E F G5 C E F G2 E2 C2 E2 D5 E E D C3 C E2 G G F2 E F G2 E2 C2 D2 C4',
    words:'Oh when the saints | go march- ing in | oh when the saints go march- ing in | Oh I want to be in that num- ber | when the saints go march- ing in', chords:'C C C C C C G G C C F C G C' },
  london:{ name:'London Bridge', beat:.42, per:4, pickup:0, notes:'G1.5 A.5 G F E F G2 D E F2 E F G2 G1.5 A.5 G F E F G2 D2 G2 E C3',
    words:'Lon- don Bridge is fall- ing down | fall- ing down fall- ing down | Lon- don Bridge is fall- ing down | my fair la- dy', chords:'C C G C C C G C' },
  ode:{ name:'Ode to Joy', beat:.44, per:4, pickup:0, notes:'E E F G G F E D C C D E E1.5 D.5 D2 E E F G G F E D C C D E D1.5 C.5 C2', lines:[8, 7, 8, 7], chords:'C G C G C G C C' }
};
export const SCALE = { name:'The scale', beat:.32, per:4, pickup:0, notes:'C D E F G A B c2 c B A G F E D C2', words:'Do Re Mi Fa Sol La Ti Do | Do Ti La Sol Fa Mi Re Do', chords:'C G F G C' };

export const NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'];
const PAD = { C:0, D:1, E:2, F:3, G:4, A:5, B:6, c:7 };
// Turns a song into { list:[{ pad, beats, at, word, line }], lines:[[note numbers]], beats }.
export function read(song){
  let at = 0; const list = song.notes.split(' ').map(t => { const n = { pad:PAD[t[0]], beats:+(t.slice(1) || 1), at }; at += n.beats; return n; });
  const lines = song.words ? song.words.split('|').map(l => l.trim().split(' ')) : song.lines.map(n => Array(n).fill(null)); let i = 0;
  return { list, beats:at, lines:lines.map((l, k) => l.map(w => { list[i].word = w ?? NAMES[list[i].pad]; list[i].line = k; return i++; })) };
}
