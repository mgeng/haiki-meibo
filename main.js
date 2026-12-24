// 画面と進行。全部を一枚の canvas に描く。start(env) に、絵・音・保存・時計を渡して動かす。
(function (root) {
  'use strict';
  const R = root.Rules, KO = root.Kotoba, W = 390, TAU = Math.PI * 2;
  const INK = '#15110f', PAPER = '#ece2cc', TEXT = '#f4ecdc', SUMI = '#2a211b', RED = '#c8412f', VIO = '#b48cff', GOLD = '#e8b95a', DIMT = '#b7aa98';
  const M = 'Shippori Mincho', KL = 'Klee One';
  const NOVEL = 'https://kakuyomu.jp/works/11054822668212184630'; // 原作のページ
  const COLOR = { ユリス: '#a9bfe0', 団長: '#d8b777', リゼ: '#9cc39a', カティア: '#ef8a73', セラフィナ: '#c9adff', ニコ: '#e6cf8d', オットー: '#cfcac0', ゴドウィン: '#d0b8a4', イェンス: '#d0b8a4', パスカル: '#d0b8a4', ラースロー: '#d0b8a4' };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

  function start(env) {
    const { canvas, ctx: c, sound: snd, store, load, still = false } = env, KEY = 'haiki-meibo.v1';
    let H = 760, now = 0, scene = null, hot = [], focus = -1, ptr = null, shakeT = 0, pics = {}, bgNow = null, bgOld = null, bgAt = 0, save = null, fadeAt = -9, rt = 0, lastT = 0, off = 0, conf = 0, U = KO.ja, T = U.story;
    const fresh = () => ({ at: 'danchou', lize: false, niko: false, k: { done: 0, light: 100, day: 1, over: 0 }, w: null });
    let g = fresh();
    function read() { try { const o = JSON.parse(store.getItem(KEY)); if (o && STEPS.some(s => s.id === o.at)) save = g = { ...fresh(), ...o, k: { ...fresh().k, ...o.k } }; } catch { /* 読めない記録は、無かったことにする */ } }
    // 言葉。選んだもの、#es のような住所の印、端末の言葉、の順で決める
    const LKEY = 'haiki-meibo.kotoba';
    function lang(id, keepIt) { U = KO[id] && KO[id].id ? KO[id] : KO.ja; T = U.story; memo.clear(); if (keepIt) try { store.setItem(LKEY, U.id); } catch { /* 今回だけ */ } env.onLang && env.onLang(U); }
    function pickLang() { let v = null; try { v = store.getItem(LKEY); } catch { /* 無い */ } const has = x => x && KO[x] && KO[x].id; const want = [env.hash, v, ...(env.prefer || []).slice(0, 1).map(x => String(x).slice(0, 2).toLowerCase())]; lang(want.find(has) || 'ja'); }
    const keep = () => { try { store.setItem(KEY, JSON.stringify(g)); } catch { /* 今回だけ */ } };
    const sfx = (n, o) => snd.sfx(n, o), pic = n => { if (!n) return null; if (!(n in pics)) { pics[n] = null; load(n, i => { pics[n] = i; }); } return pics[n]; };
    const tick = ms => { try { env.buzz && env.buzz(ms); } catch { /* 無い端末 */ } };

    // ── 描く道具
    const font = (s, f = M, w = 600) => { const q = f === KL ? U.font.KL : U.font.M; c.font = `${U.words && w === 600 && f !== KL ? 500 : w > 600 && U.words ? 800 : w} ${s}px "${q}", ${f === KL ? '"Klee", "Yu Kyokasho N",' : '"Hiragino Mincho ProN", "Yu Mincho",'} serif`; };
    const NG = '、。」』！？…ー）・ぁぃぅぇぉっゃゅょァィゥェォッャュョ', NE = '「『（';
    const memo = new Map();
    function wrap(s, w, size, f) { if (!U.words) return wrapJa(s, w, size, f); // 語で割る。終わりの行に短い語が一つ残るときは、少し幅をつめる
      let o = splitWords(s, w, size, f); if (o.length > 1) for (let k = 1; k < 6 && o[o.length - 1].length < 9; k++) { const q = splitWords(s, w - k * size, size, f); if (q.length > o.length) break; if (q[q.length - 1].length > o[o.length - 1].length) o = q; } return o;
    }
    function splitWords(s, w, size, f) {
      const k = size + f + w + s; let o = memo.get(k); if (o) return o; font(size, f); o = []; let l = '';
      for (const x of s.split(' ')) { const t = l ? l + ' ' + x : x; if (l && c.measureText(t).width > w) { o.push(l); l = x; } else l = t; } if (l) o.push(l); if (env.fontsReady()) memo.set(k, o); return o;
    }
    function wrapJa(s, w, size, f) { // 終わりの行が一、二字だけになるときは、少し幅をつめて割りなおす
      const o = split(s, w, size, f); if (o.length > 1 && o[o.length - 1].length < 4) for (let k = 1; k < 5; k++) { const q = split(s, w - k * size, size, f); if (q.length > o.length) break; if (q[q.length - 1].length > 3) return q; } return o;
    }
    function split(s, w, size, f) {
      const k = size + f + w + s; let o = memo.get(k); if (o) return o; font(size, f); o = []; let l = '';
      for (const ch of s) { if (c.measureText(l + ch).width > w && l) { if (NG.includes(ch)) { l += ch; continue; } let push = ''; while (l && NE.includes(l[l.length - 1])) { push = l[l.length - 1] + push; l = l.slice(0, -1); } o.push(l); l = push + ch; } else l += ch; }
      if (l) o.push(l); if (env.fontsReady()) memo.set(k, o); return o;
    }
    const text = (s, x, y, size, col, { f = M, a = 'left', w = 600, al = 1, sh = 0, mw = 0, two = 0 } = {}) => { font(size, f, w); if (U.words && mw) { const q = c.measureText(s).width; if (q > mw) { const z = size * mw / q; if (z >= (two ? 14.5 : 12.5) || !two) font(z, f, w); else { const o = wrap(s, mw, size, f); o.forEach((l, i) => text(l, x, y - (two < 0 ? 0 : o.length - 1 - i) * size * 1.25 + (two < 0 ? i * size * 1.25 : 0), size, col, { f, a, w, al, sh })); return; } } } c.textAlign = a; c.textBaseline = 'alphabetic'; if (al <= 0) return; c.globalAlpha *= al; if (sh) { c.shadowColor = 'rgba(8,5,4,.9)'; c.shadowBlur = sh; } c.fillStyle = col; c.fillText(s, x, y); c.shadowBlur = 0; if (al !== 1) c.globalAlpha /= al || 1; };
    const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
    const grad = (x0, y0, x1, y1, ...st) => { const q = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => q.addColorStop(o, k)); return q; };
    const glow = (x, y, r, col, al) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${al})`); q.addColorStop(0.35, `rgba(${col},${al * 0.45})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); };
    function cover(im, x, y, w, h, { ax = 0.5, ay = 0.5, z = 1 } = {}) { const s = Math.max(w / im.width, h / im.height) * z, iw = im.width * s, ih = im.height * s; c.drawImage(im, x + (w - iw) * ax, y + (h - ih) * ay, iw, ih); }
    function button(id, label, x, y, w, h, go, { hotc = false, small = false, sub = '' } = {}) {
      const on = ptr && ptr.id === id && ptr.in; c.save(); if (on) c.translate(0, 1.5);
      box(x, y, w, h, 5); c.fillStyle = hotc ? grad(0, y, 0, y + h, [0, '#8f2c22'], [1, '#6b1d18']) : 'rgba(33,26,23,.92)'; c.fill(); c.lineWidth = 1; c.strokeStyle = hotc ? '#e07a62' : '#7d6d5d'; c.stroke();
      text(label, x + w / 2, y + h / 2 + (sub ? 0 : 6) + (small ? -1 : 0), small ? 14 : 18, hotc ? '#fff3e4' : TEXT, { a: 'center' }); if (sub) text(sub, x + w / 2, y + h / 2 + 20, 13, hotc ? '#f0c9b8' : DIMT, { a: 'center' }); c.restore();
      hot.push({ id, label, x, y, w, h, go }); ring(id, x, y, w, h);
    }
    const ring = (id, x, y, w, h) => { if (focus >= 0 && hot[focus] && hot[focus].id === id) { box(x - 3, y - 3, w + 6, h + 6, 7); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); } };
    const link = (id, label, x, y, w, h) => { area(id, label, x, y, w, h, () => { sfx('tan'); env.open && env.open(NOVEL); }); hot[hot.length - 1].url = NOVEL; }; // 上に本物の <a> を重ねる
    const area = (id, label, x, y, w, h, go) => { hot.push({ id, label, x, y, w, h, go }); ring(id, x, y, w, h); };

    // ── 背景の絵。上に絵、下は暗くして文章を重ねる
    function setBg(n) { if (n === bgNow) return; bgOld = bgNow; bgNow = n; bgAt = now; pic(n); }
    function paint(n, al) {
      if (al <= 0) return; c.save(); c.globalAlpha = al; const h = Math.round(H * 0.8), im = n && pic(n);
      if (n === 'suisho') { c.fillStyle = grad(0, 0, 0, H, [0, '#231c2b'], [1, INK]); c.fillRect(0, 0, W, H); crystal(W / 2, H * 0.33, 118, scene.lightShow ?? 0.16, { bare: true }); }
      else if (im) { const z = still ? 1 : 1 + 0.045 * ease((now - bgAt) / 16); cover(im, 0, 0, W, h, { ay: 0, z }); }
      else { c.fillStyle = grad(0, 0, 0, h, [0, '#4a443f'], [0.6, '#2c2622'], [1, INK]); c.fillRect(0, 0, W, h); glow(W * 0.62, H * 0.2, 210, '230,200,160', 0.18); }
      if (n !== 'suisho') { c.globalAlpha = Math.min(1, al * 1.6); if (im) { c.fillStyle = grad(0, 0, 0, 84, [0, 'rgba(21,17,15,.62)'], [1, 'rgba(21,17,15,0)']); c.fillRect(0, 0, W, 84); } c.globalAlpha = im ? 1 : al; c.fillStyle = grad(0, h * 0.52, 0, h, [0, 'rgba(21,17,15,0)'], [0.62, 'rgba(21,17,15,.86)'], [1, INK]); c.fillRect(0, h * 0.52, W, H); }
      c.restore();
    }
    function drawBg() { c.fillStyle = INK; c.fillRect(0, 0, W, H); const k = ease((now - bgAt) / 0.7); if (k < 1 && bgOld !== bgNow) paint(bgOld, 1); paint(bgNow, k); }

    // ── 紙と判
    function paper(x, y, w, h, rot = 0) { c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 18; c.shadowOffsetY = 6; c.fillStyle = PAPER; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = 'transparent'; c.fillStyle = grad(-w / 2, -h / 2, w / 2, h / 2, [0, 'rgba(255,250,235,.5)'], [0.55, 'rgba(214,193,158,0)'], [1, 'rgba(160,125,85,.35)']); c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = 'rgba(120,90,60,.35)'; c.lineWidth = 1; c.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10); c.restore(); }
    function stampTool(x, y, lift, dim) { // 真鍮の印章。x,y は判の面の中心
      c.save(); c.translate(x, y); if (dim) c.globalAlpha *= 0.55; c.fillStyle = `rgba(20,10,5,${0.34 - lift * 0.2})`; c.beginPath(); c.ellipse(lift * 12, 8 + lift * 16, 31 + lift * 6, 13, 0, 0, TAU); c.fill(); c.translate(0, -lift * 18);
      const b = grad(-30, 0, 30, 0, [0, '#6f4c1c'], [0.28, '#f1d189'], [0.5, '#c0913f'], [0.8, '#8a6126'], [1, '#50340f']);
      c.fillStyle = b; box(-27, -14, 54, 20, 4); c.fill(); c.fillStyle = RED; c.fillRect(-26, 4, 52, 3.5); c.fillStyle = b; box(-20, -25, 40, 13, 4); c.fill();
      c.beginPath(); c.moveTo(-10, -24); c.bezierCurveTo(-6, -46, -18, -58, -14, -76); c.quadraticCurveTo(0, -90, 14, -76); c.bezierCurveTo(18, -58, 6, -46, 10, -24); c.closePath(); c.fillStyle = b; c.fill(); c.strokeStyle = 'rgba(50,28,8,.6)'; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.arc(0, -80, 4, 0, TAU); c.fillStyle = '#2b1a08'; c.fill(); c.strokeStyle = '#5d4a38'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -80); c.quadraticCurveTo(22, -104, 40, -84); c.stroke(); c.restore();
    }
    function seal(x, y, s, al = 1) { c.save(); c.translate(x, y); c.rotate(-0.05); c.globalAlpha *= al; c.strokeStyle = RED; c.lineWidth = 3; box(-s / 2, -s / 2, s, s, 5); c.stroke(); font(s * 0.36, M, 700); c.textAlign = 'center'; c.fillStyle = RED; if (U.seal.length > 1) { c.fillText(U.seal[0], 0, -s * 0.05); c.fillText(U.seal[1], 0, s * 0.34); } else { font(s * 0.62, M, 700); c.fillText(U.seal[0], 0, s * 0.2); } c.restore(); }

    // ── 水晶。丸い器に光が満ちていて、治すと水面が下がる。まん中の金の線が「半分」
    function crystal(x, y, r, lv, { bare = false, pain = 0, line = true, pulse = 0 } = {}) {
      const im = pic('suisho'), low = lv < 0.5; c.save();
      glow(x, y, r * (1.25 + lv * 0.9), pain ? '255,96,84' : '168,122,255', 0.10 + lv * 0.42 + pulse * 0.2);
      if (bare) { glow(x, y, r * 0.55, '210,180,255', 0.35 + Math.sin(now * 2) * 0.08); }
      else {
        c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#100c16'; c.fillRect(x - r, y - r, r * 2, r * 2);
        const top = y + r - lv * r * 2, wob = still ? 0 : 1; c.beginPath(); c.moveTo(x - r, y + r); c.lineTo(x - r, top); for (let i = 0; i <= 24; i++) c.lineTo(x - r + i * r / 12, top + wob * (Math.sin(i * 0.8 + now * 3.2) * 2.2 + Math.sin(i * 0.37 - now * 2.1) * 2)); c.lineTo(x + r, y + r); c.closePath();
        c.fillStyle = low ? grad(0, y - r, 0, y + r, [0, '#d9667a'], [1, '#6c2a86']) : grad(0, y - r, 0, y + r, [0, '#d9c4ff'], [0.5, '#9a6bff'], [1, '#5b2fc0']); c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1; c.restore();
      }
      if (im) { c.save(); c.globalAlpha = bare ? 0.95 : 0.8; const s = r * (bare ? 2.3 : 1.86); c.drawImage(im, x - s / 2, y - s / 2, s, s); c.restore(); if (!bare && lv > 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; glow(x, y - r * 0.12, r * 0.72, low ? '220,90,150' : '150,95,255', 0.18 + lv * 0.6 + pulse * 0.12); c.restore(); } if (bare) { c.save(); c.globalCompositeOperation = 'lighter'; glow(x, y - r * 0.05, r * 0.5, '150,90,255', 0.5 + Math.sin(now * 2) * 0.12); c.restore(); } }
      else { c.save(); c.translate(x, y); c.strokeStyle = 'rgba(235,225,255,.6)'; c.lineWidth = 1.5; const p = [[0, -0.78], [0.4, -0.3], [0.33, 0.5], [0, 0.8], [-0.36, 0.45], [-0.42, -0.25]].map(q => [q[0] * r, q[1] * r]); c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.fillStyle = 'rgba(230,220,255,.14)'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(...p[0]); c.lineTo(r * 0.05, r * 0.05); c.lineTo(...p[3]); c.moveTo(r * 0.05, r * 0.05); c.lineTo(...p[1]); c.moveTo(r * 0.05, r * 0.05); c.lineTo(...p[4]); c.stroke(); c.restore(); }
      if (!bare) { c.lineWidth = 2; c.strokeStyle = 'rgba(220,205,245,.55)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
        if (line) { const near = clamp(1 - Math.abs(lv - 0.5) / 0.14, 0, 1), k = near * (0.5 + 0.5 * Math.sin(now * 16)); c.strokeStyle = GOLD; c.lineWidth = 2 + k * 2; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(x - r - 12, y); c.lineTo(x + r + 12, y); c.stroke(); c.setLineDash([]); text(U.hanbun, x + r + 17, y + 5, 14, GOLD, { sh: 4 }); } }
      c.restore();
    }

    // ── 進み方
    let at = 0; const go = id => { at = STEPS.findIndex(s => s.id === id); g.at = id; keep(); enter(); };
    const next = () => { at++; g.at = STEPS[at].id; keep(); enter(); };
    function enter() { focus = -1; ptr = null; const s = STEPS[at]; scene = s.make(); fadeAt = now; say(); }
    const say = () => { env.say && scene && scene.aria && env.say(scene.aria()); };

    // 話の場面
    function talk(get, done, opt = {}) {
      let pages = get(), i = -1, t0 = 0, cur = null; const s = {
        lightShow: 0.16, open() { step(); }, relang() { pages = get(); const p = pages[i]; cur.lines = p.slice(typeof p[0] === 'object' ? 2 : 1); },
        aria: () => cur ? (cur.who ? U.names[cur.who] + U.colon : '') + cur.lines.join(U.sp) : '',
        tap() { if (now - t0 < 0.22) return; if (now - t0 < cur.lines.length * 0.28) { t0 = now - 9; return; } sfx('mekuri'); step(); },
        draw() {
          drawBg(); badges(); const k = now - t0, f = U.words ? 18.5 : 18, lh = U.words ? 26 : 31, w = W - (U.words ? 48 : 56); let rows = []; cur.lines.forEach((l, n) => { wrap(l, w, f, M).forEach(r => rows.push([r, n])); rows.push(null); }); rows.pop();
          let h = 0; for (const r of rows) h += r ? lh : 10; let y = Math.max(H * 0.62, Math.min(H * 0.70, H - 62 - h)) + 22;
          if (cur.who) { const col = COLOR[cur.who] || TEXT; text(U.names[cur.who], 24, y - 24, 15, col, { sh: 6 }); c.fillStyle = col; c.globalAlpha = 0.7; c.fillRect(24, y - 16, 26, 1.5); c.globalAlpha = 1; y += 8; }
          for (const r of rows) { if (!r) { y += 10; continue; } const a = still ? 1 : clamp((k - r[1] * 0.28) / 0.25, 0, 1); if (a > 0) text(r[0], 24, y, f, TEXT, { al: a, sh: 5 }); y += lh; }
          if (k > cur.lines.length * 0.28) { const b = still ? 0 : Math.sin(now * 4) * 2.5; c.fillStyle = GOLD; c.beginPath(); c.moveTo(W / 2 - 7, H - 34 + b); c.lineTo(W / 2 + 7, H - 34 + b); c.lineTo(W / 2, H - 25 + b); c.fill(); }
          area('next', U.tsugi, 0, 60, W, H - 60, () => s.tap()); if (!opt.noskip && pages.length - i > 2) skip(() => { while (i < pages.length - 1) step(true); step(); });
        },
      };
      function step(quiet) {
        i++; if (i >= pages.length) return done(); const p = pages[i], o = typeof p[0] === 'object' ? p[0] : null; cur = { who: p[o ? 1 : 0], lines: p.slice(o ? 2 : 1) }; t0 = now;
        if (o) { if (o.bg) setBg(o.bg); if (o.music) snd.music(o.music); if (o.sfx && !quiet) sfx(o.sfx); if (o.shake && !quiet) { shakeT = now; tick(40); } if (o.join) { g[o.join] = true; joinAt[o.join] = now; if (!quiet) sfx('nakama'); keep(); } if ('light' in o) s.lightShow = o.light; }
        if (i) say();
      }
      s.open(); return s;
    }
    const joinAt = {};
    function skip(go) { box(12, 18, 62, 28, 14); c.fillStyle = 'rgba(21,17,15,.6)'; c.fill(); text(U.tobasu, 43, 37, 14, '#e6dccb', { a: 'center', mw: 52 }); area('skip', U.tobasu, 0, 8, 84, 48, go); }
    function badges() { // 仲間のしるし
      let x = W - 98; for (const [k, col] of [['niko', '#e6cf8d'], ['lize', '#9cc39a']]) if (g[k]) { const q = clamp((now - (joinAt[k] ?? -9)) / 0.5, 0, 1); c.save(); c.translate(x, 32); c.scale(2 - q, 2 - q); c.globalAlpha = q; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fillStyle = 'rgba(21,17,15,.78)'; c.fill(); c.strokeStyle = col; c.lineWidth = 1.2; c.stroke(); if (U.shirushi) text(U.shirushi[k], 0, 5, 14, col, { a: 'center' }); else sign(k); c.restore(); x -= 36; }
    }
    function sign(k) { // 字のかわりの、小さな桶と鈴
      c.lineWidth = 1.5; c.lineJoin = 'round'; c.beginPath(); if (k === 'niko') { c.moveTo(-6, -2); c.lineTo(-4.5, 7); c.lineTo(4.5, 7); c.lineTo(6, -2); c.closePath(); c.moveTo(-6, -2); c.quadraticCurveTo(0, -13, 6, -2); } else { c.moveTo(-6.5, 4); c.quadraticCurveTo(-4, 2, -4, -2); c.quadraticCurveTo(-3.6, -6.5, 0, -6.5); c.quadraticCurveTo(3.6, -6.5, 4, -2); c.quadraticCurveTo(4, 2, 6.5, 4); c.closePath(); c.moveTo(1.8, 6.5); c.arc(0, 6.3, 1.8, 0, TAU); } c.stroke(); }
    function soundIcon() { gearIcon(); const x = W - 60, y = 32; c.save(); c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fillStyle = 'rgba(21,17,15,.6)'; c.fill(); c.globalAlpha = 0.9; c.strokeStyle = c.fillStyle = TEXT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 9, y - 3); c.lineTo(x - 5, y - 3); c.lineTo(x, y - 8); c.lineTo(x, y + 8); c.lineTo(x - 5, y + 3); c.lineTo(x - 9, y + 3); c.closePath(); c.fill(); c.beginPath(); if (snd.on) { c.arc(x + 1, y, 6, -0.9, 0.9); c.stroke(); } else { c.moveTo(x + 4, y - 4); c.lineTo(x + 11, y + 4); c.moveTo(x + 11, y - 4); c.lineTo(x + 4, y + 4); c.stroke(); } c.restore(); area('sound', snd.on ? U.otoKesu : U.otoDasu, W - 80, 8, 38, 48, () => { snd.toggle(); }); }
    function gearIcon() { const x = W - 24, y = 32; c.save(); c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fillStyle = 'rgba(21,17,15,.6)'; c.fill(); c.globalAlpha = 0.9; c.strokeStyle = TEXT; c.lineJoin = 'round'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; for (const [d, q] of [[-0.24, 6.4], [-0.15, 9], [0.15, 9], [0.24, 6.4]]) c.lineTo(x + Math.cos(a + d) * q, y + Math.sin(a + d) * q); } c.closePath(); c.stroke(); c.beginPath(); c.arc(x, y, 2.8, 0, TAU); c.stroke(); c.restore(); area('conf', U.conf, W - 42, 8, 42, 48, openConf); }

    // ── 設定。開いているあいだ、うしろの場面の時は止まる
    function openConf() { if (scene.up) scene.up(); conf = rt || 1e-6; focus = -1; ptr = null; sfx('tan'); env.say && env.say(U.conf); }
    function closeConf() { conf = 0; focus = -1; ptr = null; sfx('mekuri'); say(); }
    function drawConf() {
      const k = still ? 1 : ease((rt - conf) / 0.2), L = KO.list(), rows = Math.ceil(L.length / 2), h = 272 + rows * 58, x = 28, w = W - 56, y = (H - h) / 2, hw = (w - 48 - 12) / 2;
      hot = []; c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(12,9,8,.78)'; c.fillRect(0, 0, W, H); area('confbg', U.confClose, 0, 0, W, H, closeConf); area('confin', U.conf, x, y, w, h, () => {});
      box(x, y, w, h, 8); c.fillStyle = '#2a221e'; c.fill(); c.lineWidth = 1; c.strokeStyle = '#7d6d5d'; c.stroke(); text(U.conf, W / 2, y + 44, 22, '#fff6e6', { a: 'center', w: 700 }); let yy = y + 84;
      text(U.confKotoba, x + 24, yy, 15, DIMT); yy += 14; L.forEach((p, i) => { const u = U; pill('lang-' + p.id, p.label, x + 24 + (i % 2) * (hw + 12), yy + (i / 2 | 0) * 58, hw, p === u, () => { if (p === U) return; sfx('tan'); lang(p.id, true); if (scene.relang) scene.relang(); env.say && env.say(p.label); }, p); });
      yy += rows * 58 + 20; text(U.confOto, x + 24, yy, 15, DIMT); yy += 14; pill('oto-on', U.confAri, x + 24, yy, hw, snd.on, () => { if (!snd.on) { snd.toggle(); sfx('tan'); } }); pill('oto-off', U.confNashi, x + 36 + hw, yy, hw, !snd.on, () => { if (snd.on) snd.toggle(); });
      button('close', U.confClose, x + 24, yy + 68, w - 48, 48, closeConf); c.restore();
    }
    function pill(id, label, x, y, w, on, go, p) { box(x, y, w, 46, 5); c.fillStyle = on ? '#f4ecdc' : 'rgba(21,17,15,.55)'; c.fill(); c.lineWidth = 1; c.strokeStyle = on ? '#f4ecdc' : '#7d6d5d'; c.stroke(); const u = U; if (p) U = p; text(label, x + w / 2, y + 29, 17, on ? SUMI : TEXT, { a: 'center', mw: w - 12 }); U = u; area(id, label, x, y - 4, w, 54, go); }
    const handNote = (s, y, col = GOLD) => text(s, W / 2, y, 16, col, { a: 'center', sh: 6, mw: W - 36 });
    function finger(x, y, k) { c.save(); c.translate(x, y); c.globalAlpha = 0.85; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 12 + k * 14, 0, TAU); c.globalAlpha = 0.7 * (1 - k); c.stroke(); c.globalAlpha = 0.9; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); c.restore(); }

    // ── 題
    function title() {
      setBg('title'); snd.music('daimei'); let sure = false;
      return {
        aria: () => U.titleAria,
        draw() {
          c.fillStyle = INK; c.fillRect(0, 0, W, H); const im = pic('title'); if (im) cover(im, 0, 0, W, H * 0.9, { ay: 0.2 }); else { c.fillStyle = grad(0, 0, 0, H, [0, '#6f7480'], [0.45, '#3a3536'], [1, INK]); c.fillRect(0, 0, W, H); }
          c.fillStyle = grad(0, 0, 0, H * 0.36, [0, 'rgba(21,17,15,.62)'], [1, 'rgba(21,17,15,0)']); c.fillRect(0, 0, W, H * 0.36); c.fillStyle = grad(0, H * 0.55, 0, H * 0.88, [0, 'rgba(21,17,15,0)'], [1, INK]); c.fillRect(0, H * 0.55, W, H);
          const y = U.title.length > 1 ? Math.max(H * 0.145, 118) : H * 0.145; if (U.title.length > 1) { text(U.title[0], W / 2, y - 47, 29, '#fff6e6', { a: 'center', w: 800, sh: 12, mw: W - 40 }); text(U.title[1], W / 2, y + 3, 60, '#fff6e6', { a: 'center', w: 800, sh: 14, mw: W - 40 }); } else text(U.title[0], W / 2, y, 62, '#fff6e6', { a: 'center', w: 800, sh: 14 }); c.fillStyle = RED; c.fillRect(W / 2 - 126, y + 15, 252, 2); text(U.sub, W / 2, y + 42, 18, '#f1e4cf', { a: 'center', sh: 8, mw: W - 40 }); soundIcon();
          const can = !!save, b = H - 56; if (can) { button('go', U.tsuduki, 45, b - 118, 300, 54, () => { sfx('tan'); go(g.at); }, { hotc: true }); button('new', sure ? U.hontou : U.hajimekara, 45, b - 54, 300, 46, () => { if (!sure) { sure = true; sfx('tan'); return; } sfx('tan'); g = fresh(); save = g; go('danchou'); }, { small: true }); }
          else button('go', U.hajimeru, 45, b - 80, 300, 58, () => { sfx('tan'); g = fresh(); save = g; go('danchou'); }, { hotc: true });
          text(U.gensaku, W / 2, H - 32, 14, '#f1e4cf', { a: 'center', mw: W - 40 }); { const q = c.measureText(U.gensaku).width; c.fillStyle = 'rgba(241,228,207,.5)'; c.fillRect(W / 2 - q / 2, H - 27, q, 1); } link('gensaku', U.gensaku, 45, H - 50, 300, 32); text(U.oto, W / 2, H - 9, 12.5, DIMT, { a: 'center' });
        },
      };
    }

    // ── 1. 名簿を読んで、判を押さない
    function meibo() {
      setBg('danchou'); const ids = Object.keys(T.meibo), main = ['katia', 'lize', 'serafina'], read = {}; let open = null, openAt = 0, tries = 0, noteN = 0, noteAt = now, st = null, home, lidAt = -1, ended = false, shut = 0;
      const all = () => main.every(m => read[m]); const s = {
        aria: () => U.meiboAria,
        down(x, y) { if (lidAt < 0 && Math.hypot(x - st.x, y - 20 - st.y + 22) < 52) { st.drag = true; st.dx = x - st.x; st.dy = y - st.y; sfx('tan', { pitch: 0.8 }); return true; } },
        move(x, y) { if (!st.drag) return; const P = frame(); let nx = x - st.dx, ny = y - st.dy; const d = Math.hypot(nx - P.x, ny - P.y); st.wall = 0; if (d < 58) { const k = 58 / Math.max(d, 1); nx = P.x + (nx - P.x || 0.1) * k; ny = P.y + (ny - P.y || -1) * k; if (d < 1) ny = P.y - 58; st.wall = 1 - d / 58; if (!st.hit) { st.hit = true; tries++; sfx('tomaru'); tick(25); noteN = Math.min(tries - 1, 2); noteAt = now; } } st.x = clamp(nx, 30, W - 30); st.y = clamp(ny, 90, H - 20); },
        up() { if (st.drag) { st.drag = false; st.hit = false; st.wall = 0; st.back = now; st.bx = st.x; st.by = st.y; } },
        draw() {
          c.fillStyle = '#241a14'; c.fillRect(0, 0, W, H); const im = pic('danchou'), top = H * 0.27; if (im) { c.save(); c.beginPath(); c.rect(0, 0, W, top + 30); c.clip(); cover(im, 0, 0, W, top * 1.25, { ay: 0.12 }); c.restore(); } else { c.fillStyle = grad(0, 0, 0, top, [0, '#66594a'], [1, '#2d231c']); c.fillRect(0, 0, W, top + 20); }
          c.fillStyle = grad(0, top - 40, 0, top + 34, [0, 'rgba(36,26,20,0)'], [1, '#241a14']); c.fillRect(0, top - 40, W, 80);
          const px = 16, py = top - 6, pw = W - 32, ph = H - py - 16; paper(px, py, pw, ph); text(U.meibo, px + 20, py + 34, 20, SUMI, { w: 700 }); text(U.meiboN, px + pw - 20, py + 34, 16, SUMI, { a: 'right' });
          const rh = Math.min(38, (ph - 186) / 7.6), y0 = py + 50; ids.forEach((id, i) => {
            const y = y0 + i * rh, b = T.meibo[id], r = read[id]; c.strokeStyle = 'rgba(90,65,45,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + 16, y + rh); c.lineTo(px + pw - 16, y + rh); c.stroke();
            if (tries && !r && main.includes(id)) { c.fillStyle = `rgba(200,65,47,${0.07 + 0.07 * Math.sin(now * 4 + i)})`; c.fillRect(px + 12, y + 1, pw - 24, rh - 1); }
            text(b[0], px + 20, y + rh * 0.68, 15, SUMI); text(b[1], px + 178, y + rh * 0.68, 13, '#6b5847', { mw: 100 }); const tx = px + pw - 20, col = r ? '#a8937c' : '#7a2a20'; text(U.funou, tx, y + rh * 0.68, 15, col, { a: 'right' });
            if (r) { const k = ease((now - r) / 0.35); c.strokeStyle = '#2c3d63'; c.lineWidth = 2.2; c.beginPath(); font(15); const sw = U.words ? c.measureText(U.funou).width + 4 : 64; c.moveTo(tx - sw, y + rh * 0.56); c.lineTo(tx - sw + (sw + 4) * k, y + rh * 0.5); c.stroke(); }
            if (lidAt < 0) area('n' + i, U.yomu(b[0]), px + 8, y, pw - 16, rh, () => { open = id; openAt = now; if (!read[id]) read[id] = now; sfx('pen'); env.say && env.say(b.join(U.stop)); });
          });
          text(U.hoka, px + 20, y0 + 7 * rh + 21, 13, '#6b5847'); const P = frame(); c.strokeStyle = '#7a2a20'; c.lineWidth = 1.6; c.strokeRect(P.x - 32, P.y - 32, 64, 64); text(U.shokikan, P.x, P.y - 40, 13, SUMI, { a: 'center' });
          // 朱肉
          home = { x: px + 66, y: P.y + 6 }; if (!st) st = { ...home }; if (!st.drag && lidAt < 0) { const k = ease((now - (st.back ?? -9)) / 0.35); st.x = lerp(st.bx ?? home.x, home.x, k); st.y = lerp(st.by ?? home.y, home.y, k); }
          const ix = px + pw / 2 - 4, iy = P.y + 6; c.fillStyle = '#3a2418'; box(ix - 34, iy - 20, 68, 42, 6); c.fill(); c.fillStyle = '#a62c20'; box(ix - 29, iy - 16, 58, 32, 4); c.fill(); shut = lidAt < 0 ? 0 : ease((now - lidAt) / 0.3); c.fillStyle = grad(0, iy - 24, 0, iy + 22, [0, '#8a5a34'], [1, '#4e2f1a']); const ly = lerp(iy - 66, iy - 23, shut), lh = lerp(40, 46, shut); box(ix - 36, ly, 72, lh, 6); c.fill(); c.strokeStyle = 'rgba(255,220,170,.35)'; c.stroke();
          if (all() && lidAt < 0) { glow(ix, iy, 74 + Math.sin(now * 4) * 8, '255,190,90', 0.55); text(U.futa, ix, iy - 40, 14, '#fff0d8', { a: 'center', w: 700 }); area('lid', U.futaAria, ix - 50, iy - 76, 100, 112, () => { lidAt = now; sfx('futa'); tick(30); }); }
          if (!open) { const sh = st.wall ? Math.sin(now * 60) * 1.6 * st.wall : 0; stampTool(st.x + sh, st.y, st.drag ? 1 : 0); }
          if (!open && lidAt < 0) { const a = clamp((now - noteAt) * 4, 0, 1); c.fillStyle = 'rgba(21,17,15,.82)'; box(24, py - 46, W - 48, 36, 5); c.fill(); text(all() ? U.yonda : tries ? T.tomaru[noteN] : U.hakobu, W / 2, py - 22, 16, all() ? GOLD : TEXT, { a: 'center', al: a, mw: W - 64 }); if (!tries && now - noteAt > 1) { const k = (now * 0.5) % 1; finger(lerp(home.x, P.x - 40, ease(k * 1.3)), home.y - 20, k); } }
          if (open) { hot.length = 0; const b = T.meibo[open], k = ease((now - openAt) / 0.25), lines = [], gap = U.words ? 27 : 34; b.slice(2).forEach((l, i) => (U.words ? wrap(l, W - 92, 17, KL) : [l]).forEach(q => lines.push([q, i]))); const h = 120 + lines.length * gap, y = H * 0.5 - h / 2; c.fillStyle = `rgba(15,10,8,${0.62 * k})`; c.fillRect(0, 0, W, H); c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 14); paper(22, y, W - 44, h, -0.008); text(b[0], 46, y + 42, 21, SUMI, { w: 700 }); text(b[1], W - 46, y + 42, 14, '#6b5847', { a: 'right' }); c.strokeStyle = '#7a2a20'; c.lineWidth = 1; c.beginPath(); c.moveTo(44, y + 56); c.lineTo(W - 44, y + 56); c.stroke(); lines.forEach(([l, n], i) => text(l, 46, y + 90 + i * gap, 16, '#22335a', { f: KL, al: clamp((now - openAt - 0.2 - n * 0.22) / 0.2, 0, 1) })); c.restore(); text(U.tojiruTap, W / 2, y + h - 16, 13, '#7d6a57', { a: 'center' }); area('close', U.tojiru, 0, 0, W, H, () => { if (now - openAt > 0.35) { open = null; sfx('mekuri'); } }); }
          if (lidAt >= 0 && now - lidAt > 0.9 && !ended) { ended = true; next(); }
          soundIcon();
        },
      }; const frame = () => ({ x: W - 74, y: H - 62 }); st = { x: 82, y: H - 56 }; home = { ...st }; return s;
    }

    // ── 引き取る紙に、判を押す
    function hikitori() {
      let st = { x: 90, y: H - 70 }, hit = -1, done = false; const F = () => ({ x: W - 92, y: H * 0.58 }); return {
        aria: () => U.hikiAria,
        down(x, y) { if (hit < 0 && Math.hypot(x - st.x, y - st.y + 30) < 64) { st.drag = 1; st.dx = x - st.x; st.dy = y - st.y; sfx('tan', { pitch: 0.8 }); return true; } },
        move(x, y) { if (st.drag) { st.x = clamp(x - st.dx, 30, W - 30); st.y = clamp(y - st.dy, 90, H - 20); if (Math.hypot(st.x - F().x, st.y - F().y) < 20) press(); } },
        up() { if (st.drag) { st.drag = 0; if (Math.hypot(st.x - F().x, st.y - F().y) < 58) press(); } },
        draw() {
          c.fillStyle = '#241a14'; c.fillRect(0, 0, W, H); glow(W * 0.4, H * 0.2, 340, '255,214,160', 0.22); const y = H * 0.09, h = H * 0.63; paper(20, y, W - 40, h, 0.006); text(U.hiki, W / 2, y + 48, 26, SUMI, { a: 'center', w: 700 });
          text(U.hikiBun, 44, y + 88, 17, '#22335a', { f: KL, mw: W - 88 }); const lit = hit < 0 ? 0 : (now - hit - 0.35) * 26;
          for (let i = 0; i < 47; i++) { const x = 50 + (i % 12) * 26.4, yy = y + 118 + (i / 12 | 0) * 40, on = i < lit; c.fillStyle = on ? [RED, '#5b7f58', '#8a5fd0', '#b98a35', '#3f5f8f'][i % 5] : '#c3b59b'; box(x - 8, yy - 13, 17, 30, 2); c.fill(); if (on) { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 4, yy - 8, 9, 1.5); c.fillRect(x - 4, yy - 3, 9, 1.5); if (lit - i < 1 && i % 4 === 0 && hitN !== i) { hitN = i; sfx('suzu', { pitch: 0.8 + i / 60, vol: 0.5 }); } } }
          text(U.hikiNin, 44, F().y - 6, 14, '#6b5847'); text(U.yulis, 44, F().y + 20, 19, '#22335a', { f: KL }); c.strokeStyle = '#7a2a20'; c.lineWidth = 1.6; c.strokeRect(F().x - 34, F().y - 34, 68, 68);
          if (hit >= 0) { const k = clamp((now - hit) / 0.12, 0, 1); seal(F().x, F().y, 58 * lerp(1.35, 1, k), k); }
          if (hit < 0) { handNote(U.hikiOsu, H * 0.8); if (!st.drag) { const k = (now * 0.5) % 1; finger(lerp(st.x, F().x, ease(k * 1.3)), lerp(st.y - 20, F().y, ease(k * 1.3)), k); } area('press', U.osu, F().x - 40, F().y - 40, 80, 80, press); }
          const up = hit < 0 ? (st.drag ? 1 : 0) : clamp((now - hit - 0.18) * 3, 0, 1); stampTool(st.x, st.y + (hit < 0 ? 0 : up * 60), up, hit >= 0 && up >= 1);
          if (hit >= 0 && now - hit > 2.6) { handNote(U.hikiNatta, H * 0.8, TEXT); if (now - hit > 3 && !done) area('next', U.tsugi, 0, 0, W, H, () => { done = true; next(); }); if (now - hit > 3) { c.fillStyle = GOLD; c.beginPath(); c.moveTo(W / 2 - 7, H * 0.84); c.lineTo(W / 2 + 7, H * 0.84); c.lineTo(W / 2, H * 0.84 + 9); c.fill(); } }
          soundIcon();
        },
      };
      function press() { if (hit >= 0) return; hit = now; st.drag = 0; st.x = F().x; st.y = F().y; shakeT = now; sfx('han'); tick(60); snd.music('nukumori'); }
    }
    let hitN = -1;

    // ── 2. 四つ折りの紙をひらく
    function tegami() {
      let n = 0, t = now; setBg('umagoya'); return {
        aria: () => n < 2 ? U.kamiAria : T.tegami.join(U.sp),
        draw() {
          drawBg(); c.fillStyle = 'rgba(15,11,9,.62)'; c.fillRect(0, 0, W, H); const k = ease((now - t) / 0.4), w = n === 0 ? 150 : n === 1 ? lerp(150, 300, k) : 300, h = n < 2 ? 196 : lerp(196, 392, k), y = H * 0.44 - h / 2; paper(W / 2 - w / 2, y, w, h, n < 2 ? -0.03 * (1 - (n && k)) : 0);
          c.strokeStyle = 'rgba(120,88,55,.35)'; c.lineWidth = 1.5; c.beginPath(); if (n > 0) { c.moveTo(W / 2, y + 4); c.lineTo(W / 2, y + h - 4); } if (n > 1) { c.moveTo(W / 2 - w / 2 + 4, y + h / 2); c.lineTo(W / 2 + w / 2 - 4, y + h / 2); } c.stroke();
          if (n > 1) { T.tegami.forEach((l, i) => text(l, W / 2 - 118, y + 62 + i * 46, 21, '#26211c', { f: KL, mw: 250, al: clamp((now - t - 0.35 - i * 0.3) / 0.25, 0, 1) })); text(U.names.リゼ, W / 2 + 118, y + h - 26, 18, '#26211c', { f: KL, a: 'right', al: clamp((now - t - 2.3) * 3, 0, 1) }); }
          if (n < 2) { handNote(n ? U.kami2 : U.kami1, H * 0.8); finger(W / 2, H * 0.44, (now * 0.8) % 1); }
          if (n < 2 || now - t > 2.4) { if (n > 1) handNote(U.kamiNote, H * 0.8, TEXT); area('open', n < 2 ? U.kamiHiraku : U.tsugi, 0, 60, W, H - 60, () => { if (n < 2) { if (now - t < 0.3) return; n++; t = now; sfx('kami'); say(); } else next(); }); } soundIcon();
        },
      };
    }

    // ── 3. 何もさせない、何もしない
    function rest() {
      setBg('serafina-okite'); const home = () => ({ x: 322, y: H * 0.36 + 58 }); /* のばした手の先 */ let b = null, n = 0, line = null, lineAt = now, mode = 'bag', wait = 0, woke = 0, end = -1, prev = now; b = { ...home(), v: 0 }; let reach = now;
      return {
        aria: () => mode === 'bag' ? U.fukuroAria : U.matsuAria,
        down(x, y) { if (mode === 'wait' && end < 0) { if (wait > 0.6) { mode = 'bag'; n = 2; woke++; b = { ...home() }; reach = now; line = () => T.okita[0]; lineAt = now; wait = 0; sfx('okiru'); say(); } return true; } if (mode === 'bag' && Math.hypot(x - b.x, y - b.y) < 66) { b.drag = 1; b.dx = x - b.x; b.dy = y - b.y; sfx('kami', { pitch: 0.7 }); return true; } },
        move(x, y) { if (b.drag) { b.x = clamp(x - b.dx, 40, W - 40); b.y = clamp(y - b.dy, H * 0.3, H - 60); } },
        up() { if (!b.drag) return; b.drag = 0; const h = home(); if (Math.hypot(b.x - h.x, b.y - h.y) > 105) far(); },
        draw() {
          const dt = Math.min(0.1, now - prev); prev = now; drawBg(); const LEN = 10;
          if (mode === 'wait') { wait += dt; const k = ease((wait - 5.4) / 1.6), im = pic('serafina-nemuri'); if (im) paint('serafina-nemuri', k); else { c.fillStyle = `rgba(60,30,20,${0.35 * k})`; c.fillRect(0, 0, W, H); } }
          const y = H * 0.80; if (mode === 'bag') {
            if (b.go) { const k = ease((now - b.go) / 0.45); b.x = lerp(b.fx, b.tx, k); b.y = lerp(b.fy, b.ty, k); if (k >= 1) { b.go = 0; if (b.then) { const f = b.then; b.then = 0; f(); } } }
            const im = pic('fukuro'), s = 96; if (im) { c.save(); c.shadowColor = 'rgba(20,12,8,.6)'; c.shadowBlur = 12; c.shadowOffsetY = 6; c.drawImage(im, b.x - s / 2, b.y - s / 2, s, s); c.restore(); } else { c.fillStyle = '#a58a5e'; c.beginPath(); c.ellipse(b.x, b.y + 10, 34, 38, 0, 0, TAU); c.fill(); c.fillStyle = '#6f8a4e'; c.beginPath(); c.ellipse(b.x, b.y - 30, 16, 12, 0, 0, TAU); c.fill(); c.strokeStyle = '#6a4a2c'; c.lineWidth = 3; c.beginPath(); c.moveTo(b.x - 16, b.y - 22); c.lineTo(b.x + 16, b.y - 22); c.stroke(); }
            if (line) { text(U.names.セラフィナ, 24, y - 14, 15, COLOR.セラフィナ, { sh: 6 }); wrap(line(), W - 48, 18, M).forEach((l, i) => text(l, 24, y + 14 + i * (U.words ? 25 : 30), 18, TEXT, { sh: 5, al: clamp((now - lineAt) * 4, 0, 1) })); }
            if (!b.drag && !b.go) { const k = (now * 0.6) % 1; finger(lerp(b.x, 64, ease(k * 1.2)), lerp(b.y, H * 0.72, ease(k * 1.2)), k); } handNote(U.fukuro, H - 34);
            area('bag', U.fukuroOsu, b.x - 50, b.y - 50, 100, 100, () => { if (!b.go) far(); });
          } else {
            const i = Math.min(T.nemuri.length - 1, wait / (LEN / T.nemuri.length) | 0), q = wait % (LEN / T.nemuri.length); if (end < 0) { wrap(T.nemuri[i], W - 60, 18, M).forEach((l, j) => text(l, 24, y + j * (U.words ? 25 : 30), 18, TEXT, { sh: 5, al: clamp(q * 2, 0, 1) })); text(U.matsu, W / 2, H * 0.915, 19, '#fff3dc', { a: 'center', sh: 10 }); c.strokeStyle = 'rgba(255,243,220,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(95, H * 0.915 + 18); c.lineTo(295, H * 0.915 + 18); c.stroke(); c.strokeStyle = GOLD; c.beginPath(); c.moveTo(95, H * 0.915 + 18); c.lineTo(95 + 200 * clamp(wait / LEN, 0, 1), H * 0.915 + 18); c.stroke(); }
            if (wait > LEN && end < 0) { end = now; sfx('nemuru'); } if (end > 0) { text(U.nemutta, 24, y, 18, TEXT, { sh: 5 }); if (now - end > 1.2) area('next', U.tsugi, 0, 60, W, H - 60, next); if (now - end > 1.2) { c.fillStyle = GOLD; c.beginPath(); c.moveTo(W / 2 - 7, H - 34); c.lineTo(W / 2 + 7, H - 34); c.lineTo(W / 2, H - 25); c.fill(); } }
          }
          badges(); soundIcon();
        },
      };
      function slide(tx, ty, then) { b.fx = b.x; b.fy = b.y; b.tx = tx; b.ty = ty; b.go = now; b.then = then; }
      function said(i) { return () => T.fukuro[i]; }
      function far() { sfx('kami'); n++; line = n < 3 && T.fukuro[n] ? said(n) : null; lineAt = now; const back = n < 3; slide(n % 2 ? 56 : W - 56, H * 0.74, back ? () => { setTimeoutG(0.55, () => { line = said(n); lineAt = now; slide(home().x, home().y); say(); }); } : () => { mode = 'wait'; wait = 0; line = null; snd.music('yasumi'); say(); }); }
    }
    const timers = []; const setTimeoutG = (s, f) => timers.push([now + s, f, scene]);

    // ── 4・5. 治す。押さえると光が流れ、離すと止まる
    function healScene({ id, need, done, light, base = 0, span = 1, first = false, ato = false, goal = 0, face = null, who, end }) {
      const r = R.MEN[id], s = R.heal({ rate: r.rate, wave: r.wave, need, done, light }); let hold = false, prev = now, motes = [], over = -1, shown = 0, said = '', saidAt = 0, closedAt = -1, crossed = false, cnt = 90, relAt = -1, idle = now, lastTick = 0, verdict = () => '', fine = false; setBg(null); snd.music('naosu'); if (id === 'katia') { pic('ude-ishi'); pic('ude-hada'); }
      const cy = () => H * 0.245, cr = () => Math.min(104, H * 0.135), py = () => H * 0.715, prog = () => clamp(base + span * (s.done - done) / Math.max(1e-6, need - done), 0, 1);
      const me = {
        heal: s, hold: v => { hold = v; }, aria: () => U.naosuAria(who()),
        down(x, y) { if (over >= 0 || y < 56) return; hold = true; relAt = -1; sfx('hikari', { vol: 0.5 }); return true; },
        up() { if (hold) { hold = false; release(); } },
        draw() {
          const dt = Math.min(0.05, now - prev); prev = now; if (over < 0) s.step(dt, hold); shown = lerp(shown, prog(), 0.25); const p = shown, lv = s.L / 100, pain = hold && s.pain;
          c.fillStyle = grad(0, 0, 0, H, [0, '#1c1525'], [0.5, '#17121a'], [1, '#120e0d']); c.fillRect(0, 0, W, H); const yy = py() + (pain ? Math.sin(now * 50) * 2 : 0);
          if (id === 'katia') arm(yy, p); else { const im = pic(face), q = Math.min(W, H * 0.5); c.save(); const top = yy - q * 0.66; if (im) c.drawImage(im, W / 2 - q / 2, top, q, q); else { c.fillStyle = '#4b3f38'; c.beginPath(); c.arc(W / 2, yy, q * 0.3, 0, TAU); c.fill(); } c.restore(); vignette(yy - q * 0.16, q); if (pain) { c.fillStyle = 'rgba(150,30,20,.22)'; c.fillRect(0, H * 0.42, W, H); } }
          wound(yy, p, pain); flow(dt, yy, pain); crystal(W / 2, cy(), cr(), lv, { pain, pulse: hold ? 0.5 + 0.5 * Math.sin(now * 9) : 0 });
          snd.hum && snd.hum(hold && over < 0, p, pain ? 1 : clamp(1 - (s.L - 50) / 14, 0, 1)); if (hold && s.L < 62 && s.L > 50 && now - lastTick > 0.16 + (s.L - 50) * 0.012) { lastTick = now; sfx('kachi', { pitch: 1 + (62 - s.L) * 0.03 }); tick(8); }
          text(who(), 20, 38, 16, TEXT, { sh: 5, mw: W - 112 });
          if (s.closed && closedAt < 0) { closedAt = now; sfx('fusagaru'); tick(30); }
          if (!crossed && s.L < 50) { crossed = true; sfx('sen'); tick(50); note('ユリス', ato && !s.closed ? 'hyaku' : 'sen'); }
          if (ato && !crossed && s.L < 57 && said !== 'ato') note('セラフィナ', 'ato');
          if (s.out && over < 0) { hold = false; finish('kieta'); }
          if (closedAt > 0 && hold && now - closedAt > 0.5 && !crossed && said !== 'fusagari') note('ユリス', 'fusagari');
          if (said || over >= 0) { const y = H * 0.475, al = over >= 0 ? clamp((now - over) * 3, 0, 1) : clamp((now - saidAt) * 5, 0, 1); c.fillStyle = grad(0, y - 74, 0, y + 78, [0, 'rgba(18,13,18,0)'], [0.3, `rgba(18,13,18,${0.84 * al})`], [0.72, `rgba(18,13,18,${0.84 * al})`], [1, 'rgba(18,13,18,0)']); c.fillRect(0, y - 74, W, 152); }
          if (said) { const y = H * 0.475; text(U.names[saidWho], W / 2, y - 24, 13, COLOR[saidWho], { a: 'center', sh: 6 }); text(words(said), W / 2, y, 17, TEXT, { a: 'center', sh: 8, mw: W - 40, al: clamp((now - saidAt) * 5, 0, 1) }); }
          if (over < 0) {
            if (relAt > 0 && now - relAt > 0.65) { relAt = -1; judge(); }
            if (!hold && !s.closed) { const k = (now * 0.8) % 1; if (s.presses < 1 || now - idle > 2.5) finger(W / 2, py(), k); }
            handNote(hold ? (s.pain ? U.kurushi : s.closed ? U.yubi : U.hanase) : s.presses ? U.mousukoshi : U.osaeru, H - 30, hold && s.pain ? '#ff9a86' : GOLD); if (first && !hold && !s.presses) text(U.kinsen, W / 2, H - 56, 14, DIMT, { a: 'center', sh: 5, mw: W - 30 });
            if (!hold && s.presses && relAt < 0 && !s.closed) button('stop', U.kyou, W / 2 - 86, H - 104, 172, 44, () => finish(''), { small: true });
          } else {
            const k = clamp((now - over) * 3, 0, 1); text(U.soko, W / 2, H * 0.475, 24, '#fff6e6', { a: 'center', sh: 12, al: k, w: 700 }); text(verdict(), W / 2, H * 0.475 + 32, 16, s.over > 0 && !fine ? '#ff9a86' : GOLD, { a: 'center', sh: 8, mw: W - 30, al: clamp((now - over - 0.4) * 3, 0, 1) });
            if (now - over > 1.1) { area('next', U.tsugi, 0, 60, W, H - 60, () => { snd.hum && snd.hum(false); end(s); }); c.fillStyle = GOLD; c.beginPath(); c.moveTo(W / 2 - 7, H - 34); c.lineTo(W / 2 + 7, H - 34); c.lineTo(W / 2, H - 25); c.fill(); }
          }
          soundIcon();
        },
      }; let saidWho = '';
      const note = (w, t) => { said = t; saidWho = w; saidAt = now; env.say && env.say(U.names[w] + (U.words ? U.colon : '') + words(t)); }, words = k => k === 'ato' ? T.ato : U[k];
      function release() { sfx('hanasu'); relAt = now; idle = now; if (s.closed || s.L < 54 || (goal && s.gave >= goal)) judge(); }
      function judge() { if (s.closed) finish(''); else if (s.L < 54) finish(''); else if (goal && s.gave >= goal) finish(''); else { idle = now; if (id === 'katia') note('セラフィナ', 'mada'); } }
      function finish(kind) { if (over >= 0) return; over = now; said = ''; const m = Math.round(s.L - 50), t = R.tomorrow(s.L); fine = ato && s.closed && s.over <= 14; verdict = () => fine ? U.vFine : kind === 'kieta' ? U.vKieta : s.over > 0 ? U.vOver(s.closed, t < 80) : s.closed ? (m >= 12 ? U.vHayai : U.vGiri) : id === 'katia' ? U.vTemae : U.vAshita; sfx(s.over > 0 && !fine ? 'sen' : 'yoshi'); env.say && env.say(U.soko + U.sp + verdict()); }
      function vignette(y, q) { c.fillStyle = grad(0, y - q / 2 - 2, 0, y - q / 2 + 70, [0, '#17121a'], [1, 'rgba(23,18,26,0)']); c.fillRect(0, y - q / 2 - 4, W, 74); c.fillStyle = grad(0, y + q / 2 - 90, 0, y + q / 2 + 2, [0, 'rgba(18,14,13,0)'], [1, '#120e0d']); c.fillRect(0, y + q / 2 - 90, W, 100); for (const [a, b] of [[0, 40], [W, W - 40]]) { c.fillStyle = grad(a, 0, b, 0, [0, '#150f13'], [1, 'rgba(21,15,19,0)']); c.fillRect(Math.min(a, b), y - q / 2, 40, q); } }
      function wound(y, p, pain) { // 傷の輪。閉じると、ふさがる
        const x = W / 2, r = 62; c.save(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,245,225,.22)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = pain ? '#ff7d68' : closedAt > 0 ? '#fff3cf' : VIO; c.lineWidth = 5; c.lineCap = 'round'; if (p > 0.004) { c.beginPath(); c.arc(x, y, r, -Math.PI / 2 - p * Math.PI, -Math.PI / 2 + p * Math.PI); c.stroke(); } if (closedAt > 0) { const k = clamp((now - closedAt) / 0.7, 0, 1); c.globalAlpha = 1 - k; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + k * 60, 0, TAU); c.stroke(); } c.restore();
        if (s.soon && hold) { c.save(); c.globalAlpha = 0.6 + 0.4 * Math.sin(now * 40); c.strokeStyle = '#ffb09e'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 8, 0, TAU); c.stroke(); c.restore(); }
      }
      function flow(dt, y, pain) { if (hold && !still) for (let i = 0; i < 3; i++) motes.push({ x: W / 2 + (Math.random() - 0.5) * cr(), y: cy() + cr() * 0.6, t: 0, v: 0.8 + Math.random() * 0.6, s: Math.random() * 6, r: 1 + Math.random() * 2.4 }); if (hold) { const q = grad(0, cy(), 0, y, [0, pain ? 'rgba(255,110,90,.5)' : 'rgba(180,140,255,.5)'], [1, pain ? 'rgba(255,110,90,.05)' : 'rgba(180,140,255,.08)']); c.fillStyle = q; c.beginPath(); c.moveTo(W / 2 - 20, cy() + cr() * 0.8); c.lineTo(W / 2 + 20, cy() + cr() * 0.8); c.lineTo(W / 2 + 56, y); c.lineTo(W / 2 - 56, y); c.fill(); } c.save(); c.globalCompositeOperation = 'lighter'; motes = motes.filter(m => (m.t += dt * m.v) < 1); for (const m of motes) { const k = m.t; c.fillStyle = pain ? `rgba(255,130,105,${0.9 * (1 - k)})` : `rgba(205,175,255,${0.9 * (1 - k * 0.7)})`; c.beginPath(); c.arc(m.x + Math.sin(k * 6 + m.s) * 14, lerp(m.y, y, k * k), m.r, 0, TAU); c.fill(); } c.restore(); }
      function arm(y, p) { // 石の腕と、治った腕。はがれるように入れ替える
        const a = pic('ude-ishi'), b = pic('ude-hada'), h = H * 0.58, w = W; const X = 0, Yt = H - h; c.save(); c.beginPath(); c.rect(0, Yt, W, h); c.clip();
        const put = (im, g2) => { const s2 = Math.max(w / im.width, h / im.height), iw = im.width * s2, ih = im.height * s2; g2.drawImage(im, (w - iw) / 2, (y - Yt) - ih / 2, iw, ih); };
        if (a) { c.save(); c.translate(X, Yt); put(a, c); c.restore(); } else { c.fillStyle = '#6f6b68'; box(W / 2 - 42, Yt + 60, 84, h, 36); c.fill(); }
        const k = clamp((p - 0.68) / 0.32, 0, 1); if (k >= 1 && b) { c.save(); c.translate(X, Yt); put(b, c); c.restore(); } else if (k > 0) { const m = layer(w, h), g2 = m.getContext('2d'); g2.setTransform(2, 0, 0, 2, 0, 0); g2.globalCompositeOperation = 'source-over'; g2.clearRect(0, 0, w, h); if (b) put(b, g2); else { g2.fillStyle = '#d9a98a'; g2.beginPath(); g2.roundRect(W / 2 - 42, 60, 84, h, 36); g2.fill(); } const mk = mask(k, w, h, y - Yt); g2.globalCompositeOperation = 'destination-in'; g2.imageSmoothingEnabled = true; g2.drawImage(mk, 0, 0, w, h); c.drawImage(m, X, Yt, w, h); }
        else if (p > 0.35) { glow(W / 2, y, 90, '200,160,255', 0.25 * (p - 0.35) * 3); }
        c.restore(); c.fillStyle = grad(0, Yt, 0, Yt + 110, [0, '#17121a'], [1, 'rgba(23,18,26,0)']); c.fillRect(0, Yt - 2, W, 112); c.fillStyle = grad(0, H - 150, 0, H, [0, 'rgba(18,14,13,0)'], [0.55, 'rgba(18,14,13,.82)'], [1, '#120e0d']); c.fillRect(0, H - 150, W, 150);
      }
      return me;
    }
    let _layer = null, _mask = null, _noise = null; const layer = (w, h) => { if (!_layer || _layer.width !== w * 2 || _layer.height !== Math.ceil(h * 2)) _layer = env.make(w * 2, Math.ceil(h * 2)); return _layer; };
    function mask(k, w, h, cy) { // 手首から外へ、むらのある形で広がる
      const mw = 78, mh = Math.round(78 * h / w); if (!_mask || _mask.height !== mh) { _mask = env.make(mw, mh); _noise = new Float32Array(mw * mh); const rnd = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }; const sm = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi); return lerp(lerp(rnd(xi, yi), rnd(xi + 1, yi), u), lerp(rnd(xi, yi + 1), rnd(xi + 1, yi + 1), u), v); }; for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) _noise[y * mw + x] = sm(x / 7, y / 7) * 0.6 + sm(x / 2.6, y / 2.6) * 0.4; }
      const g2 = _mask.getContext('2d'), d = g2.createImageData(mw, mh), oy = cy / h * mh, far = Math.hypot(mw * 0.5, mh * 0.62); for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const i = y * mw + x, q = Math.hypot(x - mw / 2, y - oy) / far * 0.75 + _noise[i] * 0.45; d.data[i * 4 + 3] = clamp((k * 1.25 - q) * 14, 0, 1) * 255; } g2.putImageData(d, 0, 0); return _mask;
    }

    // カティアの三日
    function katia() {
      const k = g.k, day0 = k.day, total = 156; let need, base, span, goal; const d = Math.min(k.day, 3); base = [0, 0.34, 0.67][d - 1]; if (d < 3) { need = 90; goal = 30; span = [0.34, 0.33][d - 1] * 90 / 50; }
      else { need = k.rem ?? 55; goal = 0; base = k.rem ? 1 - 0.33 * k.rem / 55 : 0.67; span = 1 - base; }
      return healScene({ id: 'katia', need, done: 0, light: k.light, base, span, first: k.day === 1, goal, ato: d === 3 && need > 48, who: () => U.ude(day0),
        end(s) { if (s.over > (k.day >= 3 ? 14 : 0)) k.over++; k.light = R.tomorrow(s.L); const day = k.day++; keep(); if (s.out) { k.light = 100; if (d < 3) k.day = day; else k.rem = Math.max(12, need - s.done); scene = talk(() => T.kieta, () => go('katia1')); say(); return; } if (day >= 3) { if (s.closed) return go('naotta'); k.rem = Math.max(6, need - s.done); } scene = talk(() => day === 1 ? T.k1 : day === 2 ? T.k2 : T.k3, () => go('katia1')); snd.music('shizuka'); say(); } });
    }

    // ── 5. 今日は、だれを治すか
    function wardScene() {
      const w = g.w || (g.w = R.ward()); keep(); snd.music('shizuka'); setBg('nibasha'); let sel = null, selAt = 0, inAt = now, hintAt = now; const say2 = () => { const n = R.left(w).length; return U.nokori(n); };
      return {
        aria: () => U.hi(w.day) + U.stop + say2() + U.stop + R.left(w).map(m => U.hito(U.men[m.id], m.days)).join(U.stop),
        draw() {
          c.fillStyle = INK; c.fillRect(0, 0, W, H); const im = pic('nibasha'); if (im) { c.save(); c.globalAlpha = 0.28; cover(im, 0, 0, W, H, {}); c.restore(); } c.fillStyle = grad(0, 0, 0, H, [0, 'rgba(21,17,15,.35)'], [1, 'rgba(21,17,15,.9)']); c.fillRect(0, 0, W, H);
          crystal(48, 92, 26, w.light / 100, { line: false }); text(U.hi(w.day), 88, 86, 25, '#fff6e6', { w: 700, sh: 8 }); text(w.light >= 100 ? U.mitiru : U.chiisai, 88, 110, 14, w.light >= 100 ? '#cdb6ff' : '#ff9a86', { sh: 5 }); const hn = w.day - 32 - w.muri * 3, q = now - hintAt, a = !w.niko && hn > 0 ? clamp((q - 0.7) * 3, 0, 1) * clamp((7 - q) * 2, 0, 1) : 0; text(U.dareNaosu, W / 2, 152, 20, GOLD, { a: 'center', sh: 8, al: 1 - a });
          if (a > 0) { text(U.names.リゼ, 26, 151, 15, COLOR.リゼ, { al: a, sh: 6 }); text(T.hint[Math.min(2, hn - 1)][1], 62, 151, 17, '#e2f0de', { al: a, sh: 6, mw: W - 78 }); }
          const cw = 171, top = 168, ch = Math.min(252, (H - top - 178) / 2); w.men.forEach((m, i) => card(m, 18 + (i % 2) * (cw + 12), top + (i / 2 | 0) * (ch + 10), cw, ch));
          const y = top + 2 * ch + 22, hh = Math.min(128, H - y - 14), iw = Math.min(96, hh - 16); box(18, y, W - 36, hh, 6); c.fillStyle = 'rgba(38,31,27,.92)'; c.fill(); c.strokeStyle = w.niko ? '#8d7c4c' : `rgba(230,207,141,${0.35 + 0.35 * Math.sin(now * 3)})`; c.lineWidth = 1.3; c.stroke();
          const im2 = pic(w.niko ? 'niko-kao' : 'niko-suwari'); c.save(); box(26, y + 8, iw, hh - 16, 4); c.clip(); if (im2) cover(im2, 26, y + 8, iw, hh - 16); else { c.fillStyle = '#5a4e3d'; c.fillRect(26, y, iw, hh); } c.restore(); const tx = 38 + iw; const ls = w.niko ? U.niko1 : U.niko0; text(ls[0], tx, y + 26, 16, w.niko ? COLOR.ニコ : TEXT, { mw: W - 28 - tx }); const f2 = 14; wrap(ls[1] + U.sp + ls[2], W - 28 - tx, f2, M).forEach((l, i) => text(l, tx, y + 49 + i * 20, f2, DIMT));
          if (!w.niko) area('niko', U.nikoSawaru, 18, y, W - 36, hh, () => { sfx('tan'); scene = talk(() => T.niko, () => { scene = writeNiko(); say(); }); say(); });
          badges(); soundIcon(); if (sel) detail();
        },
      };
      function card(m, x, y, cw, ch) {
        const d = U.men[m.id], im = pic('hei-' + m.id), bad = !m.ok && m.days <= 1; c.save(); box(x, y, cw, ch, 6); c.fillStyle = '#2a221e'; c.fill(); c.clip(); const ih = ch - 62; if (im) { c.save(); c.beginPath(); c.rect(x, y, cw, ih); c.clip(); cover(im, x, y, cw, ih, { ay: 0.15 }); c.restore(); } else { c.fillStyle = '#4a3f38'; c.fillRect(x, y, cw, ih); } c.fillStyle = grad(0, y + ih - 46, 0, y + ih, [0, 'rgba(42,34,30,0)'], [1, '#2a221e']); c.fillRect(x, y + ih - 46, cw, 48); c.restore();
        text(d.name, x + 12, y + ch - 40, 17, TEXT); text(d.wound, x + 12, y + ch - 17, 13, DIMT, { mw: cw - 24 }); if (m.done && !m.ok) { c.strokeStyle = VIO; c.lineWidth = 3; c.beginPath(); c.arc(x + cw - 20, y + ch - 24, 9, -Math.PI / 2, -Math.PI / 2 + TAU * m.done / R.need(w, m.id)); c.stroke(); }
        const dw = U.words ? (font(15.5, M, 700), Math.max(70, c.measureText(m.ok ? U.tasukatta : U.atoFuda(m.days)).width + 18)) : 78; if (m.ok) { box(x + 8, y + 8, dw, 26, 4); c.fillStyle = 'rgba(60,85,58,.94)'; c.fill(); text(U.tasukatta, x + 8 + dw / 2, y + 26, 14, '#e9f4e2', { a: 'center' }); } else { box(x + 8, y + 8, dw, 30, 4); c.fillStyle = bad ? 'rgba(150,38,28,.95)' : 'rgba(21,17,15,.85)'; c.fill(); text(U.atoFuda(m.days), x + 8 + dw / 2, y + (U.words ? 28.5 : 29), U.words ? 15.5 : 17, bad ? '#fff0e6' : TEXT, { a: 'center', w: 700 }); }
        box(x, y, cw, ch, 6); c.lineWidth = bad ? 2 : 1; c.strokeStyle = m.ok ? '#55694f' : bad ? `rgba(230,95,75,${0.6 + 0.4 * Math.sin(now * 5)})` : '#6d5d50'; c.stroke(); if (!m.ok && !sel) area(m.id, U.hito(d, m.days), x, y, cw, ch, () => { sel = m; selAt = now; sfx('mekuri'); env.say && env.say(d.name + U.stop + T.men[m.id].memo.join(U.sp)); });
      }
      function detail() {
        hot.length = 0; const m = sel, d = U.men[m.id], k = ease((now - selAt) / 0.22), im = pic('hei-' + m.id), y = H * 0.13, h = H * 0.74; c.fillStyle = `rgba(12,9,8,${0.72 * k})`; c.fillRect(0, 0, W, H); area('bg', U.modoru, 0, 0, W, H, () => { sel = null; }); c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 16); box(22, y, W - 44, h, 7); c.save(); c.fillStyle = '#2a221e'; c.fill(); c.clip(); const ih = h * 0.46; if (im) { c.save(); c.beginPath(); c.rect(22, y, W - 44, ih); c.clip(); cover(im, 22, y, W - 44, ih, { ay: 0.12 }); c.restore(); } else { c.fillStyle = '#4a3f38'; c.fillRect(22, y, W - 44, ih); } c.fillStyle = grad(0, y + ih - 70, 0, y + ih, [0, 'rgba(42,34,30,0)'], [1, '#2a221e']); c.fillRect(22, y + ih - 70, W - 44, 72); c.restore(); box(22, y, W - 44, h, 7); c.strokeStyle = '#7d6d5d'; c.lineWidth = 1; c.stroke();
        text(d.name, 42, y + ih + 16, 24, '#fff6e6', { w: 700 }); text(U.ato(m.days), W - 42, y + ih + 14, 20, m.days <= 1 ? '#ff9a86' : GOLD, { a: 'right', w: 700 }); text(d.wound, 42, y + ih + 38, 15, DIMT); let yy = y + ih + 68; for (const l of T.men[m.id].memo) for (const q of wrap(l, W - 84, 16, KL)) { text(q, 42, yy, 16, '#d9d2f0', { f: KL }); yy += 26; }
        button('heal', U.konohito, 42, y + h - 124, W - 84, 56, () => { sfx('tan'); begin(m); }, { hotc: true }); button('back', U.modoru, 42, y + h - 58, W - 84, 44, () => { sel = null; sfx('mekuri'); }, { small: true }); c.restore();
      }
      function begin(m) { const n = R.need(w, m.id); scene = healScene({ id: m.id, need: n, done: Math.min(m.done, n - 4), base: m.done / n, span: 1 - m.done / n, light: w.light, face: 'hei-' + m.id, who: () => U.dare(U.men[m.id]), end: s => { const o = R.treat(w, m.id, s); evening(() => { const pages = [], d = U.men[m.id]; if (o.ok) pages.push(...(!w.niko && T.men[m.id].okNashi || T.men[m.id].ok).map(p => [...p])); else if (!s.out) pages.push(['', U.madaKizu(d.name), s.done >= n / 2 ? U.ichinichi : U.ashita]); if (pages.length) pages[0].unshift({ bg: 'hei-' + m.id, music: o.ok ? 'nukumori' : 'shizuka' }); return pages; }); } }); say(); }
      function evening(head) {
        const ev = R.night(w), fin = !R.left(w).length; keep(); scene = talk(() => { const pages = head(); for (const e of ev) { if (e.t === 'dark') pages.push(...T.kieta); if (e.t === 'niko') pages.push(...T.yoruNiko(U.men[e.id].name)); if (e.t === 'muri') pages.push(...T.muri(U.join(e.ids.map(i => U.men[i].name)), e.ids.length)); }
        if (!fin) pages.push([{ bg: 'nibasha', music: 'shizuka' }, '', U.asa(w.day), w.light < 100 ? U.asaChiisai : U.asaMitiru]); return pages; }, () => fin ? go('owari') : go('ward'), { noskip: true }); say();
      }
    }
    function writeNiko() { let t = now, n = 0, last = -1; return { aria: () => U.kakuAria, down() { return false; }, draw() { const L = T.nikoMemo; drawBg(); c.fillStyle = 'rgba(15,11,9,.55)'; c.fillRect(0, 0, W, H); const y = H * 0.26; paper(30, y, W - 60, 250, -0.01); const k = now - t; c.strokeStyle = 'rgba(90,65,45,.3)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(54, y + 92 + i * 42); c.lineTo(W - 54, y + 92 + i * 42); c.stroke(); } if (n) { const m = Math.min(4, (k * 3.2) | 0); if (m !== last) { last = m; sfx('pen'); } text(L[0].slice(0, Math.min(L[0].length, (k * 1.2 * L[0].length) | 0)), 60, y + 82, 40, '#22335a', { f: KL }); L.slice(1).forEach((l, i) => text(l, 60, y + 126 + i * 42, 18, '#22335a', { f: KL, mw: W - 118, al: clamp((k - 1.1 - i * 0.5) * 3, 0, 1) })); if (k > 2.6) { handNote(U.tsuduku, H * 0.8); area('next', U.tsugi, 0, 60, W, H - 60, () => { g.w.niko = true; scene = talk(() => T.niko2, () => go('ward'), { noskip: true }); say(); }); } } else { handNote(U.kaku, H * 0.8); finger(W / 2, y + 100, (now * 0.8) % 1); area('write', U.kakuOsu, 0, 60, W, H - 60, () => { n = 1; t = now; }); } soundIcon(); } }; }

    // ── 終わり
    function endScene() { const w = g.w || R.ward(); snd.music('daimei'); return { aria: () => U.owariAria, draw() {
      drawBg(); c.fillStyle = 'rgba(15,11,9,.5)'; c.fillRect(0, 0, W, H); const y = H * 0.1, h = H * 0.56; paper(26, y, W - 52, h, -0.006); const ink = '#22335a', L = (s, i, sz = 19) => text(s, 54, y + 62 + i * 41, sz, ink, { f: KL, mw: W - 106 }); text(U.hi(w.day), 54, y + 50, 20, SUMI); text(U.zero, W / 2, y + 122, 46, '#8e2a1f', { f: KL, a: 'center', mw: W - 110 }); const z = U.words ? 16 : 19; L(U.jinin, 3, z); L(U.muri(w.muri), 4, z); const ov = w.over + g.k.over; L(U.koeta(ov), 5, z); L(w.muri ? U.h1 : ov ? U.h2 : U.h3, 6, U.words ? 16 : 17);
      text(U.koko, W / 2, H * 0.715, 18, TEXT, { a: 'center', sh: 6, mw: W - 40 }); const yb = H * 0.74; button('novel', U.shousetsu, 32, yb, W - 64, 62, () => {}, { hotc: true, sub: U.shousetsuSub }); hot.pop(); link('novel', U.shousetsu, 32, yb, W - 64, 62); button('again', U.mouichido, 32, yb + 76, 158, 44, () => { sfx('tan'); g.w = null; g.niko = false; go('nibasha'); }, { small: true }); button('top', U.dai, 200, yb + 76, 158, 44, () => { sfx('tan'); save = g; g.at = 'danchou'; g = { ...fresh() }; save = null; try { store.removeItem(KEY); } catch { /* 何もしない */ } at = 0; scene = title(); }, { small: true }); badges(); soundIcon(); } }; }

    const S = id => () => talk(() => T[id], next), STEPS = [{ id: 'danchou', make: S('danchou') }, { id: 'meibo', make: meibo }, { id: 'osanai', make: S('osanai') }, { id: 'hikitori', make: hikitori }, { id: 'waratta', make: S('waratta') }, { id: 'umagoya', make: S('umagoya') }, { id: 'tegami', make: tegami }, { id: 'lize', make: S('lize') }, { id: 'toride', make: S('toride') }, { id: 'yasumu', make: S('yasumu') }, { id: 'rest', make: rest }, { id: 'hikari', make: S('hikari') }, { id: 'katia', make: S('katia') }, { id: 'katia1', make: katia }, { id: 'naotta', make: S('naotta') }, { id: 'mon', make: S('mon') }, { id: 'nibasha', make: S('nibasha') }, { id: 'ward', make: wardScene }, { id: 'owari', make: S('owari') }, { id: 'suzu', make: S('suzu') }, { id: 'end', make: endScene }];

    // ── 入力
    const find = (x, y) => { for (let i = hot.length - 1; i >= 0; i--) { const h = hot[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; };
    const api = {
      get scene() { return scene; }, get hot() { return hot; }, get g() { return g; }, get U() { return U; }, get conf() { return !!conf; }, lang, W, get H() { return H; }, go, STEPS,
      size(w, h) { H = Math.round(clamp(W * h / w, 620, 880)); },
      pointer(type, x, y) {
        snd.wake(); focus = -1; if (type === 'down') { const h = find(x, y); if (conf) { ptr = h ? { id: h.id, in: true, h } : null; return; } if (h && h.id !== 'conf' && h.id !== 'next' && h.id !== 'sound' && h.id !== 'skip' && scene.down && (scene.heal || ['bag', 'press'].includes(h.id)) && h.id !== 'stop' && scene.down(x, y)) { ptr = { cap: true }; return; } if ((!h || /^n\d/.test(h.id)) && scene.down && scene.down(x, y)) { ptr = { cap: true }; return; } ptr = h ? { id: h.id, in: true, h } : null; }
        else if (type === 'move') { if (ptr && ptr.cap) scene.move && scene.move(x, y); else if (ptr) ptr.in = find(x, y)?.id === ptr.id; }
        else { const p = ptr; ptr = null; if (p && p.cap) scene.up && scene.up(); else if (p && p.in && type === 'up') { const h = hot.find(q => q.id === p.id); if (h) h.go(); } }
      },
      key(k, down, shift) {
        if (down) snd.wake(); if (k === 'Escape' && down && conf) { closeConf(); return true; } if (k === 'Tab' && down && hot.length) { focus = (focus + (shift ? hot.length - 1 : 1)) % hot.length; env.say && env.say(hot[focus].label); return true; }
        if (k === ' ' || k === 'Enter') { if (!conf && scene.heal && focus < 0 && !hot.some(h => h.id === 'next')) { if (down) { if (!api._k) { api._k = true; scene.down(W / 2, H * 0.7); } } else { api._k = false; scene.up(); } return true; } if (down) { const h = focus >= 0 ? hot[focus] : hot.find(q => ['next', 'close', 'lid', 'open', 'press', 'write', 'go', 'novel', 'heal'].includes(q.id)); if (h) h.go(); } return true; } return false;
      },
      blur() { if (scene && scene.up) scene.up(); ptr = null; api._k = false; },
      frame(t) {
        rt = t; if (conf) off += t - lastT; lastT = t; now = t - off; for (let i = timers.length - 1; i >= 0; i--) if (now >= timers[i][0]) { const [, f, s] = timers.splice(i, 1)[0]; if (s === scene) f(); } const s0 = scene; hot = []; c.save(); if (!still && now - shakeT < 0.35 && shakeT) { const k = (1 - (now - shakeT) / 0.35) * 8; c.translate(Math.sin(now * 90) * k, Math.cos(now * 77) * k * 0.7); }
        c.globalAlpha = 1; s0.draw(); if (!s0.tap === false && s0 === scene) soundIcon(); c.restore(); const f = (now - fadeAt) / 0.35; if (f < 1 && !still) { c.fillStyle = `rgba(15,11,9,${1 - clamp(f, 0, 1)})`; c.fillRect(0, 0, W, H); } if (conf) drawConf(); if (env.links) env.links(hot.filter(h => h.url));
      },
      begin() { read(); pickLang(); scene = title(); say(); }, preload(list) { list.forEach(pic); },
    };
    return api;
  }
  root.Haiki = { start };
})(globalThis);
