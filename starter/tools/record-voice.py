"""Records everything in voice.js and packs it into voice.mp3 + voice.json. It runs on your own computer, with the free Kokoro voices.

Setup (once). It needs Python 3.10 to 3.13, node and ffmpeg:
  python3.13 -m venv ~/kokoro/venv && ~/kokoro/venv/bin/pip install kokoro-onnx soundfile
  Put kokoro-v1.0.onnx (326 MB) and voices-v1.0.bin (28 MB) in ~/kokoro, from
  https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Run in the game's folder:  ~/kokoro/venv/bin/python tools/record-voice.py ~/kokoro [voice]
Voices to try: af_bella (the default), af_heart, af_sarah, af_jessica, am_michael, am_fenrir. It takes about a minute.
"""
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from concurrent.futures import ProcessPoolExecutor
M = os.path.expanduser(sys.argv[1]); VOICE = sys.argv[2] if len(sys.argv) > 2 else 'af_bella'; SR = 24000
MARK = {'mid': ',', 'end': '!'}; K = None

def setup():
    global K
    import onnxruntime as rt
    from kokoro_onnx import Kokoro
    o = rt.SessionOptions(); o.intra_op_num_threads = 2
    K = Kokoro.from_session(rt.InferenceSession(f'{M}/kokoro-v1.0.onnx', o, providers=['CPUExecutionProvider']), f'{M}/voices-v1.0.bin')
def loud(a): return np.sqrt(np.convolve(a ** 2, np.ones(240) / 240, 'same'))
def finish(a, s, e, tail):
    a = a[max(0, s - 300):min(len(a), e + tail)].copy(); n = min(200, len(a) // 4); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    v = a[np.abs(a) > 0.02]; a *= 0.16 / np.sqrt(np.mean(v ** 2)); return np.tanh(a * 1.1) / 1.1
def line(text):
    a, _ = K.create(text, voice=VOICE, speed=1.04, lang='en-us'); on = np.where(loud(a) > 0.006)[0]; return [(text, finish(a, on[0], on[-1], 1400))]
# Words that lead into another word are a little quicker, with less quiet after them.
def word(key):
    w, tone = key.split('|'); a, _ = K.create(w.capitalize() + MARK[tone], voice=VOICE, speed=1.12 if tone == 'mid' else 1.0, lang='en-us')
    on = np.where(loud(a) > .006)[0]; return key, finish(a, on[0], on[-1], 300 if tone == 'mid' else 1300)

if __name__ == '__main__':
    s = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import {script} from './voice.js'; console.log(JSON.stringify(script()))"]))
    with ProcessPoolExecutor(5, initializer=setup) as p:
        done = p.map(word, s['words'], chunksize=4); clips = [c for q in p.map(line, s['lines']) for c in q] + list(done)
    if os.environ.get('CHECK'): np.savez(os.environ['CHECK'], **dict(clips))
    out, index, at = [np.zeros(SR // 4)], {}, .25
    for key, a in clips: index[key] = [round(at, 3), round(len(a) / SR, 3)]; out += [a, np.zeros(SR // 10)]; at += len(a) / SR + .1
    wav = tempfile.mktemp('.wav'); sf.write(wav, np.concatenate(out).astype(np.float32), SR)
    subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '40k', 'voice.mp3'])
    json.dump(index, open('voice.json', 'w'), separators=(',', ':'))
    print(VOICE, len(clips), 'clips', round(at), 'seconds', os.path.getsize('voice.mp3') // 1024, 'KB')
