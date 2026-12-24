// この話のための曲。ひとつの旋律（M1＝北へ歩く、M2＝あたたまる）を、場面ごとに速さと楽器を変えて使う。
// 音色の表は万年LV1の音の仕組みから写した。曲はすべて新しい。
(function (root) {
  'use strict';
  // ── 音色 [AR, DR, SR, RR, SL, TL, KS, MUL, DT]
  const op = a => { const [ar, dr, sr, rr, sl, tl, ks, mul, dt] = a; return { ar, dr, sr, rr, sl, tl, ks, mul, dt }; };
  const V = (alg, fb, ops, more) => ({ alg, fb, op: ops.map(op), ...more });
  const P = {
    // 旋律
    brass: V(4, 6, [[20, 9, 0, 7, 1, 20, 0, 1, 2], [23, 8, 1, 8, 1, 3, 0, 1, 0], [22, 10, 0, 7, 2, 25, 0, 2, 6], [23, 8, 1, 8, 1, 7, 0, 1, 6]], { bright: 0.25, lfo: { hz: 5.7, pm: 13, wait: 0.2 } }),
    reed: V(4, 5, [[20, 8, 0, 7, 1, 25, 0, 1, 1], [21, 7, 1, 8, 1, 3, 0, 1, 0], [22, 9, 0, 7, 2, 30, 0, 3, 5], [21, 7, 1, 8, 1, 13, 0, 2, 5]], { bright: 0.25, lfo: { hz: 5.4, pm: 12, wait: 0.24 } }),
    flute: V(4, 3, [[17, 9, 0, 6, 2, 34, 0, 1, 1], [17, 6, 1, 7, 1, 3, 0, 1, 0], [24, 12, 2, 6, 4, 33, 0, 2, 5], [18, 7, 1, 7, 2, 13, 0, 1, 5]], { bright: 0.2, lfo: { hz: 4.9, pm: 12, am: 1.4, wait: 0.32 } }),
    bell: V(4, 1, [[31, 11, 5, 5, 5, 30, 1, 7, 1], [31, 10, 6, 6, 3, 13, 1, 2, 0], [31, 10, 5, 5, 5, 31, 1, 3, 5], [31, 9, 6, 6, 2, 4, 1, 1, 0]], { bright: 0.2 }),
    // 分散和音
    pluck: V(4, 4, [[31, 13, 6, 6, 5, 25, 1, 3, 1], [31, 11, 7, 7, 3, 6, 1, 1, 0], [31, 11, 6, 6, 5, 24, 1, 1, 5], [31, 11, 7, 7, 4, 8, 1, 1, 5]], { bright: 0.3 }),
    // 和音
    strings: V(4, 6, [[15, 5, 0, 5, 1, 25, 0, 1, 3], [13, 5, 0, 6, 1, 4, 0, 1, 1], [15, 5, 0, 5, 1, 29, 0, 2, 7], [12, 5, 0, 6, 1, 6, 0, 1, 7]], { bright: 0.15, lfo: { hz: 4.4, pm: 5, wait: 0.5 } }),
    air: V(4, 5, [[11, 4, 0, 4, 1, 33, 0, 1, 2], [11, 4, 0, 5, 1, 4, 0, 1, 1], [12, 5, 0, 4, 2, 36, 0, 2, 6], [10, 4, 0, 5, 1, 6, 0, 1, 6]], { bright: 0.15, lfo: { hz: 0.23, pm: 4, am: 2.2, wait: 0 } }),
    // 低音
    slap: V(4, 6, [[31, 12, 4, 8, 4, 15, 1, 1, 0], [31, 9, 5, 9, 2, 3, 1, 1, 0], [31, 14, 6, 9, 5, 16, 1, 3, 0], [31, 11, 6, 9, 4, 8, 1, 2, 0]], { bright: 0.3 }),
    drive: V(3, 6, [[31, 11, 3, 8, 3, 18, 1, 1, 1], [31, 12, 4, 8, 4, 26, 1, 2, 0], [31, 11, 4, 8, 4, 22, 1, 3, 0], [31, 9, 5, 9, 2, 3, 1, 1, 0]], { bright: 0.3 }),
    deep: V(4, 3, [[24, 9, 2, 6, 3, 24, 0, 1, 0], [22, 7, 3, 6, 3, 4, 0, 1, 0], [26, 11, 3, 6, 4, 27, 0, 2, 1], [22, 8, 3, 6, 4, 11, 0, 2, 0]], { bright: 0.2 }),
    // 矩形波
    sq: { dec: 85, sus: 34, rel: 260 }, sqLong: { dec: 9, sus: 10, rel: 160, att: 0.004, lfo: { hz: 5.6, pm: 10, wait: 0.2 } }, sqSoft: { dec: 34, sus: 40, rel: 90, att: 0.003 }, tick: { dec: 230, sus: 58, rel: 400 },
  };
  const B = 192; // 一小節
  // 和音＝[低音, 下から四つ]
  const CH = { Em: [40, 59, 64, 67, 71], D: [38, 57, 62, 66, 69], C: [36, 60, 64, 67, 71], G: [43, 59, 62, 67, 71], Am: [45, 57, 60, 64, 69], 'G/B': [47, 59, 62, 67, 74], B: [35, 59, 63, 66, 69], 'G/D': [38, 59, 62, 67, 71], Cadd: [36, 60, 62, 67, 71], E5: [40, 59, 64, 66, 71], C5: [36, 60, 64, 66, 71] };
  // 伴奏を作る。harp＝一小節の並び（0〜3、.は休み）、n＝刻み、oct＝高さ、bass＝低音の拍
  const back = (s, { harp = '', n = 24, oct = 0, hv = 98, bass = [[0, B]], bv = 104, pad = 100, up = 0 } = {}) => {
    const o = { bass: [], harp: [], pad1: [], pad2: [], pad3: [] }; let t = 0;
    for (const x of s.split(' ')) { const [name, k = 1] = x.split('*'), d = B * k, c = CH[name]; if (!c) throw new Error('和音 ' + name);
      for (const [a, l, u = 0, w = 0] of bass) if (a < d) o.bass.push({ t: t + a, d: Math.min(l, d - a) - 4, n: c[0] + u, v: bv + w });
      if (harp) for (let q = 0; q * n < d; q++) { const h = harp[q % harp.length]; if (h !== '.') o.harp.push({ t: t + q * n, d: n * 1.6 | 0, n: c[+h % 4 + 1] + 12 * (oct + (+h > 3)), v: hv + (q % 4 ? -5 : 2) }); }
      if (pad) for (let i = 1; i < 4; i++) o['pad' + i].push({ t, d: d - 3, n: c[i] + up, v: pad }); t += d; } return o; };
  const M1 = '| r4b8>d8e4g4 | f+4.e8d2 | <r4b8>d8e4d4 | <b2.r4 | r4a8b8>c4e4 | d4.<b8g2 | a4b4>c4<a4 | b2.r4 |';
  const M2 = '| d4g4b4.a8 | g4.f+8e2 | e4a4>c4.<b8 | a2.r4 | b4>d4e4.d8 | d4.<b8g4a4 | b4.a8g4f+4 | g2.r4 |';
  const C1 = 'Em D C G Am G/B C B', C2 = 'G C Am D G Em G/D*0.5 D*0.5 G';
  const T = (lead, pad = 'air', more = []) => [{ id: 'lead', type: 'fm', p: lead, o: 5, v: 112, db: -4, pan: 0.06, echo: 0.4 }, { id: 'sub', type: 'fm', p: 'bell', o: 5, v: 100, db: -11, pan: -0.3, echo: 0.4 }, { id: 'harp', type: 'fm', p: 'pluck', db: -10, pan: 0.32, echo: 0.35 }, { id: 'bass', type: 'fm', p: 'deep', db: -7 }, ...[1, 2, 3].map(i => ({ id: 'pad' + i, type: 'fm', p: pad, db: -16, pan: (i - 2) * 0.5, echo: 0.2 })), ...more];
  const E = { ticks: 36, fb: 0.36, wet: 0.5, hz: 3200 }, song = (id, name, bpm, db, tracks, order, sections, echo = E) => ({ id, name, bpm, db, echo, patches: P, tracks, order, sections });
  const beat = (bars, rows) => { const out = []; for (let b = 0; b < bars; b++) for (const d in rows) { const s = [].concat(rows[d]), r = s[b % s.length]; for (let k = 0; k < 16; k++) { const c = r[k]; if (c !== '.') out.push({ t: b * B + k * 12, d, v: { X: 116, x: 108, o: 98 }[c], pn: { tl: 0.35, th: -0.35 }[d] || 0 }); } } return out; };
  const S = {
    daimei: song('daimei', '廃棄名簿', 74, 4, T('flute'), ['i', '*', 'A', 'B'], {
      i: { bars: 2, ...back('Em C', { harp: '01232123' }) },
      A: { bars: 8, lead: M1, ...back(C1, { harp: '01232123' }) },
      B: { bars: 8, lead: M2, sub: '| r1 | r2.b4 | r1 | r4f+4a4>d4 | r1 | r2.<b4 | r1 | r4d4g4b4 |', ...back(C2, { harp: '01234321' }) } }),
    shizuka: song('shizuka', '砦の昼', 62, 8, T('bell'), ['*', 'A', 'B'], {
      A: { bars: 8, lead: '| r4b4>e2 | r2d4<b4 | r1 | r4g4b2 | r4a4>c2 | r2<b4g4 | r1 | r4f+4b2 |', ...back('Em D C G Am G/B C B', { harp: '0...2...', hv: 92, bv: 98 }) },
      B: { bars: 8, lead: '| r4g4b2 | r2g4e4 | r1 | r4a4>d2 | r4<b4>e2 | r2d4<b4 | r2a2 | g1 |', ...back('G Cadd Am D G Em D G', { harp: '0...2...', hv: 92, bv: 98 }) } }),
    nukumori: song('nukumori', 'ぬくもり', 86, 3, T('flute', 'strings'), ['*', 'A', 'B'], {
      A: { bars: 8, lead: M2, ...back(C2, { harp: '02132312', bass: [[0, 96], [96, 90, 12, -8]] }) },
      B: { bars: 8, lead: '| >e4.d8<b4g4 | a4.b8>c2 | d4.c8<b4g4 | a2.r4 | b4>d4g4.f+8 | e4.d8<b4a4 | b4.a8g4f+4 | g2.r4 |', sub: '| r4b4r2 | r4>c4r2 | r4<b4r2 | r4a4>d2 | r4<b4r2 | r4g4r2 | r1 | r4b4>d4g4 |', ...back('C Am G D G C G/D*0.5 D*0.5 G', { harp: '02132312', bass: [[0, 96], [96, 90, 12, -8]] }) } }),
    yasumi: song('yasumi', 'ひなた', 52, 7, T('bell'), ['*', 'A'], { A: { bars: 8, lead: '| d4g4b2 | g2e2 | e4a4>c2 | <a1 | b4>d4e2 | d2<g2 | b4a4g4f+4 | g1 |', ...back(C2, { harp: '01232123', oct: 0, hv: 86, bv: 94, pad: 97 }) } }, { ticks: 48, fb: 0.4, wet: 0.55, hz: 2600 }),
    naosu: song('naosu', '治す', 70, 10, T('air'), ['*', 'A', 'B'], {
      A: { bars: 4, ...back('E5 C5 E5 C5', { harp: '0132.132', oct: 1, hv: 90, bv: 100, pad: 102 }) },
      B: { bars: 4, sub: '| r2.b4 | r1 | r2.f+4 | r1 |', ...back('Am G/B Cadd B', { harp: '0132.132', oct: 1, hv: 90, bv: 100, pad: 102 }) } }),
    mon: song('mon', '門', 138, -1, T('brass', 'strings', [{ id: 'dr', type: 'drum', db: -7, echo: 0.1 }]), ['*', 'A', 'A2'], {
      A: { bars: 8, lead: M1, dr: beat(8, { bd: ['X...x...X..xx...', 'X...x...X...x.x.'], sd: ['....x.......x...'], tl: ['................', '..........x.x...'] }), ...back(C1, { harp: '00200020', n: 12, hv: 100, bass: [[0, 40], [48, 20], [72, 20], [96, 40], [144, 20], [168, 20]], bv: 112 }) },
      A2: { bars: 8, lead: '| e4.f+8g4e4 | f+4.g8a4f+4 | g4.a8b4g4 | b2.r4 | a4.g8e4c4 | d4.e8g4d4 | e4c4<a4>c4 | <b2.r4 |', dr: beat(8, { bd: ['X...x...X..xx...'], sd: ['....x.......x..x'], th: ['..x...x...x.....', '................'] }), ...back(C1, { harp: '00200020', n: 12, hv: 100, bass: [[0, 40], [48, 20], [72, 20], [96, 40], [144, 20], [168, 20]], bv: 112 }) } }, { ticks: 24, fb: 0.2, wet: 0.3, hz: 3000 }),
    yoru: song('yoru', '光の消えた夜', 50, 5, T('reed'), ['*', 'A'], { A: { bars: 8, lead: '| r1 | r4b4a4f+4 | r1 | <b1 | r1 | r4>e4d4<b4 | r1 | r1 |', ...back('Em D C5 B Am G/B C B', { harp: '0.......', hv: 90, bv: 100, pad: 103, up: -12 }) } }, { ticks: 48, fb: 0.45, wet: 0.6, hz: 2000 }),
  };
  // 効果音だけの音色
  Object.assign(P, {
    thud: V(4, 6, [[31, 17, 8, 9, 4, 14, 1, 1, 0], [31, 14, 9, 9, 3, 2, 1, 1, 0], [31, 18, 8, 9, 4, 18, 1, 3, 0], [31, 15, 9, 9, 3, 6, 1, 0, 0]]),
    growl: V(3, 7, [[26, 8, 2, 7, 1, 14, 0, 1, 2], [24, 8, 2, 7, 1, 20, 0, 1, 0], [24, 8, 2, 7, 1, 18, 0, 3, 5], [22, 7, 3, 7, 1, 3, 0, 1, 0]], { lfo: { hz: 11, pm: 40, am: 3, wait: 0 } }),
  });
  root.MusicSongs = S; root.Neiro = P;
})(globalThis);
