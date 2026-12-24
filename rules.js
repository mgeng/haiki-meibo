// 決まりだけ（画面を持たない）。治す手ざわりの数字と、四人の日数。
(function (root) {
  'use strict';
  const HALF = 50, FULL = 100, DIM = 14; // 半分の線、満ちた光、消えかけ
  const PRESS = 1.5; // 二度目から、当て直すたびに減る光
  // need＝ふさがるまでの量、rate＝一秒に減る光、wave＝苦しみの波 [はじめ, 間, 長さ]
  const MEN = {
    katia: { rate: 8.5 },
    a: { name: 'ゴドウィン', wound: '腹の傷', days: 1, need: 38, rate: 13.5 },
    b: { name: 'イェンス', wound: '腹の傷', days: 2, need: 42, rate: 11, wave: [1.3, 1.7, 0.6] },
    c: { name: 'パスカル', wound: '胸の傷', days: 3, need: 43, rate: 10, wave: [1.0, 1.5, 0.7] },
    d: { name: 'ラースロー', wound: '太腿の傷と熱', days: 3, need: 45, rate: 12, wave: [0.9, 1.25, 0.55] },
  };
  // 一回の治療。step(秒, 押さえているか) を呼び続ける
  function heal({ rate, need, done = 0, wave = null, light = FULL }) {
    const s = { L: light, start: light, need, done, t: 0, held: false, presses: 0, over: 0, closed: done >= need, out: false, pain: 0, soon: 0, gave: 0 };
    s.step = (dt, hold) => {
      if (hold && !s.held && s.presses++) s.L -= PRESS;
      s.held = hold; s.t += hold || s.presses ? dt : 0;
      s.pain = s.soon = 0;
      if (wave) { const [a, gap, len] = wave, x = s.t - a; if (x > -0.35) { const m = ((x % (gap + len)) + gap + len) % (gap + len); if (x >= 0 && m < len) s.pain = 1; else if ((x < 0 ? -x : gap + len - m) < 0.35) s.soon = 1; } }
      if (!hold || s.out) return s;
      const d = rate * dt * (s.pain ? 1.8 : 1), h = rate * dt * (s.pain ? 0.3 : 1);
      s.L = Math.max(0, s.L - d); if (!s.closed) { s.done = Math.min(need, s.done + h); s.gave += h; if (s.done >= need) s.closed = true; }
      s.over = Math.max(0, HALF - s.L); if (s.L <= DIM) s.out = true; return s;
    };
    return s;
  }
  const tomorrow = L => L >= HALF ? FULL : Math.max(66, Math.round(FULL - (HALF - L) * 2)); // 線を越えたぶん、次の朝の光が小さい
  // 四人の日々
  const ward = o => o || { day: 32, light: FULL, niko: false, muri: 0, over: 0, men: ['a', 'b', 'c', 'd'].map(id => ({ id, days: MEN[id].days, done: 0, ok: false })) };
  const left = w => w.men.filter(m => !m.ok);
  function treat(w, id, s) { const m = w.men.find(x => x.id === id); m.done = s.done; if (s.closed) m.ok = true; else if (s.done >= MEN[id].need / 2) m.days = Math.max(m.days, 2); if (s.over > 0) w.over++; w.light = tomorrow(s.L); w.out = s.out; return m; }
  function night(w) { // 夜。起きたことを順に返す
    const ev = [], rest = left(w); if (w.out) { w.out = false; w.muri++; w.day += 3; w.light = FULL; ev.push({ t: 'dark' }); return ev; }
    let kept = null; if (w.niko && rest.length) { kept = rest.reduce((a, b) => b.days <= a.days ? b : a); ev.push({ t: 'niko', id: kept.id }); }
    for (const m of rest) if (m !== kept) m.days--;
    const bad = rest.filter(m => m.days <= 0); w.day++;
    if (bad.length) { for (const m of bad) { m.ok = true; m.days = 0; m.muri = true; } w.muri++; w.day += 3; w.light = FULL; ev.push({ t: 'muri', ids: bad.map(m => m.id) }); }
    return ev;
  }
  const need = (w, id) => id === 'd' && w.niko ? 41 : MEN[id].need; // 夜どおし冷やすと、熱が下がって治しやすい
  const KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'], kan = n => (n >= 20 ? KAN[n / 10 | 0] : '') + (n >= 10 ? '十' : '') + KAN[n % 10];
  root.Rules = { HALF, FULL, DIM, MEN, heal, tomorrow, ward, left, treat, night, need, kan };
})(globalThis);
