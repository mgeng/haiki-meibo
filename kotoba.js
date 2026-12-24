// 言葉の表。言語を足すときは、es.js を写して一つ作り、index.html と fonts に足すだけ。
// ja＝もとの言葉。話の本文は story.js。ほかの言語の話は「行」だけを書き、絵・曲・だれの言葉かは日本語版から借りる。
(function (root) {
  'use strict';
  const kan = root.Rules.kan, same = o => o;
  const ja = {
    id: 'ja', label: '日本語', words: false, font: { M: 'Shippori Mincho', KL: 'Klee One' }, sp: '', stop: '。', colon: '：',
    names: new Proxy({}, { get: (_, k) => k }), men: Object.fromEntries('abcd'.split('').map(k => [k, root.Rules.MEN[k]])),
    join: a => a.map(n => n + 'さん').join('と').replace(/さん$/, ''),
    page: '廃棄名簿 判を押さなかった書記官', canvas: '廃棄名簿のゲーム。タブで選び、エンターで決める。治す場面は、スペースを押しているあいだ治る',
    title: ['廃棄名簿'], sub: '判を押さなかった書記官', titleAria: '廃棄名簿。はじめる',
    tsuduki: 'つづきから', hajimekara: 'はじめから', hontou: '本当に、最初から始める', hajimeru: 'はじめる', oto: '音が出ます。押して、離して遊びます。',
    tsugi: 'つぎへ', tobasu: 'とばす', otoKesu: '音を消す', otoDasu: '音を出す', shirushi: { niko: '桶', lize: '鈴' }, seal: ['ユリ', 'ス印'],
    hanbun: '半分', hakobu: '判を、下の枠まで運ぶ', meiboAria: '除籍名簿。四十七人の理由は、全員「戦闘不能」。名前を選ぶと、本当の記録が読める。',
    meibo: '除籍名簿', meiboN: '四十七名', funou: '戦闘不能', yomu: n => n + 'の記録を読む', hoka: 'ほか、四十名', shokikan: '書記官',
    futa: '蓋をしめる', futaAria: '朱肉の蓋をしめる', yonda: '読んだ。もう、押す理由がない。', tojiruTap: 'さわると閉じる', tojiru: '閉じる',
    hikiAria: '身元引受書。引受人の欄に、判を押す。', hiki: '身元引受書', hikiBun: '下の四十七名を、引き取ります。', hikiNin: '引受人', yulis: 'ユリス・フェルナー', hikiOsu: '引受人の枠に、判を押す', osu: '判を押す', hikiNatta: '四十七人の引受人になった',
    kamiAria: '四つ折りの紙。さわると、ひらく。', kami1: 'さわって、紙をひらく', kami2: 'もう一度、ひらく', kamiHiraku: '紙をひらく', kamiNote: '去年の秋、夜襲の二日前に書かれた報告書だ',
    fukuroAria: '薬草の袋を、遠くへ動かす。', matsuAria: 'さわらないで、待ってください。', fukuro: '袋を、手のとどかない所へ動かす', fukuroOsu: '袋を遠くへ動かす', matsu: 'さわらないで、待ってください', nemutta: 'セラフィナさんが、眠った。',
    naosuAria: w => `${w}を治す。押さえているあいだ、治る。光が半分になる前に、離す。`, hyaku: '「……あと、百を数えるあいだだけ」', sen: '「セラフィナさん。線です」', fusagari: '「ふさがりました。もう、離していいです」', mada: '「もう少し、いけます」',
    kurushi: '苦しそうだ。いったん、離す', yubi: '指を、離す', hanase: '光が半分になる前に、離す', mousukoshi: 'もう少し、いけます。押さえて、離す', osaeru: '指で押さえているあいだ、治る', kinsen: '光が、金の線まで下がる前に離す', kyou: '今日は、ここまで', soko: '「そこまでです」',
    vFine: '治った。……線は、ほんの少しだけ越えた', vKieta: '光が、消えた。', vOver: (closed, big) => (closed ? '治った。けれど、' : '') + `あしたの光が、${big ? 'だいぶ' : '少し'}小さくなる`, vHayai: '早い。光が、たっぷり残った', vGiri: 'ぎりぎりで、止めた', vTemae: '線の手前で、止めた', vAshita: '続きは、あした',
    ude: d => `カティアの左腕　${['一', '二', '三', '四', '五', '六', '七'][d - 1] || ''}日目`, dare: m => `${m.name}　${m.wound}`,
    nokori: n => `残りは${kan(n)}人。治せるのは、一日に一人`, hi: n => `${kan(n)}日目`, ato: n => `あと${kan(n)}日`, atoFuda: n => `あと${kan(n)}日`, hito: (m, n) => `${m.name}、${m.wound}、あと${kan(n)}日`,
    mitiru: '水晶の光は、満ちている', chiisai: '水晶の光が、少し小さい', dareNaosu: '今日は、だれを治すか',
    niko1: ['ニコ', '夜どおし水を運ぶ。', '毎晩、一人の「あと何日」が減らない。'], niko0: ['荷車の端に、少年が座っている', '膝をくっつけて、小さくなっている。', '名前は、帳面にない。'], nikoSawaru: '少年に、さわる',
    tasukatta: '助かった', modoru: 'もどる', konohito: '今日は、この人を治す', madaKizu: n => `${n}さんの傷は、まだふさがっていない。`, ichinichi: 'それでも、もう一日は、もつようになった。', ashita: '続きは、明日。',
    asa: n => `${kan(n)}日目の朝。`, asaChiisai: '水晶の光は、昨日より少し小さい。今日は、早めに止める。', asaMitiru: '水晶の光が、また満ちている。',
    kakuAria: '帳面に、ニコと書く。', tsuduku: 'さわると、つづく', kaku: 'さわって、名前を書く', kakuOsu: '名前を書く',
    owariAria: '死者ゼロ。つづきは、小説で。', zero: '死者ゼロ', jinin: 'グラウ砦　人員七十二名', muri: n => `無理をさせた夜　${n ? kan(n) + '回' : 'なし'}`, koeta: n => `半分の線を越えた日　${n ? kan(n) + '回' : 'なし'}`, h1: '次は、もっと早く止める。', h2: 'よく止めた。次は、一度も越えずに。', h3: '一度も越えずに、全員助けた。',
    koko: '四十七人は、どうなるのか', shousetsu: '小説を読む', shousetsuSub: 'カクヨムで連載中・無料', gensaku: '原作の小説を読む（カクヨム・魔王源）', mouichido: 'もう一度、治す', dai: '題にもどる', conf: '設定', confKotoba: '言語　Language', confOto: '音', confAri: 'あり', confNashi: 'なし', confClose: 'とじる', story: root.Story,
  };
  // 日本語版の一枚一枚に、ほかの言語の行をはめる。枚数が合わなければ止まる
  const pages = (a, b, w) => { if (!b || a.length !== b.length) throw new Error(`枚数がちがう：${w}`); return a.map((p, i) => { const o = typeof p[0] === 'object' ? [p[0], p[1]] : [p[0]]; return [...o, ...b[i]]; }); };
  const isPages = v => Array.isArray(v) && Array.isArray(v[0]) && v.every(p => Array.isArray(p));
  function story(t, w = '', base = root.Story) {
    const out = {}; for (const k in base) { const a = base[k], b = t[k]; if (k === 'title') continue; if (b === undefined) { if (k === 'okNashi') throw new Error('無い：' + w + k); throw new Error('無い：' + w + k); }
      if (typeof a === 'function') out[k] = (...x) => pages(a(...x), b(...x), w + k); else if (isPages(a)) out[k] = pages(a, b, w + k); else if (Array.isArray(a) || typeof a === 'string') { if (Array.isArray(a) && a.length !== b.length) throw new Error('行の数：' + w + k); out[k] = b; } else out[k] = story(b, w + k + '.', a); }
    return out;
  }
  root.Kotoba = { ja, add(p) { for (const k in ja) if (!(k in p)) throw new Error(`${p.id}：${k} が無い`); p.story = story(p.story); root.Kotoba[p.id] = p; }, list: () => Object.values(root.Kotoba).filter(p => p && p.id) };
})(globalThis);
