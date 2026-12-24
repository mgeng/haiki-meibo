// 音の係。場面の曲を替え、効果音と、治しているあいだの「うなり」を鳴らす。音が使えない所では、だまって何もしない。
(function (root) {
  'use strict';
  // notes＝[始まり, 音色, 高さ, 長さ, 大きさ, すべる秒]、noise＝[始まり, 長さ, 低い側, 高い側, 大きさ, 消える速さ]
  const DEF = {
    tan: { len: 0.2, gain: 0.18, notes: [[0, 'pluck', 69, 0.06, 112]] },
    mekuri: { len: 0.16, gain: 0.07, noise: [[0, 0.13, 1500, 7000, 1, 26]] },
    kami: { len: 0.4, gain: 0.16, noise: [[0, 0.16, 900, 6500, 0.8, 14], [0.14, 0.2, 1200, 8000, 1, 16]] },
    pen: { len: 0.42, gain: 0.12, noise: [[0, 0.09, 2500, 9000, 1, 18], [0.12, 0.14, 2200, 8000, 1, 14], [0.29, 0.1, 2500, 9000, 0.8, 22]] },
    tomaru: { len: 0.5, gain: 0.22, notes: [[0, 'thud', 41, 0.12, 112]], noise: [[0, 0.06, 100, 700, 0.5, 30]] },
    futa: { len: 0.45, gain: 0.34, notes: [[0, 'thud', 57, 0.05, 120], [0.05, 'thud', 50, 0.12, 116]], noise: [[0, 0.05, 700, 4000, 0.8, 50]] },
    han: { len: 1.2, gain: 0.5, notes: [[0, 'thud', 38, 0.3, 124]], noise: [[0, 0.12, 60, 1200, 1, 22]], low: [[0.04, 'thud', 31, 0.5, 120]] },
    suzu: { len: 0.8, gain: 0.12, notes: [[0, 'bell', 86, 0.2, 110]] },
    suzu1: { len: 1.8, gain: 0.26, notes: [[0, 'bell', 90, 1, 116]] },
    suzu2: { len: 2, gain: 0.28, notes: [[0, 'bell', 90, 0.2, 118], [0.34, 'bell', 90, 1, 118]] },
    nakama: { len: 1.8, gain: 0.24, notes: [[0, 'bell', 71, 0.15, 112], [0.16, 'bell', 74, 0.15, 112], [0.32, 'bell', 79, 1, 116]] },
    okiru: { len: 0.6, gain: 0.2, notes: [[0, 'pluck', 64, 0.1, 112], [0.12, 'pluck', 58, 0.3, 112]] },
    nemuru: { len: 2.4, gain: 0.2, notes: [[0, 'bell', 79, 0.3, 108], [0.35, 'bell', 74, 0.3, 106], [0.7, 'bell', 71, 1.2, 106]] },
    hikari: { len: 1.6, gain: 0.2, notes: [[0, 'bell', 76, 0.1, 106], [0.08, 'bell', 83, 0.1, 108], [0.16, 'bell', 88, 0.9, 110]] },
    hanasu: { len: 0.4, gain: 0.12, notes: [[0, 'pluck', 76, 0.05, 108], [0.05, 'pluck', 71, 0.2, 106]] },
    kachi: { len: 0.07, gain: 0.16, notes: [[0, 'pluck', 88, 0.02, 112]] },
    sen: { len: 1, gain: 0.3, notes: [[0, 'thud', 45, 0.1, 118], [0.1, 'reed', 52, 0.5, 112, 0.1]] },
    yoshi: { len: 1.4, gain: 0.2, notes: [[0, 'bell', 74, 0.12, 110], [0.12, 'bell', 79, 0.9, 112]] },
    fusagaru: { len: 2.4, gain: 0.3, notes: [[0, 'bell', 79, 0.1, 116], [0.09, 'bell', 83, 0.1, 116], [0.18, 'bell', 86, 0.1, 116], [0.27, 'bell', 91, 1.6, 120]], low: [[0.27, 'bell', 67, 1.6, 112]] },
    butsukaru: { len: 1.3, gain: 0.55, notes: [[0, 'thud', 33, 0.4, 126], [0.12, 'growl', 36, 0.5, 116, 0.15]], noise: [[0, 0.5, 60, 1600, 1, 8]] },
    tate: { len: 1.6, gain: 0.3, notes: [[0, 'bell', 55, 0.9, 120]], low: [[0, 'thud', 43, 0.2, 122]], noise: [[0, 0.08, 1500, 8000, 0.8, 30]] },
  };
  function render(core, P, d, sr) {
    const BLK = core.BLK, n = Math.ceil(d.len * sr / BLK) * BLK, a = new Float32Array(n), buf = new Float32Array(BLK);
    for (const list of [d.notes, d.low]) { if (!list) continue; const ch = new core.Fm(sr); let i = 0, stop = -1; for (let o = 0; o < n; o += BLK) { const t = o / sr; if (stop >= 0 && t >= stop) { ch.off(); stop = -1; } while (i < list.length && list[i][0] <= t) { const [, p, m, l, v, s] = list[i++]; ch.set(P[p]); ch.key(m, (127 - v) * 8, s || 0, false); stop = t + l; } buf.fill(0); if (ch.run(buf)) for (let k = 0; k < BLK; k++) a[o + k] += buf[k] * 0.5; } }
    let r = 0x1357; const rnd = () => { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; return (r >>> 0) / 2147483648 - 1; };
    for (const [t, l, lo, hi, amp, fall] of d.noise || []) { const kl = 1 - Math.exp(-6.283 * hi / sr), kh = 1 - Math.exp(-6.283 * lo / sr), at = Math.round(t * sr), m = Math.round(l * sr); let x = 0, y = 0; for (let i = 0; i < m && at + i < n; i++) { x += kl * (rnd() - x); y += kh * (x - y); a[at + i] += (x - y) * amp * 0.7 * Math.exp(-fall * i / sr) * Math.min(1, i / 60, (m - i) / 400); } }
    let top = 0; for (let i = 0; i < n; i++) { if (i > n - 900) a[i] *= (n - i) / 900; a[i] = Math.tanh(a[i]); top = Math.max(top, Math.abs(a[i])); } if (top > 0) for (let i = 0; i < n; i++) a[i] /= top; return a;
  }
  function create({ store, key = 'haiki-meibo.oto' }) {
    let on = true, awake = false, want = null, got = null, music = null, ctx = null, out = null, core = null, broken = false, h = null; const bank = {}; try { on = store.getItem(key) !== '0'; } catch { /* いつも「あり」から */ }
    const AC = root.AudioContext || root.webkitAudioContext;
    function open() { if (music || broken || !AC) return !!music; try { core = root.FMCore(); music = root.GameMusic.create({ core, songs: root.MusicSongs, volume: 0.72, AudioContext: function (o) { try { ctx = new AC({ ...o, latencyHint: 'interactive' }); } catch { ctx = new AC(); } out = ctx.createGain(); out.connect(ctx.destination); return ctx; } }); } catch { broken = true; music = null; } return !!music; }
    function sync(fade = 1) { if (!on || !awake || got === want || !open()) return; got = want; try { if (want) music.play(want, fade); else music.stop(fade); } catch { broken = true; } }
    const ready = () => on && ctx && ctx.state === 'running';
    function humOpen() { const g = ctx.createGain(), f = ctx.createBiquadFilter(), os = [[1, 'triangle', 0.5], [1.5, 'sine', 0.35], [2.01, 'sine', 0.22]].map(([k, type, v]) => { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = type; q.gain.value = v; o.connect(q); q.connect(f); o.start(); return { o, k }; }); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 900; f.connect(g); g.connect(out); return { g, f, os }; }
    let was = false; return {
      get on() { return on; },
      wake() { awake = true; if (!on) return; sync(); if (music) try { music.unlock(); if (ctx && ctx.state !== 'running') ctx.resume(); } catch { /* つぎに押したとき、また試す */ } },
      music(n, fade) { want = n; sync(fade); },
      toggle() { on = !on; try { store.setItem(key, on ? '1' : '0'); } catch { /* 今回だけ */ } if (music) try { music.setMuted(!on); } catch { broken = true; } if (on) sync(); else if (h) h.g.gain.value = 0; return on; },
      hum(hold, p = 0, warn = 0) { // 治るほど高く、線が近いほど濁る
        if (!ready()) return; if (!hold && !was) return; try { h = h || humOpen(); const t = ctx.currentTime; h.g.gain.setTargetAtTime(hold ? 0.075 : 0, t, hold ? 0.08 : 0.05); if (hold) { const f = 164.8 * Math.pow(2, p * 7 / 12); h.os.forEach(({ o, k }, i) => o.frequency.setTargetAtTime(f * k * (i === 1 ? 1 - warn * 0.055 : 1), t, 0.06)); h.f.frequency.setTargetAtTime(700 + p * 1500 + warn * 900, t, 0.08); } was = hold; } catch { /* 無くても遊べる */ }
      },
      sfx(name, { vol = 1, pitch = 1 } = {}) {
        if (!ready()) return; const d = DEF[name]; if (!d) return;
        try { if (!bank[name]) { const a = render(core, root.Neiro, d, ctx.sampleRate), b = ctx.createBuffer(1, a.length, ctx.sampleRate); b.getChannelData(0).set(a); bank[name] = b; } const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bank[name]; s.playbackRate.value = pitch; g.gain.value = d.gain * vol; s.connect(g); g.connect(out); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(); } catch { /* 音が出なくても、遊びは続ける */ }
      },
    };
  }
  root.Oto = { create, render, DEF };
})(globalThis);
