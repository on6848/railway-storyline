// 図の配置・描画・操作・検査。data.js・data-auto.js・data-defunct.js・data-relations.js・data-order.js を読み込んだあとに実行する。
// セッション（線を近づける集まり）の定義は、切り替えボタンで選ぶ。

// ---- 共通の定数と関数 -------------------------------------------------------
const ML = 150, FAM = 22, ROW = 26, LW = 5, CW = 18, TOP = 104, GGAP = 84, LEAD = 30;
// 横軸は区間ごとに 1 年の幅（px）を変える。[開始年, 1年の幅]
// 横軸：1 年の幅を、その年の出来事（設立・吸収・分割・合併・改称）の数から決める。
// 出来事が多い年ほど広くし、線の出入りが重ならないようにする。1 年の幅＝BASE＋PER×（前後 1 年を含めた出来事の数）。
const Y0 = 1870, Y1 = 2027, BASEW = 3, PERW = 2.4, TOTALW = 1310;
const evYears = [];
for (const l of LINES) { evYears.push(+l.start.slice(0, 4)); if (l.end) evYears.push(+l.end.slice(0, 4)); for (const [d] of l.ren || []) evYears.push(+d.slice(0, 4)); }
for (const s of SESSIONS) { evYears.push(+s.to.slice(0, 4)); for (const m of s.members) evYears.push(+m.from.slice(0, 4)); }
const evCount = new Array(Y1 - Y0 + 1).fill(0);
for (const y of evYears) if (y >= Y0 && y <= Y1) evCount[y - Y0]++;
const rawW = evCount.map((_, i) => BASEW + PERW * ((evCount[i - 1] || 0) * .5 + evCount[i] + (evCount[i + 1] || 0) * .5));
// 国鉄の線区の引き継ぎ（1984〜87年、13社）と JR の発足（1987年）が密集する年は、さらに広げる（利用者の指示、2026-12-20）
const BOOST = { 1984: 2.5, 1985: 2.5, 1986: 2.5, 1987: 2.5 };
for (const [y, k] of Object.entries(BOOST)) rawW[y - Y0] *= k;
const kW = TOTALW / rawW.reduce((a, b) => a + b, 0);
const YW = rawW.map(w => w * kW), YCUM = [0];
for (const w of YW) YCUM.push(YCUM[YCUM.length - 1] + w);
const rate = y => YW[Math.max(0, Math.min(YW.length - 1, Math.floor(y) - Y0))];
const WIDE = YW.slice().sort((a, b) => a - b)[Math.floor(YW.length / 2)] * 1.8;   // 中央値の 1.8 倍以上の年を「広げた年」とする
function X(t) {
  const u = Math.max(Y0, Math.min(Y1 + 1, t)) - Y0, i = Math.min(YW.length - 1, Math.floor(u));
  return ML + YCUM[i] + (u - i) * YW[i];
}
const XE = X(2027);
const Dmemo = new Map();   // 同じ日付の文字列を何度も解釈しない（配置のたびに数万回呼ばれるため）
const D = s => { let v = Dmemo.get(s); if (v === undefined) { const [y, m = 1, d = 1] = String(s).split('-').map(Number); Dmemo.set(s, v = y + (m - 1) / 12 + (d - 1) / 365); } return v; };
// 線の色：現存する会社は、公式のロゴ・サイトから調べた色（data-colors.js）。調べられなかった会社は、Wikimedia Commons のロゴから取った
// 手元の色（data.js）があればそれを使い、なければ「色が未確認」の紫にする。現存しない会社は灰色のまま。
for (const l of LINES) { l.colorSrc = 'none'; if (!l.end && COLORS[l.id]) { l.c = COLORS[l.id].hex; l.colorSrc = 'official'; } else if (!l.end && l.c !== PLAIN) l.colorSrc = 'commons'; }
// 色相環：色相を 30 度ずつ 12 の区間に分ける。彩度が低い色（灰色に近い色）は区間に入れない。
const HUES = ['赤', '橙', '黄', '黄緑', '緑', '青緑', '水色', '空色', '青', '青紫', '紫', '赤紫'];
function hsl(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
{
  const bins = new Map();
  for (const l of LINES) {
    if (l.end || l.colorSrc === 'none') continue;
    const [h, s] = hsl(l.c); if (s < 0.25) continue;
    const k = Math.floor(((h + 15) % 360) / 30);
    (bins.get(k) || bins.set(k, []).get(k)).push([h, l]);
  }
  const sessions = [], order = [];
  for (const k of [...bins.keys()].sort((a, b) => a - b)) {
    const ms = bins.get(k).sort((a, b) => a[0] - b[0]);
    for (const [, l] of ms) order.push(l.id);
    if (ms.length >= 2) sessions.push({ name: `${HUES[k]}（${(k * 30 + 345) % 360}〜${(k * 30 + 15) % 360}度、${ms.length}社）`, members: ms.map(([, l]) => ({ id: l.id, from: l.start, to: null })) });
  }
  RELATIONS.E = { name: 'E. 色相', desc: '会社の色の色相（色相環を 30 度ずつ 12 区間に分けたもの）が同じ会社。灰色に近い色と、色が未確認の会社は入らない', sessions, order, keepOrder: true };
}
// F. 地理的並走（data-corridors.js。ファイルがないときは、この定義を出さない）
if (typeof CORRIDORS_REL !== 'undefined') RELATIONS.F = CORRIDORS_REL;
const byId = Object.fromEntries(LINES.map(l => [l.id, l]));
// 始点と終点が同じ年（または同じ年月）の線は、その年（月）の終わりまで描く（期間の長さが分からないため、桁の幅だけ描く）
for (const l of LINES) { l.x0 = X(D(l.start)); l.x1 = X(D(l.end || NOW) + (l.end && l.end === l.start ? (l.end.length === 4 ? 1 : l.end.length === 7 ? 1 / 12 : 0) : 0)); l.kids = []; }
for (const l of LINES) if (l.into || l.from) byId[l.into || l.from].kids.push(l);
const textW = s => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 8 : 13.5), 0);
const MR = LEAD + 16 + Math.max(...LINES.filter(l => !l.end).map(l => (l.logo ? 90 : 10) + textW(l.last)));
const W = XE + MR, LX = XE + LEAD;   // LX：右端の社名の列
const smooth = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// 調査結果に由来する URL は、http(s) のものだけをリンクにする
const link = u => /^https?:\/\//.test(u) ? `<a href="${esc(u)}">${esc(u)}</a>` : esc(u);
const INK = '#1F2933', SUB = '#5B6670', HI = '#FBE9C8', HI_INK = '#C9821A', BAND = '#DDE1E6', PF = '#333';   // PF：ホーム（セッション）の枠の色
const spanX = (a, b) => [X(D(a)), b ? X(D(b) + (b.length > 4 ? 0 : 1)) : X(D(a))];   // 年のみの終了は年末まで
const svg = document.getElementById('fig');
// 名前の文字の色：線の色を使い、白地で読めるよう明るい色は暗くする（明度 L を 0.42 以下に抑える）
function labelColor(l) {
  const [h, s, L] = hsl(l.c);
  if (L <= 0.42) return l.c;
  const l2 = 0.42, c = (1 - Math.abs(2 * l2 - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l2 - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}
// 線の太さ：営業キロを 10 倍ごとの 4 段階に分ける（10km 未満、10〜100km、100〜1,000km、1,000km 以上）。
// 営業キロの値がない線（現存しない会社、施設のみを持つ事業者の一部）は、最も細い段階にする。
const TIERS = [[0, 3, '10km 未満'], [10, 4.5, '10〜100km'], [100, 6.5, '100〜1,000km'], [1000, 9, '1,000km 以上']];
let thick = true, branchOn = true, indepOn = true, compactOn = true, foldOpen = false;   // foldOpen：折り畳んだ線（その定義の最初のセッションより前に終わった線）を開いて描く   // compactOn：終わった線の行を、後から始まる線に使い回す   // indepOn：法人別の構造を使わず、各定義の関係だけで図を作る   // branchOn：枝分かれを描く
const widthOf = l => { if (!thick) return LW; const k = SIZE.km[l.id]; return k == null ? TIERS[0][1] : TIERS.filter(t => k >= t[0]).pop()[1]; };
const gap = () => thick ? 10 : 6;   // 束の中の線の間隔。太い線どうしが重ならない値にする
const $ = id => document.getElementById(id);

// セッションの定義の一覧。base は「法人別」（合併していた期間）で、ほかの定義でも常に描く。
const LEGAL = SESSIONS.map(s => ({ name: s.name, below: s.below, anchor: s.anchor, legal: true,
  members: s.members.map(m => ({ id: m.id, from: m.from, to: s.to, off: m.off })) }));
const RELS = { base: { name: '法人別', desc: '法人ごとの線。合併して 1 つの法人になっていた期間を束ねる（後に分離した系譜）', sessions: [] }, ...RELATIONS };
for (const r of Object.values(RELS)) r.short = r.short || r.name.replace(/^[A-D]\. /, '');

// 親子の線の並び：吸収された線と分かれた線を、親の線の隣に置く。keep は、親と同じまとまりに残す子の条件。
// 親に近い順は「吸収された線（吸収が早い順）→ 分かれた線（分かれたのが遅い順）」。
// この順にすると、遠い線が親へ出入りするとき、近い線が存在する期間を横切らない。
// ord（merge_defunct.py が付ける）がある子は、その順を優先する（同じ親の子には全て付く）。
function family(p, keep = () => true) {
  const key = k => k.into ? [0, D(k.end)] : [1, -D(k.start)];
  const side = s => p.kids.filter(k => keep(k) && (k.side || 'up') === s)
    .map((k, i) => [k, i]).sort(([a, i], [b, j]) => (a.ord ?? 0) - (b.ord ?? 0) || key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1] || i - j).map(([k]) => family(k, keep));
  return [...side('up').reverse().flat(), p, ...side('down').flat()];
}
const BASE_ORDER = GROUPS.flatMap(([g]) => LINES.filter(l => l.g === g && !l.into && !l.from).flatMap(p => family(p)));
const baseIdx = new Map(BASE_ORDER.map((l, i) => [l.id, i]));
// 独立に作る図で使う、法人別に頼らない順：開業（設立）の古い順、同じなら線の id の順
const startIdx = new Map([...LINES].sort((a, b) => D(a.start) - D(b.start) || (a.id < b.id ? -1 : 1)).map((l, i) => [l.id, i]));

// ---- 配置 ------------------------------------------------------------------
// opt.order：セッションに入るまとまりの先頭の線の並び（省略時は保存済みの並び、なければ発見的な並び）
// opt.hideOut：セッションに入らない会社を描かない
function layout(relKey, opt = {}) {
  const rel = RELS[relKey], isBase = relKey === 'base';
  // 独立に作る図（法人別以外で indepOn のとき）：法人の束（合併していた期間）、親子の線を隣に保つ並び、
  // 吸収・分割で親の線へ寄る曲線、法人別の並びを、どれも使わない。線（会社）と、その定義のセッションのみで作る。
  const indep = !isBase && indepOn, LEG = indep ? [] : LEGAL, bIdx = indep ? startIdx : baseIdx;
  const live = s => ({ ...s, members: s.members.filter(m => byId[m.id]).map(m => ({ ...m })) });
  const relS = rel.sessions.map(live).filter(s => s.members.length >= 2)
    .sort((a, b) => Math.min(...a.members.map(m => D(m.from))) - Math.min(...b.members.map(m => D(m.from))));
  // 折り畳む線：その定義の最初のセッションが始まる前に終わった線。どのセッションにも入れないため、「法人別」以外の図では
  // 1 行の見出しにまとめ、押したときだけ下のまとまりに描く。並び・順位（rankOf）・交差の数には、開いていても含めない。
  const foldFrom = isBase ? null : relS.flatMap(s => s.members.map(m => m.from)).sort((a, b) => D(a) - D(b))[0];
  const fold = new Set(foldFrom ? LINES.filter(l => l.end && D(l.end) < D(foldFrom)).map(l => l.id) : []);
  for (const s of relS) s.members = s.members.filter(m => !fold.has(m.id));
  const apart = l => !!(l.into || l.from) && fold.has(l.id) !== fold.has(l.into || l.from);   // 親と別のまとまりに描く線（親へ寄る曲線を描かない）
  const inRel = new Set(relS.flatMap(s => s.members.map(m => m.id)));

  // 縦位置を法人別に合わせる方式（yalign.js が data-yalign.js に保存した並びと行の y）。既定の表示（独立の図・空いた行を詰める・枝分かれ・営業キロの太さ）のときだけ使う
  const yal = indep && compactOn && branchOn && thick && !opt.order && !opt.noSaved && orderMethod === 'yalign' && typeof YALIGN !== 'undefined' && YALIGN[relKey] || null;
  let groups, order = null, finalOut = new Map();   // groups：[[見出し, 線の配列], ...]
  if (isBase) groups = GROUPS.map(([g, name]) => [name, BASE_ORDER.filter(l => l.g === g)]);
  else {
    // 線ごとの履歴：属したセッションの番号と加入日を、古い順に並べた配列
    const hist = new Map();
    relS.forEach((s, si) => { for (const m of s.members) (hist.get(m.id) || hist.set(m.id, []).get(m.id)).push({ si, from: D(m.from) }); });
    for (const v of hist.values()) v.sort((a, b) => a.from - b.from);
    // まとまりの先頭：親子（吸収・分割）の線は隣に保つ。ただし、親がセッションに入らず子が入る場合（国鉄と JR 各社など）は、
    // 子を別のまとまりの先頭にして、同じセッションの線の隣へ移す。
    const isHead = l => !fold.has(l.id) && (indep || (!l.into && !l.from) || apart(l) || (hist.has(l.id) && !hist.has(l.into || l.from)));
    const cut = p => indep ? [p] : family(p, k => !isHead(k)).filter(l => !fold.has(l.id));
    const heads = LINES.filter(isHead).sort((a, b) => bIdx.get(a.id) - bIdx.get(b.id));
    // 隣に保つ先頭の組：法人のセッション（合併）で一緒になる線、セッションに入らない親と先頭になった最初の子
    const atomOf = new Map(heads.map(h => [h.id, [h]])), legalGlued = new Set();
    const glue = ids => {
      const hs = [...new Set(ids.map(id => atomOf.get(id)).filter(Boolean).flat())].sort((a, b) => bIdx.get(a.id) - bIdx.get(b.id));
      for (const h of hs) atomOf.set(h.id, hs);
    };
    for (const s of LEG) { const ids = [s.anchor, ...s.members.map(m => m.id)]; glue(ids); for (const id of ids) legalGlued.add(id); }
    if (!indep) for (const h of heads) if (!hist.has(h.id)) {
      const kid = cut(h).flatMap(l => l.kids).filter(isHead).sort((a, b) => bIdx.get(a.id) - bIdx.get(b.id))[0];
      if (kid) glue([h.id, kid.id]);
    }
    const atoms = [...new Set(atomOf.values())].map(hs => ({ hs, h: (hs.map(x => hist.get(x.id)).find(Boolean)) || null, i: bIdx.get(hs[0].id) }));
    const finalOf = new Map(atoms.filter(a => a.h).flatMap(a => a.hs.map(h => [h.id, a.h[a.h.length - 1].si])));
    finalOut = finalOf;
    // 発見的な並び：同じセッションに属する線を隣に置き、加入が早い線を中心に、遅い線を外側に置く（再帰的に）。
    // d は、末尾から数えて共通するセッションの数。
    const arrange = (items, d) => {
      const blocks = new Map(), parts = [];
      for (const a of items) {
        const prev = a.h[a.h.length - 1 - d];
        if (prev) (blocks.get(prev.si) || blocks.set(prev.si, []).get(prev.si)).push(a); else parts.push([a]);
      }
      for (const blk of blocks.values()) parts.push(arrange(blk, d + 1));
      const when = part => Math.min(...part.map(a => (a.h[a.h.length - d] || a.h[0]).from));
      parts.sort((p, q) => when(p) - when(q) || p[0].i - q[0].i);
      if (d === 0) return parts.flat();   // 最上位は、セッションの古い順に並べる
      const up = [], down = [];
      parts.forEach((part, i) => i % 2 ? up.unshift(...part) : down.push(...part));
      return [...up, ...down];
    };
    const heur = arrange(atoms.filter(a => a.h), 0).flatMap(a => a.hs).map(h => h.id);
    // 親子のツリーがある定義（資本）では、親の直後に子を並べる順（深さ優先）を使う。入れ子の帯を連続した行で描くため。
    let treeOrder = null;
    if (rel.order && !opt.noSaved) {
      treeOrder = [...new Set(rel.order)].filter(id => finalOf.has(id));
      // 集まりの並びは「法人別」の並びに合わせる（合併で一緒になる会社の集まりどうしが隣になる）
      const blocks = new Map();
      for (const id of treeOrder) (blocks.get(finalOf.get(id)) || blocks.set(finalOf.get(id), []).get(finalOf.get(id))).push(id);
      if (!rel.keepOrder) treeOrder = [...blocks.values()].sort((a, b) => Math.min(...a.map(id => bIdx.get(id))) - Math.min(...b.map(id => bIdx.get(id)))).flat();
      for (const id of heur) if (!treeOrder.includes(id)) {   // 合併で一緒になる線などは、同じ組の線の直後に入れる
        const mate = (atomOf.get(id) || []).map(h => treeOrder.indexOf(h.id)).filter(i => i >= 0);
        if (mate.length) treeOrder.splice(Math.max(...mate) + 1, 0, id); else treeOrder.push(id);
      }
    }
    const sameSet = o => o && o.length === heur.length && new Set(o).size === o.length && o.every(id => finalOf.has(id));
    // 保存した並びは、今のセッションの線と一致するものだけを使う（データを作り直した定義では、結合の並びが古いことがあるため、次の候補へ進む）
    // 折り畳んだ線を含む古い並びは、その線を除いて使う
    const cands = (opt.order ? [opt.order] : [yal && yal.order, treeOrder, ...(opt.noSaved ? [] : [...(indep ? [(typeof COUPLED_INDEP !== 'undefined' && COUPLED_INDEP[orderMethod] || {})[relKey], (typeof ORDER_INDEP !== 'undefined' ? ORDER_INDEP : {})[relKey]] : [(typeof COUPLED !== 'undefined' && COUPLED[orderMethod] || {})[relKey], ORDER[relKey]])])]).map(o => o && o.filter(id => !fold.has(id)));
    order = cands.find(sameSet) || heur;
    // 行：セッションに入る線を並べ、セッションに入らない子の線は、同じセッションのまとまりの外側の端に置く。
    // 親が束に入ったあとは間の行が空くため、子の分岐の曲線が横切る線が減る。
    const rows = []; let pend = [], last = null;
    for (const id of order) {
      if (finalOf.get(id) !== last) { rows.push(...pend); pend = []; last = finalOf.get(id); }
      for (const l of cut(byId[id])) (inRel.has(l.id) || legalGlued.has(l.id) ? rows : pend).push(l);
    }
    rows.push(...pend);
    const out = atoms.filter(a => !a.h).sort((a, b) => a.i - b.i).flatMap(a => a.hs).flatMap(cut);
    groups = [['セッションに入る会社', rows], ['セッションに入らない会社', opt.hideOut ? [] : out]];
    if (fold.size) { const [fy, fm] = foldFrom.split('-');
      groups.push([`${fy}年${+fm > 1 ? +fm + '月' : ''}より前に終わった会社`, foldOpen ? [...LINES].filter(l => fold.has(l.id)).sort((a, b) => bIdx.get(a.id) - bIdx.get(b.id)) : []]); }
  }
  // 関係のない線どうしが隣に並んで近く見えないよう、親子のまとまりが変わる行の間を FAM だけ広げる
  // （「法人別」と、セッションに入らない会社のまとまり）。まとまりの中の順は、関係を表さない。
  const root0 = l => { while (l.into || l.from) l = byId[l.into || l.from]; return l; };
  // 合併して 1 つの法人になった期間がある線どうし（大東急など）も、同じまとまりとして扱う
  const legalKey = new Map();
  for (const s of LEGAL) { const ids = [s.anchor, ...s.members.map(m => m.id)]; for (const id of ids) legalKey.set(root0(byId[id]).id, root0(byId[s.anchor]).id); }
  const root = l => { const r = root0(l); return legalKey.get(r.id) || r.id; };
  // 日本の情勢の段（図の一番上）：文字が重ならない行に上から詰める
  const SITU_TOP = TOP, rowEnd = [], situ = [];
  for (const [a, b, name, , hi] of SITU) {
    const [x0, x1] = spanX(a, b), label = name + ' ' + a.slice(0, 4) + (b ? '–' + b.slice(2, 4) : '');
    let r = 0; while (rowEnd[r] > x0 - 14) r++;
    rowEnd[r] = x1 + 8 + textW(label);
    situ.push({ x0, x1, y: SITU_TOP + r * 24, label, hi, period: !!b });
  }
  const Y = new Map(), groupTop = [];
  let y = SITU_TOP + rowEnd.length * 24 + GGAP;
  for (const [gi, [, lines]] of groups.entries()) {
    groupTop.push(y);
    let prev = null;
    for (const l of lines) {
      if (prev && (isBase || (gi >= 1 && !indep)) && root(prev) !== root(l)) y += FAM;
      y += (isBase ? l.pad || 0 : 0) * ROW; Y.set(l.id, y); y += ROW; prev = l;
    }
    if (lines.length) y += GGAP - ROW;
  }
  const shown = LINES.filter(l => Y.has(l.id));

  // セッションの中の位置。法人のセッションは data.js の指定、ほかは行の順から決める。
  const sessions = [...LEG.map(live), ...relS], mem = new Map(shown.map(l => [l.id, []]));
  for (const s of sessions) {
    const ms = [...new Set(s.members.map(m => m.id))].filter(id => Y.has(id)).sort((a, b) => Y.get(a) - Y.get(b));
    s.slots = [];
    if ((ms.length < 2 && !s.legal) || (s.anchor && !Y.has(s.anchor))) continue;
    // 法人のセッションの線が、ほかの定義の並びで離れた行にある場合（色相など）は描かない。
    // 離れた行の線を一時期だけ寄せると、ほかの線を横切る長い移動と、線の入らない空の帯が残るため。
    if (s.legal && !isBase && (Y.get(ms[ms.length - 1]) - Y.get(ms[0])) / ROW > ms.length + 1) continue;
    const anchor = s.anchor || ms[Math.floor((ms.length - 1) / 2)], ai = ms.indexOf(anchor);
    s.anchorY = Y.get(anchor); s.anc = anchor;
    for (const m of s.members) {
      const l = byId[m.id];
      if (!Y.has(l.id)) continue;
      const off = s.legal ? m.off : ms.indexOf(l.id) - ai;
      const xa = X(D(m.from)), xb = m.to ? X(D(m.to)) : Infinity;
      if (xb <= l.x0 || xa >= l.x1) continue;
      const slot = { id: l.id, off, ty: s.anchorY + off * gap(), xa: Math.max(xa, l.x0), xb, x1: Math.min(xb, l.x1), born: xa <= l.x0, from: m.from, to: m.to, sn: s.name, legal: !!s.legal };
      mem.get(l.id).push(slot); s.slots.push(slot);
    }
  }
  // 空いた行を詰める：終わった線の行を、後から始まる線に使い回す（StoryFlow などの配置と同じ考え方）。
  // 同じ時期に並ぶ線どうしの上下の順は変えない。順位（rankOf）・束の中の順・右端の社名の順は、詰める前の行 R で決める。
  const R = new Map(Y); let iv = null;
  if (compactOn) {
    // 線が行を占める x の範囲：線、始まりの社名、終わりの社名、改称の名前、属するセッションの期間（帯と名前）
    const PADX = 16; iv = new Map(shown.map(l => {
      let a = l.x0 - (!l.from || indep || apart(l) ? 11 + textW(l.first || l.last || '') : 0), b = l.end ? l.x1 : Infinity;
      if (l.end && l.last && !l.ren && !l.nolast) a = Math.min(a, (l.labelAt ? X(l.labelAt) : l.x1 - 12) - textW(l.last));
      if (l.end && l.nolast && !l.ren && !(!l.from || indep || apart(l))) b = l.x1 + 11 + textW(l.first);   // 始まりに名前を出さない線（分かれてできた線）は、終わりに名前を出す
      for (const [dt, nm] of l.ren || []) { const x = X(D(dt)), w = textW(nm) + 4; a = Math.min(a, x - w - 2); b = Math.max(b, x + 62 + w); }
      return [l.id, [a, b]];
    }));
    // ponytail: セッションに属する線は、セッションの全期間その行を占めるものとして扱う（線の範囲とセッションの期間を 1 つの区間にまとめる）。
    // 束へ寄る線・枝が通る範囲にほかの線を入れないため。詰め方が足りない場合は、線ごとに複数の区間を持たせる。
    for (const s of sessions) {
      if (!s.slots.length) continue;
      const xa0 = Math.min(...s.slots.map(m => m.xa)), x1m = Math.max(...s.slots.map(m => m.x1)), w = textW(s.name), mid = (xa0 + Math.min(x1m, XE)) / 2;
      const a = Math.min(xa0 - CW, mid - w), b = Math.max(x1m + CW, mid + w, xa0 + 4 + w);
      for (const m of s.slots) { const v = iv.get(m.id); v[0] = Math.min(v[0], a); v[1] = Math.max(v[1], b); }
    }
    const rootOf = new Map(shown.map(l => [l.id, root(l)])), par = l => !indep && !apart(l) && (l.into || l.from);
    // ponytail: 順に 1 本ずつ、範囲が重なる前の線の全てより下の最も上の行に置く（O(n²)、最小の高さの保証はない）。線が数千本になったら走査線に変える。
    y = groupTop[0]; groupTop.length = 0;
    for (const [gi, [, lines]] of groups.entries()) {
      groupTop.push(y);
      const fam = isBase || (gi >= 1 && !indep); let bottom = y;
      // hit：2 本が同じ行を使えない（範囲が重なる、または吸収・分割の曲線でつながる親子）。need：上の線 k と下の線 l の間に要る幅
      const pad = l => (isBase ? l.pad || 0 : 0) * ROW, pos = new Map(lines.map((l, i) => [l.id, i]));
      const hit = (k, l) => { const [a, b] = iv.get(l.id), [c, d] = iv.get(k.id); return (a < d + PADX && c < b + PADX) || par(l) === k.id || par(k) === l.id; };
      const need = (k, l) => ROW + pad(l) + (fam && rootOf.get(k.id) !== rootOf.get(l.id) ? FAM : 0);
      lines.forEach((l, i) => {
        let yy = y + pad(l);
        for (let j = 0; j < i; j++) if (hit(lines[j], l)) yy = Math.max(yy, Y.get(lines[j].id) + need(lines[j], l));
        Y.set(l.id, yy); bottom = Math.max(bottom, yy);
      });
      // 親より上に並ぶ線（親の上側の子と、その子孫）は、親の側へ寄せる。上へ詰めたままだと、親との間に、先に終わった兄弟の行の分の余白が残るため
      // （例：JR東海と国鉄の間に、1906〜07 年に国有化された私鉄の行が残る）。後ろの線から順に、下の線に当たるまで下げる。
      const upside = l => { for (let q = byId[par(l)]; q; q = byId[par(q)]) if (pos.get(q.id) > pos.get(l.id)) return true; return false; };
      for (let i = lines.length - 1; i >= 0; i--) {
        const l = lines[i]; if (!upside(l)) continue;
        let yy = Infinity;
        for (let j = i + 1; j < lines.length; j++) if (hit(l, lines[j])) yy = Math.min(yy, Y.get(lines[j].id) - need(l, lines[j]));
        if (yy < Infinity && yy > Y.get(l.id)) Y.set(l.id, yy);
      }
      if (lines.length) y = bottom + GGAP;
    }
    for (const s of sessions) if (s.slots.length) { s.anchorY = Y.get(s.anc); for (const m of s.slots) m.ty = s.anchorY + m.off * gap(); }
  }
  // 縦位置を法人別に合わせる：行の y を、渡された値（opt.y）か保存した値で置き換える。セッションに入る線は上下の順を保ったまま空いた行を挿み、
  // セッションに入らない線（まっすぐな線）は法人別の図の社名の y に近い空きへ置く。交差の数が変わらないことは yalign.js が countCrossings で確かめて保存する。
  // 値が 1 本でも欠ける場合（データを作り直したあとなど）は置き換えない。
  const yv = !isBase && (opt.y || (yal && order && yal.order.join() === order.join() && yal.y)), main = isBase ? [] : [...groups[0][1], ...groups[1][1]];
  const aligned = !!yv && main.length > 0 && main.every(l => yv[l.id] != null);
  if (aligned) {
    const fl = (groups[2] || [, []])[1], foldAt = fl.length > 0 && fl.every(l => yv[l.id] != null);   // 開いた折り畳みの線も、値があれば法人別の y の近くに置く
    for (const l of foldAt ? [...main, ...fl] : main) { Y.set(l.id, yv[l.id]); R.set(l.id, yv[l.id]); }
    y = Math.max(...main.map(l => Y.get(l.id)), ...(foldAt ? fl.map(l => Y.get(l.id)) : [])) + GGAP;
    groupTop[1] = null;
    if (groups[2]) { const d = y - groupTop[2]; groupTop[2] = y; if (fl.length && !foldAt) { for (const l of fl) Y.set(l.id, Y.get(l.id) + d); y = Math.max(...fl.map(l => Y.get(l.id))) + GGAP; } }
    for (const s of sessions) if (s.slots.length) { s.anchorY = Y.get(s.anc); for (const m of s.slots) m.ty = s.anchorY + m.off * gap(); }
  }
  // 線の y 座標
  const yAt = (l, x) => {
    let y = Y.get(l.id);
    // 所属の変位は足し合わせない。同じ時刻に複数の所属が重なると変位が二重になり、線が跳ね上がるため。
    // 重みが最も大きい所属（同じなら後に始まった所属）の変位のみを使う。
    let bestK = 0, bestDy = 0;
    for (const m of mem.get(l.id)) {
      const k = x <= m.xa ? (m.born ? 1 : smooth((x - (m.xa - CW)) / CW)) : x <= m.xb ? 1 : 1 - smooth((x - m.xb) / CW);
      if (k > 0 && k >= bestK) { bestK = k; bestDy = (m.ty - Y.get(l.id)) * k; }
    }
    y += bestDy;
    const p = !indep && !apart(l) && byId[l.into || l.from];
    if (p && Y.has(p.id)) {
      // 曲線の幅は CW。線が CW より短い場合は、線の長さに合わせる（短い線も自分の行から始まり、終点で親に届く）
      const w = Math.min(CW, Math.max(1, l.x1 - l.x0));
      if (l.into) y += (pY(p, x) - y) * smooth((x - (l.x1 - w)) / w);
      else y += (pY(p, Math.min(x, p.x1)) - y) * (1 - smooth((x - l.x0) / w));
    }
    return y;
  };
  // 線の点列：始点、整数の x ごとの点、終点
  const geo = new Map();
  // 親の線の y は、計算済みの点列から引く（子の線ごとに親をたどって計算し直さない）
  const pY = (p, x) => { const g = geo.get(p.id); return g && Number.isInteger(x) && x >= g.xi && x < g.xi + g.ys.length ? g.ys[x - g.xi] : yAt(p, x); };
  const depth = l => { let n = 0; while (l.into || l.from) { l = byId[l.into || l.from]; n++; } return n; };
  for (const l of [...shown].sort((a, b) => depth(a) - depth(b))) {   // 親を先に計算する
    // y が変わりうるのは、所属の出入りと親への合流・分岐の幅 CW の区間（窓）の中だけである。
    // 窓の外では y が一定のため、窓の外が続く間は直前の値を使い、yAt を呼ばない（配置の計算を速くするため）。
    const xi = Math.ceil(l.x0 + 1e-6), n = Math.max(0, Math.ceil(l.x1) - xi), ys = new Array(n), win = new Uint8Array(n + 1);
    const mark = (a, b) => { for (let i = Math.max(0, Math.floor(a) - xi - 1), e = Math.min(n, Math.ceil(b) - xi + 2); i < e; i++) win[i] = 1; };
    for (const m of mem.get(l.id)) { if (!m.born) mark(m.xa - CW, m.xa); if (m.xb !== Infinity) mark(m.xb, m.xb + CW); }
    const par = !indep && !apart(l) && byId[l.into || l.from];
    if (par && Y.has(par.id)) { if (l.into) mark(l.x1 - CW, l.x1); else mark(l.x0, l.x0 + CW); }
    for (let i = 0; i < n; i++) ys[i] = i > 0 && !win[i] && !win[i - 1] ? ys[i - 1] : yAt(l, xi + i);
    if (n && xi + n - 1 >= l.x1) ys.length = n - 1;
    geo.set(l.id, { xi, ys, ya: yAt(l, l.x0), yb: yAt(l, l.x1), home: Y.get(l.id), y: Y.get(l.id), row: R.get(l.id), curved: !!((!indep && !apart(l) && (l.into || l.from)) || mem.get(l.id).length) });
  }
  // 枝分かれ（Di Giacomo et al. 2020 の Storyline with Ubiquitous Actors）：1社が同じ時刻に複数のセッションに属するとき、
  // 線の本体は 1 つのセッション（重みが最も大きい所属）に入り、ほかの所属には本体から分かれた枝を入れる。
  // 枝の y は「本体 + (所属の位置 − 本体) × 所属の重み」とし、本体から滑らかに分かれ、所属が終わると本体へ戻る。
  const branches = [];
  if (!isBase && branchOn) for (const l of shown) {
    const g = geo.get(l.id), ms = mem.get(l.id);
    if (ms.length < 2) continue;
    for (const m of ms) {
      if (m.legal) continue;   // 法人のセッション（合併していた期間）には枝を出さない。同じ会社が同時に 2 つの法人に属することはないため
      const kOf = x => x <= m.xa ? (m.born ? smooth((x - l.x0) / CW) : smooth((x - (m.xa - CW)) / CW)) : x <= m.xb ? 1 : 1 - smooth((x - m.xb) / CW);
      let seg = null;
      // 枝として残すのは、所属の重みが 1 の時刻（セッションに入りきった時刻）に本体と離れている区間のみ。
      // 出入りの途中だけ本体とずれる短い区間は、枝ではなく曲線の形の差なので描かない。
      const flush = () => { if (seg && seg.nfull >= CW && seg.ys.length > 2) branches.push(seg); seg = null; };   // 同時の期間が曲線の幅 CW より短い枝は描かない（分かれる曲線と戻る曲線が重なり、2本の線に見えるため）
      for (let i = 0; i < g.ys.length; i++) {
        const x = g.xi + i, t = g.ys[i], k = kOf(x), dy = (m.ty - t) * k;
        if (Math.abs(dy) > 0.5) {
          if (!seg) seg = { id: l.id, sn: m.sn, legal: m.legal, xi: Math.max(g.xi, x - 1), ys: i > 0 ? [g.ys[i - 1]] : [], curved: true };
          seg.ys.push(t + dy); if (k > 0.999 && x > m.xa && x < m.xb && ms.some(o => o !== m && o.xa < x && x < o.xb)) seg.nfull = (seg.nfull || 0) + 1;   // 別の所属と本当に同時の時刻
        } else if (seg) { seg.ys.push(t); flush(); }
      }
      flush();
    }
  }
  // 右端の社名：線の終わりの真横（yb）に置く。隣の社名と重なる場合のみ、重なる社名の組をまとめて上下に広げ、
  // 組の位置は、各社名の理想の位置からのずれの平均が 0 になる所にする（順は yb の順のまま。引き出し線は交差しない）。
  {
    const hOf = l => l.logo ? 24 : 19;
    const its = shown.filter(l => !l.end).map(l => ({ l, d: geo.get(l.id).yb, h: hOf(l) })).sort((p, q) => p.d - q.d || R.get(p.l.id) - R.get(q.l.id));
    const grs = [];
    for (const it of its) {
      let g = { its: [it], offs: [0], y: it.d };
      while (grs.length) {
        const p = grs[grs.length - 1], pl = p.its[p.its.length - 1], gap = (pl.h + g.its[0].h) / 2;
        if (p.y + p.offs[p.offs.length - 1] + gap <= g.y) break;
        grs.pop();
        const base = p.offs[p.offs.length - 1] + gap, m = { its: [...p.its, ...g.its], offs: [...p.offs, ...g.offs.map(o => o + base)] };
        m.y = m.its.reduce((s, x, i) => s + x.d - m.offs[i], 0) / m.its.length;
        g = m;
      }
      grs.push(g);
    }
    for (const g of grs) g.its.forEach((it, i) => { geo.get(it.l.id).home = g.y + g.offs[i]; });
  }
  const AXIS_Y = y + 4;
  return { relKey, rel, isBase, indep, opt, aligned, iv, fold, apart, groups, groupTop, sessions, inRel, shown, geo, branches, order, finalOf: finalOut, situ, SITU_TOP, AXIS_Y, H: AXIS_Y + 44 };
}

// 交差の数：整数の x ごとの y を比べ、2 本の線の上下が入れ替わった回数を数える
// 交差の数：2本の線の上下の符号が入れ替わる回数。符号が変わりうるのは、どちらかの線の y が変わる列だけなので、
// 重なる範囲の最初の列と、2本の「y が変わる列」の和集合だけで符号を調べる（全ての列を調べた結果と同じ数になる）。
function countCrossings(L) {
  // 枝は別の線として数える。ただし同じ会社の本体と枝、枝どうしの交差は数えない
  const g = [...L.shown.filter(l => !L.fold.has(l.id)).map(l => Object.assign(L.geo.get(l.id), { own: l.id })), ...(L.branches || []).map(b => Object.assign(b, { own: b.id }))];
  for (const G of g) if (!G.mv) {
    const mv = []; let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < G.ys.length; i++) { const y = G.ys[i]; if (y < lo) lo = y; if (y > hi) hi = y; if (i && y !== G.ys[i - 1]) mv.push(G.xi + i); }
    G.mv = mv; G.lo = lo; G.hi = hi;
  }
  let n = 0;
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
    const A = g[i], B = g[j];
    if (A.own === B.own || (!A.curved && !B.curved)) continue;   // 曲がらない線どうしは交差しない
    const xs = Math.max(A.xi, B.xi), xe = Math.min(A.xi + A.ys.length, B.xi + B.ys.length);
    // 重なる期間がない線どうしと、y の範囲が重ならない線どうし（一方が常に上）は交差しない
    if (xs >= xe || (!A.mv.length && !B.mv.length) || A.hi < B.lo - 0.05 || B.hi < A.lo - 0.05) continue;
    let prev = 0, p = 0, q = 0, x = xs;
    const am = A.mv, bm = B.mv;
    while (p < am.length && am[p] <= xs) p++;
    while (q < bm.length && bm[q] <= xs) q++;
    while (x < xe) {
      const d = A.ys[x - A.xi] - B.ys[x - B.xi], s = d > 0.05 ? 1 : d < -0.05 ? -1 : 0;
      if (s && prev && s !== prev) n++;
      if (s) prev = s;
      const nx = Math.min(p < am.length ? am[p] : Infinity, q < bm.length ? bm[q] : Infinity);
      if (nx === am[p]) p++; if (nx === bm[q]) q++;
      x = nx;
    }
  }
  return n;
}

// 並びの探索：発見的な並びを初期値に、交差の数が減る「隣の入れ替え」と「1 つを別の位置へ移す」を採用していく。
// 結果は optimize.js が data-order.js に保存する（ページを開くたびには計算しない）。
// 探索の乱数：種を指定できる擬似乱数（mulberry32）。同じ種なら同じ探索になり、種を変えて結果の揺らぎを測れる
let rand = Math.random;
const seedRand = s => { let t = s >>> 0; rand = () => { t += 0x6D2B79F5; let r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; };
function optimize(relKey, budgetMs = 60000, cost = o => countCrossings(layout(relKey, { order: o })), init = null, maxEvals = Infinity) {
  const t0 = performance.now(), go = () => performance.now() - t0 < budgetMs && evals < maxEvals;   // 時間か評価の回数で止める
  let evals = 1;
  let order = (init || layout(relKey, { noSaved: true }).order).slice(), best = cost(order);
  const start = best;
  let improved = true;
  while (improved && go()) {
    improved = false;
    for (let i = 0; i + 1 < order.length && go(); i++) {
      const o = order.slice(); [o[i], o[i + 1]] = [o[i + 1], o[i]];
      const c = cost(o); evals++;
      if (c < best) { best = c; order = o; improved = true; }
    }
    for (let k = 0; k < order.length && go(); k++) {
      const i = Math.floor(rand() * order.length), j = Math.floor(rand() * order.length);
      if (i === j) continue;
      const o = order.slice(); o.splice(j, 0, o.splice(i, 1)[0]);
      const c = cost(o); evals++;
      if (c < best) { best = c; order = o; improved = true; }
    }
  }
  return { order, start, best, evals, ms: Math.round(performance.now() - t0) };
}

// ---- ビューの間の並びの結合（storyline-alignment の docs/RQ-multi-relation.md（非公開））---------------------------------
// 目的関数：Σ_r C_r(π_r) + λ Σ_{r<s} w_rs D(π_r, π_s)。C は交差の数、D は並び順の距離。
// D：2つのビューに共通する線の組のうち、上下の順が逆になる組の割合（正規化した Kendall の τ 距離、0〜1）。
// 折り畳んだ線（その図の最初のセッションより前に終わった線）は順位に入れないため、D は両方の図で折り畳まれていない線の組だけで数える。交差の数 C にも入れない。
const VIEWS6 = ['base', 'A', 'B', 'C', 'D', 'E'];
const rankOf = L => { const ids = [...L.geo.keys()].filter(id => !L.fold.has(id)).sort((p, q) => L.geo.get(p).row - L.geo.get(q).row); return new Map(ids.map((id, i) => [id, i])); };
function orderDist(ra, rb) {
  const ids = [...ra.keys()].filter(id => rb.has(id)), n = ids.length; let bad = 0;
  for (let i = 0; i < n; i++) { const a = ra.get(ids[i]), b = rb.get(ids[i]); for (let j = i + 1; j < n; j++) if ((a - ra.get(ids[j])) * (b - rb.get(ids[j])) < 0) bad++; }
  return n > 1 ? bad / (n * (n - 1) / 2) : 0;
}
// 組の重み w_rs。方式：star＝法人別との組、all＝全ての組、seq＝切り替えの順（タブの順）で隣の組、subset＝選んだビューどうし
const pairW = (method, r, s, sel) => method === 'star' ? +(r === 'base' || s === 'base')
  : method === 'all' ? 1 : method === 'seq' ? +(Math.abs(VIEWS6.indexOf(r) - VIEWS6.indexOf(s)) === 1)
  : method === 'subset' ? +(sel.includes(r) && sel.includes(s)) : 0;
// 並びを動かせるビューは B・C・D（法人別は固定の行、資本は親子の木の順、色相は色相の順で決まるため）
const FREE = ['B', 'C', 'D'];
function coupledOptimize(method, lambda, maxEvals = 1000, rounds = 2, sel = VIEWS6, start = ORDER, seed = 1) {
  seedRand(seed);
  const orders = {}, ranks = {};
  for (const k of VIEWS6) { const L = layout(k, start[k] && FREE.includes(k) ? { order: start[k] } : {}); orders[k] = (L.order || []).slice(); ranks[k] = rankOf(L); }
  const free = FREE.filter(k => method !== 'subset' || sel.includes(k));
  for (let r = 0; r < rounds; r++) for (const k of free) {
    const cost = o => { const L = layout(k, { order: o }), rk = rankOf(L);
      return countCrossings(L) + lambda * VIEWS6.reduce((s, v) => s + (v === k ? 0 : pairW(method, k, v, sel) * orderDist(rk, ranks[v])), 0); };
    orders[k] = optimize(k, Infinity, cost, orders[k], maxEvals).order;   // 評価の回数で止める（並列の実行の混み具合に左右されないため）
    ranks[k] = rankOf(layout(k, { order: orders[k] }));
  }
  return { orders: Object.fromEntries(free.map(k => [k, orders[k]])), ...coupledMetrics(orders) };
}
// 指標：ビューごとの交差の数と、全ての組の並び順の距離
function coupledMetrics(orders) {
  const L = Object.fromEntries(VIEWS6.map(k => [k, layout(k, orders[k] && FREE.includes(k) ? { order: orders[k] } : {})]));
  const crossings = Object.fromEntries(VIEWS6.map(k => [k, countCrossings(L[k])])), rk = Object.fromEntries(VIEWS6.map(k => [k, rankOf(L[k])])), dist = {};
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) dist[VIEWS6[i] + '-' + VIEWS6[j]] = +orderDist(rk[VIEWS6[i]], rk[VIEWS6[j]]).toFixed(3);
  return { crossings, dist };
}

// StoryFlow（Liu et al. 2013）の 5.2 の並べ方：階層の制約のもとで、同じ親の節点を線の数が多い順に、
// 交差が最小になる位置へ1つずつ入れる（同じ数なら上）。まとまり（最後に属するセッション）の階層と、
// まとまりの中の階層の両方に行い、交差の数が変わらなくなるか 20 回に達するまで繰り返す。docs/StoryFlow-ordering.md
function optimizeSF(relKey, maxIter = 20) {
  const t0 = performance.now(), L0 = layout(relKey, { noSaved: true }), keep = RELS[relKey].keepOrder;
  const cost = o => countCrossings(layout(relKey, { order: o }));
  const blockOf = id => L0.finalOf.get(id), blocks = [];
  for (const id of L0.order) { const b = blocks.find(b => blockOf(b[0]) === blockOf(id)); b ? b.push(id) : blocks.push([id]); }
  const insertAll = (items, size, build) => {   // items の並びを貪欲な挿入で決める
    const rest = items.slice().sort((p, q) => size(q) - size(p));
    let placed = [rest.shift()];
    // 未配置の節点は、元の並びのまま末尾に置いて評価する（並びが全ての線を含まないと、layout が発見的な並びに戻るため）
    const tail = done => items.filter(x => !done.includes(x));
    for (const it of rest) {
      let best = Infinity, bi = 0;
      for (let i = 0; i <= placed.length; i++) { const o = [...placed.slice(0, i), it, ...placed.slice(i)]; const c = cost(build([...o, ...tail(o)])); if (c < best) { best = c; bi = i; } }
      placed.splice(bi, 0, it);
    }
    return placed;
  };
  let order = L0.order.slice(), best = cost(order); const start = best; let it = 0;
  for (; it < maxIter; it++) {
    const prev = best;
    if (!keep) {   // まとまりの階層
      const bs = insertAll(blocks.slice(), b => b.length, bs => bs.flat());
      blocks.splice(0, blocks.length, ...bs);
    }
    for (let k = 0; k < blocks.length; k++) if (blocks[k].length > 1) {   // まとまりの中の階層
      blocks[k] = insertAll(blocks[k], id => 1, ids => blocks.map((b, j) => j === k ? ids : b).flat());
    }
    order = blocks.flat(); best = cost(order);
    if (best >= prev) break;
  }
  return { order, start, best, iter: it + 1, ms: Math.round(performance.now() - t0) };
}

// ---- 描画 ------------------------------------------------------------------
// 路線図型の曲げ方（metro-storyline の timeline.html と同じ）：y が変わる区間を、水平 → 45° の面取り → 垂直 → 45° → 水平の折れ線に置き換える。
// 点列（配置・交差の数・文字の検査が使う geo.ys）は変えず、描く形だけを変える。垂直の区間は、y が変わる区間の中央の x に置く。
// ponytail: 同じ区間で同時に動く線の垂直の区間は同じ x に重なる（ずらす幅が CW=18 px の中に取れないため）。重なりが読みにくい場合は CW を広げて線ごとに x をずらす。
const CH = 6;   // 面取りの大きさ（px）
const cham = pts => {
  const out = [pts[0]];
  const push = p => { const n = out.length; if (n > 1 && Math.abs(out[n - 1][1] - p[1]) < 0.05 && Math.abs(out[n - 2][1] - p[1]) < 0.05) out[n - 1] = p; else out.push(p); };
  for (let i = 0; i < pts.length - 1;) {
    const a = pts[i], sg = Math.sign(pts[i + 1][1] - a[1]);
    if (Math.abs(pts[i + 1][1] - a[1]) < 0.05) { push(pts[++i]); continue; }
    let j = i + 1;
    while (j < pts.length - 1 && (pts[j + 1][1] - pts[j][1]) * sg >= 0.05) j++;   // 同じ向きに y が変わり続ける区間
    const b = pts[j], c = Math.min(CH, Math.abs(b[1] - a[1]) / 2, (b[0] - a[0]) / 2), xm = (a[0] + b[0]) / 2;
    push([xm - c, a[1]]); out.push([xm, a[1] + sg * c], [xm, b[1] - sg * c], [xm + c, b[1]]); push(b);
    i = j;
  }
  return out;
};
const dOf = pts => 'M' + cham(pts).map(p => `${+p[0].toFixed(1)} ${+p[1].toFixed(1)}`).join('L');
const pathOf = (l, g, t = 1, g0 = null, step = 1) => {   // t：旧配置 g0 から新配置 g への補間の割合
  const mix = (a, b) => g0 ? b + (a - b) * (1 - t) : b;
  const pts = [[l.x0, mix(g0 && g0.ya, g.ya)]];
  for (let i = 0; i < g.ys.length; i += step) pts.push([g.xi + i, mix(g0 && g0.ys[i], g.ys[i])]);
  pts.push([l.x1, mix(g0 && g0.yb, g.yb)]);
  return dOf(pts);
};
// 線の一部の点列：pathTo は始点から x まで、pathFrom は x から終点まで
const pathTo = (l, g, x) => { const pts = [[l.x0, g.ya]]; for (let i = 0; i < g.ys.length && g.xi + i <= x; i++) pts.push([g.xi + i, g.ys[i]]); return dOf(pts); };
const pathFrom = (l, g, x) => { const i0 = Math.max(0, Math.ceil(x - g.xi)); if (i0 >= g.ys.length) return pathOf(l, g);
  return dOf([...g.ys.slice(i0).map((y, i) => [g.xi + i0 + i, y]), [l.x1, g.yb]]); };
const leadOf = (l, ye, home) => dOf([[l.x1, ye], [LX, home]]);

function draw(L) {
  const { AXIS_Y, H, isBase } = L;
  let out = '', evs = '';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  // 元号の帯
  ERAS.forEach(([n, y], i) => {
    const x0 = X(Math.max(y, 1870)), x1 = i + 1 < ERAS.length ? X(ERAS[i + 1][1]) : XE;
    out += `<rect x="${x0}" y="14" width="${x1 - x0}" height="${AXIS_Y - 14}" fill="${i % 2 ? '#fff' : '#F6F7F8'}"/>`
         + `<text class="era" x="${x0 + 8}" y="32" fill="${SUB}">${n}</text>`;
  });
  // 強調する情勢：図の縦幅全体の背景帯（単発の出来事は縦線）
  for (const s of L.situ) if (s.hi)
    out += s.period ? `<rect x="${s.x0 + 1}" y="44" width="${s.x1 - s.x0 - 2}" height="${AXIS_Y - 44}" fill="${HI}"/>`
                    : `<line x1="${s.x0}" x2="${s.x0}" y1="44" y2="${AXIS_Y}" stroke="${HI_INK}" stroke-width="2"/>`;
  // 時間軸：目盛りと年の数字（図の上と下）
  const labeled = [];
  for (const y of [...Array(2027 - 1870).keys()].map(i => 1870 + i).sort((a, b) => (b % 10 === 0) - (a % 10 === 0))) {
    const ok = y % 10 === 0 || (y % 5 === 0 && rate(y) >= WIDE);
    if (ok && labeled.every(v => Math.abs(X(v) - X(y)) >= 30)) labeled.push(y);
  }
  for (let y = 1870; y <= 2026; y++) {
    const r = rate(y), isL = labeled.includes(y);
    if (!isL && !(r >= WIDE || y % 5 === 0)) continue;
    if (isL) out += `<line x1="${X(y)}" x2="${X(y)}" y1="60" y2="${AXIS_Y}" stroke="#E4E7EA"/>`
                 + `<text class="yr" x="${X(y)}" y="54" text-anchor="middle" fill="${SUB}">${y}</text>`
                 + `<text class="yr" x="${X(y)}" y="${AXIS_Y + 24}" text-anchor="middle" fill="${INK}">${y}</text>`;
    out += `<line x1="${X(y)}" x2="${X(y)}" y1="${AXIS_Y}" y2="${AXIS_Y + (isL ? 8 : 4)}" stroke="${INK}"/>`;
  }
  out += `<path d="M${ML} ${AXIS_Y}H${XE + 14}m-7 -4l7 4l-7 4" stroke="${INK}" fill="none"/>`;
  for (let y = Y0; y <= Y1; y++) if (rate(y) >= WIDE)   // 1年の幅を広げた年は軸を太くする
    out += `<line x1="${X(y)}" x2="${X(y + 1)}" y1="${AXIS_Y}" y2="${AXIS_Y}" stroke="${INK}" stroke-width="4"/>`;
  out += `<text x="${XE + 20}" y="${AXIS_Y + 4}" fill="${INK}">年</text>`;

  // セッションの背景帯と名前（切り替えのときは、線が動いたあとに現れる）
  let bands = '', names = '', stops = '';
  // 名前を置いた範囲。線の始まりの社名は位置が決まっているため、改称の名前を探す前に全て登録しておく
  // （登録しないと、後で描く線の始まりの社名と、先に置いた改称の名前が重なる）。
  const free = l => !l.from || L.indep || L.apart(l);   // 始まりに社名を出す線（独立に作る図では、分かれてできた線も親から離れて始まる）
  const placed = L.shown.filter(free).map(l => { const g = L.geo.get(l.id), w = textW(l.first || l.last || '') * 0.85 + 12; return [l.x0 - 5 - w, g.ya - 9, l.x0 - 5, g.ya + 8]; });   // 起点の名札の範囲
  // 名前の置き場所を探すときに調べる線を、y の区画（64px）ごとに引けるようにする（全ての線を毎回調べない。描画を速くするため）
  const BK = 64, bucket = [];
  for (const o of L.shown) { const og = L.geo.get(o.id); let lo = Math.min(og.ya, og.yb), hi = Math.max(og.ya, og.yb); for (const y of og.ys) { if (y < lo) lo = y; if (y > hi) hi = y; }
    for (let k = Math.max(0, Math.floor(lo / BK)), e = Math.floor(hi / BK); k <= e; k++) (bucket[k] || (bucket[k] = [])).push(og); }
  const near = (ya, yb) => { const r = []; for (let k = Math.max(0, Math.floor(ya / BK)), e = Math.floor(yb / BK); k <= e; k++) if (bucket[k]) r.push(...bucket[k]); return r; };
  noLabel.length = 0;   // 置き場所がなく名前を出せなかった改称（検査で数える）（改称の名前を、セッションの名前とほかの改称の名前に重ねない）
  for (const s of L.sessions) {
    if (!s.slots.length) continue;
    const P = (thick ? 9 : LW) / 2 + 5, tys = [...s.slots.map(m => m.ty), ...(s.legal ? [s.anchorY] : [])];
    // ホーム（路線図型）：白地・濃い枠の角丸の四角を線の下に置く。所属ごとの四角を、枠の色で太く描いたあとに白で塗り重ね、合わせた形の外側だけに枠を残す
    const rs = [];
    for (const m of s.slots) {
      const y0 = (s.legal ? Math.min(s.anchorY, m.ty) : m.ty) - P, y1 = (s.legal ? Math.max(s.anchorY, m.ty) : m.ty) + P, x1 = Math.min(m.x1, XE);
      rs.push(`x="${m.xa}" y="${y0}" width="${Math.max(0, x1 - m.xa)}" height="${y1 - y0}" rx="${s.legal ? 8 : 5}"`);
      // 停車の印：所属の期間の中央で、線の上に白い小さな丸を置く（線または枝がその位置を通るときだけ）
      for (const [id, ty, xa, xb] of [[m.id, m.ty, m.xa, x1], ...(s.legal && m === s.slots[0] ? [[s.anc, s.anchorY, Math.min(...s.slots.map(q => q.xa)), Math.max(...s.slots.map(q => Math.min(q.x1, XE)))]] : [])]) {
        const g = L.geo.get(id), x = Math.round((xa + xb) / 2); if (!g || xb - xa < 8) continue;
        const on = o => Math.abs(o.ys[x - o.xi] - ty) < 0.5;
        if (on(g) || L.branches.some(b => b.id === id && on(b))) stops += `<circle cx="${x}" cy="${ty}" r="${Math.min(2.2, widthOf(byId[id]) / 2 - 0.6)}"/>`;
      }
    }
    bands += rs.map(r => `<rect ${r} fill="${PF}" stroke="${PF}" stroke-width="3"/>`).join('') + rs.map(r => `<rect ${r} fill="#fff"/>`).join('');
    if (!s.legal && L.rel.tree) for (const m of s.slots) {   // 入れ子の帯：直接の親と子を、内側の濃い帯で囲む
      const par = s.slots.find(q => q.id === L.rel.tree[m.id]);
      if (!par) continue;
      const x0 = Math.max(m.xa, par.xa), x1 = Math.min(m.x1, par.x1, XE), y0 = Math.min(m.ty, par.ty) - P + 2, y1 = Math.max(m.ty, par.ty) + P - 2;
      if (x1 > x0) bands += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="4" fill="#C3CAD2"/>`;
    }
    const xa0 = Math.min(...s.slots.map(m => m.xa)), x1m = Math.max(...s.slots.map(m => Math.min(m.x1, XE)));
    const top = Math.min(...tys) - P, bot = Math.max(...tys) + P;
    let lx = (xa0 + x1m) / 2, ly = s.below ? bot + 15 : top - 6;
    if (s.legal) {   // 法人のセッションの名前：ほかの線に重ならない位置を、上・下・左寄せ・右寄せの順に探す
      const w = textW(s.name) * 0.9;
      const cands = [[lx, top - 6], [lx, bot + 15], [xa0 + w / 2, top - 6], [xa0 + w / 2, bot + 15], [x1m - w / 2, top - 6], [x1m - w / 2, bot + 15], [lx, top - 18], [lx, bot + 27]];
      const hitLine = (cx, by) => near(by - 12, by + 3).some(og => { for (let xx = Math.ceil(cx - w / 2); xx < cx + w / 2; xx += 3) { const k = xx - og.xi; if (k >= 0 && k < og.ys.length && og.ys[k] > by - 12 && og.ys[k] < by + 3) return true; } return false; });
      const hitBox = (cx, by) => placed.some(b => cx - w / 2 < b[2] && b[0] < cx + w / 2 && by - 12 < b[3] && b[1] < by + 3);
      const p = cands.find(([cx, by]) => !hitLine(cx, by) && !hitBox(cx, by)) || cands[0];
      [lx, ly] = p; placed.push([lx - w / 2, ly - 12, lx + w / 2, ly + 3]);
    } else placed.push([xa0 + 4, top - 16, xa0 + 4 + textW(s.name) * 0.9, top - 1]);
    names += s.legal
      ? `<text class="lab band" x="${lx}" y="${ly}" text-anchor="middle" fill="${INK}">${esc(s.name)}</text>`
      : `<text class="lab band halo" x="${xa0 + 4}" y="${top - 4}" fill="${INK}">${esc(s.name)}</text>`;
  }
  out += `<g class="fade">${bands}</g>`;
  // 見出し・注釈・情勢の段
  let heads = '';
  L.groups.forEach(([name, lines], i) => {
    if (i === 2 && !isBase) heads += `<text class="lab grp foldbtn" x="0" y="${L.groupTop[i] - 30}" fill="${INK}" role="button" tabindex="0" aria-expanded="${foldOpen}">${foldOpen ? '▾' : '▸'} ${esc(name)}（${L.fold.size}社）</text>`;
    else if (L.aligned && i === 1) return;
    else if (L.aligned && i === 0 && L.groups[1][1].length) heads += `<text class="lab grp" x="0" y="${L.groupTop[0] - 30}" fill="${INK}">セッションに入る会社（${lines.filter(l => !l.end).length}社）と、入らない会社（薄い線、${L.groups[1][1].filter(l => !l.end).length}社）</text>`;
    else if (lines.length) heads += `<text class="lab grp" x="0" y="${L.groupTop[i] - 30}" fill="${INK}">${esc(name)}${isBase ? '' : `（${lines.filter(l => !l.end && (i === 0) === L.inRel.has(l.id)).length}社）`}</text>`;
  });
  if (isBase) for (const [g, yr, t, dy = 0] of NOTES) heads += `<text class="lab note" x="${X(yr)}" y="${L.groupTop[GROUPS.findIndex(x => x[0] === g)] - 30 + dy}" text-anchor="middle" fill="${INK}">${esc(t)}</text>`;
  heads += `<text class="lab grp" x="0" y="${L.SITU_TOP - 30}" fill="${INK}">日本の情勢</text>`;
  for (const s of L.situ) {
    heads += s.period ? `<rect x="${s.x0}" y="${s.y - 5}" width="${s.x1 - s.x0}" height="10" rx="5" fill="${s.hi ? HI_INK : '#AEB6BE'}"/>`
                      : `<path d="M${s.x0} ${s.y - 6}l6 6l-6 6l-6 -6z" fill="${s.hi ? HI_INK : INK}"/>`;
    heads += `<text class="lab situ" x="${s.x1 + 8}" y="${s.y + 4.5}" fill="${INK}"${s.hi ? ' font-weight="700"' : ''}>${esc(s.label)}</text>`;
  }
  out += `<g class="fade">${heads}</g>`;

  // 線・設立の印・社名・ロゴ。セッションに入らない線は薄くする（「法人別」以外）。
  for (const l of L.shown) {
    const g = L.geo.get(l.id), d = pathOf(l, g), dim = !isBase && !L.inRel.has(l.id);
    // 分かれ方の区別：親の線がそのあとも続く場合は「線区の引き継ぎ」とし、分かれる曲線を細い実線（1.5 px）にする。点線は「現存しない会社」だけに使う（利用者の指示、2026-12-21）。
    // 親の線がその日に終わる場合（国鉄の分割）は「分割」とし、実線のままにする。
    const par = !L.indep && !L.apart(l) && l.from && byId[l.from], transfer = par && (!par.end || D(par.end) > D(l.start) + 1e-6);
    out += `<g class="ln${dim ? ' dim' : ''}" data-id="${esc(l.id)}"><path class="vis${l.end ? ' gone' : ''}" d="${transfer ? pathFrom(l, g, l.x0 + CW) : d}" stroke="${l.c}" style="stroke-width:${widthOf(l)}"/>`
         + (transfer ? `<path class="xfer" d="${pathTo(l, g, l.x0 + CW)}" stroke="${l.c}" style="stroke-width:1.5"/>` : '')
         + `<path class="hit" d="${d}"/>`
         + L.branches.filter(b => b.id === l.id).map(b => { const bd = dOf(b.ys.map((y, i) => [b.xi + i, y]));
             return `<path class="br fade" d="${bd}" stroke="${l.c}" style="stroke-width:${widthOf(l)}"/><path class="hit" d="${bd}"/>`; }).join('');
    // 出来事の点：分岐（線区の引き継ぎ・分割）で始まる線の始点と、合併・廃止で終わる線の終点。押すと出来事の文と出典を出す
    if (l.from) evs += `<circle class="ev" data-id="${esc(l.id)}" data-k="s" cx="${l.x0}" cy="${g.ya}" r="3.6" stroke="${l.c}"/>`;
    if (l.end) evs += `<circle class="ev" data-id="${esc(l.id)}" data-k="e" cx="${l.x1}" cy="${g.yb}" r="3.6" stroke="${l.c}"/>`;
    // 起点の名札（路線記号）：線の始まりに、線の色の角丸の四角を置き、社名を白抜きで書く（白い字が読めるよう、明るい色は labelColor で暗くする）
    if (free(l)) { const nm = l.first || l.last || '', bw = textW(nm) * 0.85 + 12;   // 社名の右端は線の始まりの 11 px 左（名札にする前と同じ位置）に置き、名札と線の間は短い線でつなぐ
      out += `<path class="stub" d="M${l.x0 - 6} ${g.ya}H${l.x0}" stroke="${l.c}" style="stroke-width:${Math.min(widthOf(l), 4.5)}"/>`
           + `<rect class="badge" x="${l.x0 - 5 - bw}" y="${g.ya - 7}" width="${bw}" height="14" rx="7" fill="${labelColor(l)}"/>`
           + `<text class="lab first" x="${l.x0 - 11}" y="${g.ya + 4}" text-anchor="end">${esc(nm)}</text>`; }
    for (const [dt, nm] of l.ren || []) {   // 改称：線の上に短い縦線と、改称後の社名を出す（名前は、ほかの線と文字に重ならない位置に置く）
      const x = X(D(dt)); if (x <= l.x0 || x >= l.x1) continue;
      const i = Math.min(g.ys.length - 1, Math.max(0, Math.round(x - g.xi))), y = g.ys[i] ?? g.ya;
      const w = textW(nm) * 0.8 + 4, cands = [...[0, 18, 36, 60].flatMap(dx => [[x + 2 + dx, y - 7], [x + 2 + dx, y + 16]]), [x - w - 2, y - 7], [x - w - 2, y + 16], [x + 2, y - 19], [x + 2, y + 28], [x - w - 2, y - 19], [x - w - 2, y + 28]];   // 名前は矢印の右上（または右下）に置き、空きがなければ右へずらし、それでもなければ矢印の左に置く
      const ok = ([tx, ty]) => !placed.some(b => tx < b[2] && b[0] < tx + w && ty - 10 < b[3] && b[1] < ty + 2)
        && !near(ty - 11, ty + 3).some(og => { if (og.xi > tx + w || og.xi + og.ys.length < tx - 1) return false;
          for (let xx = Math.ceil(tx); xx < tx + w; xx++) { const k = xx - og.xi; if (k < 0 || k >= og.ys.length) continue; const a = og.ys[k], b = og.ys[k + 1] ?? a;   // 隣の点との間も調べる（急な曲線の見落としを防ぐ）
            if (Math.max(a, b) > ty - 11 && Math.min(a, b) < ty + 3) return true; } return false; });
      const pos = cands.find(ok);
      // 改称の印：線の上に、改称の位置から右向きの短い矢印を載せる（この位置から右がこの名前）
      // 改称の印：線そのものを、改称の位置から短い区間だけ矢印（→）の形にする
      const sw = widthOf(l), hh = sw / 2 + 3.5, len = 12;
      out += `<path class="renhead" d="M${x - 1} ${y - hh}L${x + len} ${y}L${x - 1} ${y + hh}Z" fill="${l.c}" stroke="#fff" stroke-width="1.2"/>`;
      if (!pos) noLabel.push(nm);
      if (pos) { placed.push([pos[0], pos[1] - 10, pos[0] + w, pos[1] + 2]); out += `<text class="lab ren" x="${pos[0]}" y="${pos[1]}" fill="${labelColor(l)}">${esc(nm)}</text>`; }
    }
    if (!l.end) out += `<path class="lead" d="${leadOf(l, g.yb, g.home)}" stroke="${l.c}"/>`
                     + (l.logo ? `<image href="logos/${esc(l.logo)}.svg" x="${LX + 6}" y="${g.home - 11}" width="72" height="22" preserveAspectRatio="xMinYMid meet"/>` : '')
                     + `<text class="lab now" x="${LX + (l.logo ? 86 : 6)}" y="${g.home + 4.5}" fill="${labelColor(l)}">${esc(l.last)}</text>`;
    else if (l.last && !l.ren && !l.nolast) out += `<text class="lab last" x="${l.labelAt ? X(l.labelAt) : l.x1 - 12}" y="${g.yb - 9}" text-anchor="end" fill="${INK}">${esc(l.last)}</text>`;
    else if (l.end && l.nolast && !l.ren && !free(l)) out += `<text class="lab last" x="${l.x1 + 11}" y="${g.yb + 4}" fill="${labelColor(l)}">${esc(l.first)}</text>`;   // 親から分かれて始まり、名前を始まりに出さない線は、終点の右に名前を出す
    out += '</g>';
  }
  svg.innerHTML = out + `<g class="fade stops">${stops}</g><g class="fade">${names}</g><g class="evs">${evs}</g>`;
}

// 切り替え：線を旧配置から新配置へ連続的に動かす。背景帯・名前・見出しは、線が動いたあとに現れる。
let cur = null, raf = 0, crossT = 0, mode = 'story';
const noLabel = [];
function show(relKey, opt = {}) {
  if (mode === 'map') return showMap(relKey);
  const L = layout(relKey, { hideOut: $('hide').checked && relKey !== 'base', ...opt }), old = cur;
  cancelAnimationFrame(raf); clearTimeout(crossT);
  svg.classList.toggle('first', !old);   // 最初の表示では、帯・名前を徐々に出す動きを使わない（重ねる層の計算が、スマートフォンで約 2 秒かかるため）
  draw(L);
  cur = L;
  refocus();
  const still = !old || matchMedia('(prefers-reduced-motion: reduce)').matches || opt.still;
  if (!still) {
    const els = [...svg.querySelectorAll('.ln')].map(el => {
      const l = byId[el.dataset.id], g = L.geo.get(l.id), g0 = old.geo.get(l.id);
      if (!g0) { el.classList.add('enter'); return null; }
      return { l, g, g0, vis: el.querySelector('.vis'), hit: el.querySelector('.hit'), c: el.querySelector('.badge'), stub: el.querySelector('.stub'), first: el.querySelector('.first'),
               lead: el.querySelector('.lead'), img: el.querySelector('image'), now: el.querySelector('.now'), last: el.querySelector('.last') };
    }).filter(Boolean);
    svg.classList.add('moving');
    const T = 900, t0 = performance.now(), H0 = old.H;
    const frame = now => {
      const u = Math.min(1, (now - t0) / T), t = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, done = u >= 1;
      const mix = (a, b) => a + (b - a) * t;
      svg.setAttribute('viewBox', `0 0 ${W} ${mix(H0, L.H)}`);
      for (const e of els) {
        const d = pathOf(e.l, e.g, t, e.g0, done ? 1 : 3), ya = mix(e.g0.ya, e.g.ya), yb = mix(e.g0.yb, e.g.yb), home = mix(e.g0.home, e.g.home);
        e.vis.setAttribute('d', d);
        if (done) e.hit.setAttribute('d', d);
        if (e.c) { e.c.setAttribute('y', ya - 7); e.stub.setAttribute('d', `M${e.l.x0 - 6} ${ya}H${e.l.x0}`); e.first.setAttribute('y', ya + 4); }
        if (e.lead) { e.lead.setAttribute('d', leadOf(e.l, yb, home)); e.now.setAttribute('y', home + 4.5); if (e.img) e.img.setAttribute('y', home - 11); }
        if (e.last) e.last.setAttribute('y', yb - 9);
      }
      if (done) svg.classList.remove('moving'); else raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  // 操作の欄の表示を合わせる
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-pressed', b.dataset.rel === relKey);
  $('reldesc').textContent = L.rel.desc;
  $('hidewrap').hidden = L.isBase;
  $('hue').hidden = relKey !== 'E'; if (relKey === 'E' && !$('hue').innerHTML) drawHueWheel();
  // 交差の数は、図を表示したあとで数える（表示を待たせないため）
  const moved = old && old.relKey !== relKey ? orderDist(rankOf(old), rankOf(L)) : null;   // 前の図と上下の順が逆になる線の組の割合
  $('stat').innerHTML = `セッションに入る線 <b>${pct(METRICS[relKey].cover)}</b>　交差 <b id="ncross">…</b> 回`
    + (moved !== null ? `　前の図から順が入れ替わる組 <b>${pct(moved)}</b>` : '');
  crossT = setTimeout(() => { L.crossings = countCrossings(L); if (cur === L) $('ncross').textContent = L.crossings.toLocaleString(); }, 1000);
}

// ---- セッションの定義ごとの指標（表3） ---------------------------------------
function metrics(key) {
  const ss = (key === 'base' ? LEGAL.map(s => ({ ...s, members: [...s.members, { id: s.anchor, from: s.members[0].from, to: s.members[0].to }] })) : RELS[key].sessions);
  const mem = ss.flatMap(s => s.members.filter(m => byId[m.id]).map(m => ({ ...m, l: byId[m.id], s })));
  const inside = new Set(mem.map(m => m.id));
  const joins = mem.filter(m => X(D(m.from)) > m.l.x0 + 1).length;
  const leaves = mem.filter(m => m.to && X(D(m.to)) < m.l.x1 - 1).length;
  let max = 0;
  for (const s of ss) for (const m of s.members) {   // 各セッションで、同時に属する線の数の最大
    const t = D(m.from) + 1e-3;
    max = Math.max(max, new Set(s.members.filter(n => D(n.from) <= t && (!n.to || D(n.to) > t)).map(n => n.id)).size);
  }
  return { sessions: ss.length, cover: inside.size / LINES.length, joins, leaves, max, lone: 1 - inside.size / LINES.length };
}
const pct = v => (v * 100).toFixed(0) + '%';
const METRICS = Object.fromEntries(Object.keys(RELS).map(k => [k, metrics(k)]));
$('metrics').innerHTML = Object.entries(RELS).map(([k, r]) => {
  const m = METRICS[k];
  return `<tr><td>${esc(r.name)}</td><td class="num">${m.sessions}</td><td class="num">${pct(m.cover)}</td><td class="num">${m.joins}</td>`
       + `<td class="num">${m.leaves}</td><td class="num">${m.max}</td><td class="num">${pct(m.lone)}</td><td class="num" id="mh-${k}">…</td><td class="num" id="mc-${k}">…</td></tr>`;
}).join('');
// 表3 の交差の数は重い計算のため、図を表示したあとで 1 つずつ数える
function fillCrossings(keys) {
  if (!keys.length) return;
  const k = keys[0];
  setTimeout(() => {
    $('mh-' + k).textContent = (k === 'base' ? 0 : countCrossings(layout(k, { noSaved: true }))).toLocaleString();
    $('mc-' + k).textContent = countCrossings(layout(k)).toLocaleString();
    fillCrossings(keys.slice(1));
  }, 300);
}

// ---- 操作：切り替え・検索・強調・説明の表示 -----------------------------------
$('tabs').innerHTML = Object.entries(RELS).map(([k, r]) => `<button type="button" data-rel="${k}" title="${esc(r.desc)}">${esc(r.short)}</button>`).join('');
// 並びの方式：ビューの間で並びを近づけるかどうか（coupled.js の結果。storyline-alignment の docs/RQ-multi-relation.md（非公開））
let orderMethod = 'none';
$('omethod').onchange = () => { orderMethod = $('omethod').value; if (mode === 'story') show(relNow, { still: true }); };
let relNow = RELS[location.hash.slice(1)] ? location.hash.slice(1) : 'base';
$('tabs').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.rel === relNow) return; relNow = b.dataset.rel; history.replaceState(null, '', '#' + relNow); show(relNow); };
$('hide').onchange = () => show(relNow);
$('thick').onchange = () => { thick = $('thick').checked; if (mode === 'story') show(relNow); };
if ($('compact')) $('compact').onchange = () => { compactOn = $('compact').checked; if (mode === 'story') show(relNow, { still: true }); };
$('branch').onchange = () => { branchOn = $('branch').checked; if (mode === 'story') show(relNow, { still: true }); };
addEventListener('keydown', e => {   // 左右の矢印キーで定義を切り替える（入力欄の操作中は除く）
  if (e.target.closest && e.target.closest('input, select, textarea') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const ks = Object.keys(RELS), i = (ks.indexOf(relNow) + (e.key === 'ArrowRight' ? 1 : ks.length - 1)) % ks.length;
  relNow = ks[i]; history.replaceState(null, '', '#' + relNow); show(relNow);
});

// 検索：社名の一部から線を探し、その線へ移動して強調する
$('names').innerHTML = LINES.map(l => `<option value="${esc(l.last || l.first)}">`).join('');
$('find').onchange = () => {
  const q = $('find').value.trim();
  if (!q) return clearFocus();
  const l = LINES.find(l => (l.last || '') === q || l.first === q) || LINES.find(l => ((l.last || '') + (l.first || '')).includes(q));
  if (l && cur && cur.fold.has(l.id) && !foldOpen) toggleFold();   // 折り畳んだ線を探したときは、開いて描く
  const el = l && svg.querySelector(`.ln[data-id="${CSS.escape(l.id)}"]`);
  $('find').classList.toggle('miss', !el);
  if (!el) return;
  focusLine(l, true);
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
};
let pinned = null;
function mates(l) {   // 同じセッションに属したことがある線
  const ids = new Set([l.id]);
  for (const s of cur.sessions) if (s.slots.some(m => m.id === l.id)) for (const m of s.slots) ids.add(m.id);
  return ids;
}
function focusLine(l, pin) {
  if (pin) pinned = l;
  const ids = mates(l);
  svg.classList.add('hl');
  // 2 社の組からできる関係（直通運転・上下分離）では、直接の相手を濃く、同じ束にいるだけの線を中間の濃さにする
  const direct = cur.rel.direct ? new Set([l.id, ...(cur.rel.direct[l.id] || [])]) : null;
  for (const el of svg.querySelectorAll('.ln')) {
    const id = el.dataset.id;
    el.classList.toggle('on', ids.has(id)); el.classList.toggle('self', id === l.id);
    el.classList.toggle('far', !!direct && ids.has(id) && !direct.has(id));
  }
}
function clearFocus() { pinned = null; svg.classList.remove('hl'); $('tip').hidden = true; }
// 描き直したあとに、固定した強調を付け直す（作り直した線には on クラスが付いていないため）。
// 固定した線が新しい図にないとき（折り畳み・路線図など）と、固定していない強調は、解除する。
function refocus() {
  if (pinned && svg.querySelector(`.ln[data-id="${CSS.escape(pinned.id)}"]`)) return focusLine(pinned, true);
  if (pinned) $('find').value = '';
  clearFocus();
}
const ym = d => { const [y, m] = String(d).split('-'); return y + '年' + (m ? Number(m) + '月' : ''); };
function tipFor(l) {
  const ss = cur.sessions.filter(s => s.slots.some(m => m.id === l.id));
  return `<b>${esc(l.last || l.first)}</b>`
    + `<div>${l.first && l.first !== l.last ? esc(l.first) + '　' : ''}${ym(l.start)}〜${l.end ? ym(l.end) : '現在'}</div>`
    + `<div class="s">色：${l.colorSrc === 'official' ? '公式のロゴ・サイトから調べた色' : l.colorSrc === 'commons' ? 'Wikimedia Commons のロゴの色（公式の出典は未確認）' : l.end ? '現存しない会社' : '未確認'}</div>`
    + (l.unv ? '<div class="s unv">出典が未確認（Wikipedia などの手がかりの値）</div>' : '')
    + (l.aka ? `<div class="s">社名の移り変わり：${esc(l.aka)}</div>` : '') + (l.route ? `<div class="s">路線：${esc(l.route)}</div>` : '')
    + (l.utext ? `<div class="s">未確認の内容：${esc(l.utext)}</div>` : '')
    + (l.ren || []).map(([dt, nm]) => `<div class="s">${ym(dt)}　${esc(nm)}に改称</div>`).join('')
    + ss.map(s => { const m = s.slots.find(m => m.id === l.id); return `<div class="s">${esc(s.name)}：${ym(m.from)}〜${m.to ? ym(m.to) : '現在'}</div>`; }).join('')
    + ((cur.rel.detail || {})[l.id] || []).map(t => `<div class="d">${esc(t)}</div>`).join('')
    + (mode === 'map' && mapGeo.get(l.id) ? `<div class="d">路線（${mapGeo.get(l.id).routes}本）：${esc(mapGeo.get(l.id).names.slice(0, 8).join('、'))}${mapGeo.get(l.id).routes > 8 ? ' ほか' : ''}</div>` : '');
}
svg.addEventListener('pointermove', e => {
  const el = e.target.closest && e.target.closest('.ln');
  if (!el) { if (!pinned) clearFocus(); else $('tip').hidden = true; return; }
  const l = byId[el.dataset.id];
  if (!pinned) focusLine(l);
  const tip = $('tip');
  tip.innerHTML = tipFor(l); tip.hidden = false;
  tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px';
  tip.style.top = Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 8) + 'px';
});
svg.addEventListener('pointerleave', () => { if (!pinned) clearFocus(); else $('tip').hidden = true; });
const toggleFold = () => { foldOpen = !foldOpen; show(relNow, { still: true }); };
svg.addEventListener('keydown', e => { if (e.target.closest('.foldbtn') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleFold(); } });
svg.addEventListener('click', e => {
  if (e.target.closest('.foldbtn')) return toggleFold();   // 線を押すと強調を固定し、もう一度押すか余白を押すと解除する
  if (e.target.classList && e.target.classList.contains('ev')) { openEvent(e.target, e); return; }
  const el = e.target.closest('.ln');
  if (el && (!pinned || pinned.id !== el.dataset.id)) focusLine(byId[el.dataset.id], true); else { clearFocus(); $('find').value = ''; }
});

// 出来事の点のポップアップ：日付・出来事・出典（表1 と同じ記録）。記録にない内容は出さない
function openEvent(el, e) {
  const l = byId[el.dataset.id], s = el.dataset.k === 's';
  const date = s ? l.start : l.end, text = s ? (l.stext || l.first + 'が設立') : l.etext, refs = (s ? l.sref : l.eref) || [], unv = s ? l.sunv : l.eunv;
  const pop = $('pop');
  pop.innerHTML = `<button class="x" aria-label="閉じる">×</button><div class="dt">${esc(date)}</div><div class="tx">${esc(text || '')}</div>`
    + (refs.length ? `<div class="rf">出典：${refs.map(k => !REFS[k] ? '' : REFS[k][1] ? `<a href="${esc(REFS[k][1])}" target="_blank" rel="noopener">${esc(REFS[k][0])}</a>` : esc(REFS[k][0])).join('、')}</div>` : '')
    + (unv ? `<div class="rf unv">${esc(unv)}は未確認</div>` : '')
    + (l.utext ? `<div class="rf">この事業者で未確認の内容：${esc(l.utext)}</div>` : '');
  pop.hidden = false; $('tip').hidden = true;
  pop.style.left = Math.max(8, Math.min(e.clientX + 12, innerWidth - pop.offsetWidth - 8)) + 'px';
  pop.style.top = Math.max(8, Math.min(e.clientY + 12, innerHeight - pop.offsetHeight - 8)) + 'px';
  pop.querySelector('.x').onclick = () => { pop.hidden = true; };
}
addEventListener('scroll', () => { $('pop').hidden = true; }, { passive: true });

// ---- 路線図（現在）との切り替え ------------------------------------------------
// 国土数値情報の路線の形を、正距円筒図法（北緯 36 度で横幅を補正）で描く。Storyline の右端（現在）の点が、地図の上の各社の位置へ動く。
const MAPB = { lon0: 122.6, lon1: 146.2, lat0: 24.0, lat1: 45.8 }, COS = Math.cos(36 * Math.PI / 180);
const MK = W / ((MAPB.lon1 - MAPB.lon0) * COS), MAPH = (MAPB.lat1 - MAPB.lat0) * MK + 40;
const mx = lon => (lon - MAPB.lon0) * COS * MK, my = lat => (MAPB.lat1 - lat) * MK + 20;
const VIEWS = { 全国: [0, 0, W, MAPH], 関東: [138.5, 34.85, 141.0, 36.75], 中部: [136.2, 34.5, 139.0, 37.2], 近畿: [134.3, 33.8, 136.7, 35.7], 九州: [129.4, 31.0, 132.2, 34.1] };
const viewBoxOf = k => { if (k === '全国') return VIEWS[k]; const [a, b, c, d] = VIEWS[k]; return [mx(a), my(d), mx(c) - mx(a), my(b) - my(d)]; };
let geoReady = null, mapView = '全国', mapGeo = null;
const loadGeo = () => geoReady || (geoReady = new Promise((res, rej) => { const el = document.createElement('script'); el.src = 'data-geo.js'; el.onload = res; el.onerror = rej; document.head.appendChild(el); }));
function buildMapGeo() {   // 線の id → { d: 路線の形, cx, cy: 位置の代表点, routes: 路線の数 }
  mapGeo = new Map();
  for (const [name, rs] of Object.entries(GEO)) {
    const id = OFFICIAL[name]; if (!byId[id]) continue;
    let d = '', sx = 0, sy = 0, n = 0, main = null, mainLen = -1;
    for (const [, lines] of rs) for (const ln of lines) {
      const pts = ln.map(([lo, la]) => [mx(lo), my(la)]);
      d += 'M' + pts.map(([x, y]) => { sx += x; sy += y; n++; return x.toFixed(1) + ' ' + y.toFixed(1); }).join('L');
      let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (len > mainLen) { mainLen = len; main = pts; }
    }
    // 変形に使う主な路線：最も長い折れ線を、西（左）から東（右）の向きにそろえる
    if (main[0][0] > main[main.length - 1][0]) main = main.slice().reverse();
    mapGeo.set(id, { d, cx: sx / n, cy: sy / n, routes: rs.length, names: rs.map(r => r[0]), main });
  }
}
function drawMap(L) {
  let out = `<rect x="0" y="0" width="${W}" height="${MAPH}" fill="#F6F7F8"/>`;
  for (const l of LINES) {
    const g = mapGeo.get(l.id); if (!g) continue;
    const dim = !L.isBase && !L.inRel.has(l.id);
    out += `<g class="ln mp fade${dim ? ' dim' : ''}" data-id="${esc(l.id)}"><path class="vis" d="${g.d}" stroke="${l.c}"/><path class="hit" d="${g.d}"/></g>`;
  }
  svg.innerHTML = out;
}
function setViewBox(to, ms = 600) {
  const from = svg.getAttribute('viewBox').split(' ').map(Number), t0 = performance.now();
  cancelAnimationFrame(raf);
  const step = now => { const u = Math.min(1, (now - t0) / ms), t = u * u * (3 - 2 * u);
    svg.setAttribute('viewBox', from.map((v, i) => v + (to[i] - v) * t).join(' ')); if (u < 1) raf = requestAnimationFrame(step); };
  if (ms && !matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(step); else svg.setAttribute('viewBox', to.join(' '));
}
// 点の移動：各社の点を、Storyline の右端と地図の上の位置の間で動かす
function flyDots(pairs, vbFrom, vbTo, after) {
  const NS = 'http://www.w3.org/2000/svg', gdots = document.createElementNS(NS, 'g');
  const dots = pairs.map(([l, a, b]) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 5); c.setAttribute('fill', l.c); gdots.appendChild(c); return [c, a, b]; });
  svg.appendChild(gdots);
  const T = 1000, t0 = performance.now();
  cancelAnimationFrame(raf);
  const step = now => {
    const u = Math.min(1, (now - t0) / T), t = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    svg.setAttribute('viewBox', vbFrom.map((v, i) => v + (vbTo[i] - v) * t).join(' '));
    for (const [c, a, b] of dots) { c.setAttribute('cx', a[0] + (b[0] - a[0]) * t); c.setAttribute('cy', a[1] + (b[1] - a[1]) * t); }
    if (u < 1) raf = requestAnimationFrame(step); else { gdots.remove(); svg.classList.remove('moving'); after && after(); }
  };
  svg.classList.add('moving');
  raf = requestAnimationFrame(step);
}
// 線の変形：Storyline の線と、地図の上の主な路線を、同じ数の点に分けて点ごとに補間する
const NM = 72;
function resample(pts, n = NM) {   // 折れ線を、長さが等しい n−1 区間に分ける
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1] || 1, out = [];
  for (let k = 0, j = 1; k < n; k++) {
    const t = L * k / (n - 1);
    while (j < pts.length - 1 && cum[j] < t) j++;
    const u = (t - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1);
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * u, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * u]);
  }
  return out;
}
function storyPts(L, l) { const g = L.geo.get(l.id); return cham([[l.x0, g.ya], ...g.ys.map((y, i) => [g.xi + i, y]), [l.x1, g.yb]]); }
// toMap が true なら Storyline → 路線図、false なら逆向き。after は変形の終了時に呼ぶ。
function morphLines(L, toMap, vbStory, vbMap, after) {
  const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'morph');
  const items = [];
  for (const l of L.shown) {
    const m = mapGeo.get(l.id);
    const el = document.createElementNS(NS, 'path');
    el.setAttribute('stroke', l.c); el.setAttribute('fill', 'none'); el.setAttribute('stroke-linecap', 'round'); el.setAttribute('stroke-linejoin', 'round');
    const dim = !L.isBase && !L.inRel.has(l.id);
    if (dim) el.setAttribute('opacity', '.3');
    g.appendChild(el);
    items.push({ el, a: resample(storyPts(L, l)), b: m ? resample(m.main) : null, w: widthOf(l) });
  }
  svg.innerHTML = ''; svg.appendChild(g);
  const T = 1400, t0 = performance.now(), ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const sw = vbStory[2] / vbMap[2];   // 線の太さを画面の上で一定に保つための、viewBox の大きさの比
  cancelAnimationFrame(raf);
  svg.classList.add('moving');
  const step = now => {
    const u = Math.min(1, (now - t0) / T), e = ease(u), t = toMap ? e : 1 - e;   // t：0＝Storyline、1＝路線図
    const vb = vbStory.map((v, i) => v + (vbMap[i] - v) * t);
    svg.setAttribute('viewBox', vb.join(' '));
    const k = vb[2] / vbStory[2];
    for (const it of items) {
      if (!it.b) { it.el.setAttribute('d', 'M' + it.a.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')); it.el.style.opacity = 1 - t; it.el.setAttribute('stroke-width', it.w * k); continue; }
      it.el.setAttribute('d', 'M' + it.a.map((p, i) => (p[0] + (it.b[i][0] - p[0]) * t).toFixed(1) + ' ' + (p[1] + (it.b[i][1] - p[1]) * t).toFixed(1)).join('L'));
      it.el.setAttribute('stroke-width', (it.w * (1 - t) + 1.8 * t * sw) * k);
    }
    if (u < 1) raf = requestAnimationFrame(step); else { svg.classList.remove('moving'); after(); }
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) after(); else raf = requestAnimationFrame(step);
}
function showMap(relKey, fromStory = null) {
  const L = layout(relKey, {});
  clearTimeout(crossT); cancelAnimationFrame(raf);
  const vb = viewBoxOf(mapView);
  cur = L;   // done の中の refocus が、新しい定義のセッションを参照するため、描画より前に更新する
  const done = () => { drawMap(L); refocus(); svg.setAttribute('viewBox', vb.join(' ')); };
  if (fromStory) morphLines(fromStory, true, [0, 0, W, fromStory.H], vb, done); else done();
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-pressed', b.dataset.rel === relKey);
  $('reldesc').textContent = L.rel.desc;
  $('hidewrap').hidden = true;
  $('stat').innerHTML = `路線図：2025年12月31日時点　路線のある会社 <b>${mapGeo.size}</b> 社`;
}
async function setMode(m) {
  if (m === mode) return;
  $('mapbtn').disabled = true;
  if (m === 'map') {
    await loadGeo(); if (!mapGeo) buildMapGeo();
    const old = cur; mode = 'map';
    svg.scrollIntoView({ block: 'start', behavior: 'smooth' });
    showMap(relNow, old);
  } else {
    mode = 'story';
    const L = layout(relNow, { hideOut: $('hide').checked && relNow !== 'base' });
    const vbFrom = svg.getAttribute('viewBox').split(' ').map(Number);
    await new Promise(res => morphLines(L, false, [0, 0, W, L.H], vbFrom, res));
    cur = null;
    show(relNow, { still: true });
  }
  $('mapbtn').setAttribute('aria-pressed', mode === 'map');
  $('mapbtn').textContent = mode === 'map' ? 'Storyline に戻る' : '路線図（現在）';
  $('views').hidden = mode !== 'map';
  $('mapbtn').disabled = false;
}
$('mapbtn').onclick = () => setMode(mode === 'map' ? 'story' : 'map');
$('views').innerHTML = Object.keys(VIEWS).map(k => `<button type="button" data-v="${k}"${k === '全国' ? ' aria-pressed="true"' : ''}>${k}</button>`).join('');
$('views').onclick = e => { const b = e.target.closest('button'); if (!b) return; mapView = b.dataset.v;
  for (const x of $('views').children) x.setAttribute('aria-pressed', x === b); setViewBox(viewBoxOf(mapView)); };

// ---- 色相環（「E. 色相」のときのみ表示） ----------------------------------------
// 角度＝色相、中心からの距離＝彩度。12 の区間の境界を線で、区間の名前を外側に示す。点に触れると、その会社の線を強調する。
function drawHueWheel() {
  const R = 150, C = 190, pts = LINES.filter(l => !l.end && l.colorSrc !== 'none').map(l => { const [h, s] = hsl(l.c); return { l, h, s }; });
  let o = `<svg viewBox="0 0 ${C * 2} ${C * 2}" width="380" height="380" role="img" aria-label="会社の色の色相環">`;
  for (let k = 0; k < 360; k += 3) {   // 色相の輪
    const a0 = (k - 90) * Math.PI / 180, a1 = (k + 3.5 - 90) * Math.PI / 180;
    o += `<path d="M${C + R * Math.cos(a0)} ${C + R * Math.sin(a0)}A${R} ${R} 0 0 1 ${C + R * Math.cos(a1)} ${C + R * Math.sin(a1)}" stroke="hsl(${k},75%,50%)" stroke-width="10" fill="none"/>`;
  }
  HUES.forEach((n, k) => {
    const b = (k * 30 - 15 - 90) * Math.PI / 180, m = (k * 30 - 90) * Math.PI / 180;
    o += `<line x1="${C}" y1="${C}" x2="${C + (R + 6) * Math.cos(b)}" y2="${C + (R + 6) * Math.sin(b)}" stroke="#C5CBD1"/>`
       + `<text x="${C + (R + 24) * Math.cos(m)}" y="${C + (R + 24) * Math.sin(m) + 4}" text-anchor="middle" font-size="12" fill="${INK}">${n}</text>`;
  });
  o += `<circle cx="${C}" cy="${C}" r="${R * 0.25}" fill="none" stroke="#E4E7EA" stroke-dasharray="3 3"/>`;   // 彩度 0.25：これより内側は区間に入れない
  for (const { l, h, s } of pts) {
    const a = (h - 90) * Math.PI / 180, r = Math.min(1, s) * (R - 12);
    o += `<circle class="hdot" data-id="${esc(l.id)}" cx="${C + r * Math.cos(a)}" cy="${C + r * Math.sin(a)}" r="5" fill="${l.c}" stroke="#fff" stroke-width="1.2"><title>${esc(l.last || l.first)}　${l.c}</title></circle>`;
  }
  $('hue').innerHTML = o + `</svg><div class="note-p">角度＝色相、中心からの距離＝彩度。点線の円より内側（彩度 0.25 未満）の会社は、灰色に近い色として束に入れていない。点に触れると線を強調する。</div>`;
  $('hue').onpointerover = e => { const d = e.target.closest('.hdot'); if (d) focusLine(byId[d.dataset.id], false); };
  $('hue').onpointerout = e => { if (e.target.closest('.hdot') && !pinned) clearFocus(); };
}

// 凡例：記号の見本＋短い名前
const sw = (body, w = 46) => `<svg width="${w}" height="22" viewBox="0 0 ${w} 22" fill="none" stroke="${SUB}" stroke-width="3" stroke-linecap="round">${body}</svg>`;
$('legend').innerHTML = [
  [sw(`<path d="M22 11H44"/><rect x="2" y="4" width="20" height="14" rx="7" fill="${SUB}" stroke="none"/>`), '設立（名札）'],
  [sw('<path d="M2 16H44M2 5H26L30 9V12L34 16" stroke-linejoin="round"/>'), '吸収'],
  [sw(`<rect x="9" y="1.5" width="28" height="19" rx="6" fill="#fff" stroke="${PF}" stroke-width="1.5"/><path d="M2 3H7L12 8H34L39 3H44M2 14H44" stroke-linejoin="round"/><circle cx="23" cy="8" r="1" fill="#fff" stroke="none"/><circle cx="23" cy="14" r="1" fill="#fff" stroke="none"/>`), 'セッションに属する期間（白丸＝停車の印）'],
  [sw('<path d="M2 11H20L27 4H44M20 11L27 18H44" stroke-linejoin="round"/>'), '分割（元の会社はその日に消滅）'],
  [sw('<path d="M2 15H44"/><path d="M14 15H20L22 13V7L24 5H34" stroke-width="1.5" stroke-linejoin="round"/><path d="M34 5H44"/>'), '線区の引き継ぎ（元の会社は存続）'],
  [sw(TIERS.map((t, i) => `<path d="M${2 + i * 11} 11h8" stroke-width="${t[1]}" stroke-linecap="butt"/>`).join('')), '線の太さ＝営業キロ（' + TIERS.map(t => t[2]).join('／') + '）'],
  [sw(`<path d="M2 11H44" stroke="${OLD}" stroke-dasharray="7 4" stroke-linecap="butt"/>`), '現存しない会社'],
  [sw(`<path d="M2 11H44" stroke="${PLAIN}"/>`), '色が未確認の会社'],
  [sw('<rect x="6" y="6" width="34" height="10" rx="5" fill="#AEB6BE" stroke="none"/>'), '情勢（期間）'],
  [sw(`<path d="M23 5l6 6l-6 6l-6 -6z" fill="${INK}" stroke="none"/>`), '情勢（出来事）'],
  [sw(`<rect x="6" y="0" width="34" height="22" fill="${HI}" stroke="none"/><rect x="6" y="6" width="34" height="10" rx="5" fill="${HI_INK}" stroke="none"/>`), '合併・分割と時期が重なる、または直前の情勢'],
  [sw('<path d="M2 11H44" stroke-width="1"/><path d="M14 11H32" stroke-width="4" stroke-linecap="butt"/>'), '1年の幅を広げた年（出来事が多い年）'],
].map(([s, t]) => `<span>${s}${t}</span>`).join('');

// 表1：線の始点・終点・合併期間と EXTRA から出来事を作る（同じ日付・同じ文は 1 行にまとめる）
const ev = new Map();
const add = (date, text, refs = [], unv = '') => {
  const k = date + text, e = ev.get(k) || { date, text, refs: [], unv };
  for (const r of refs) if (!e.refs.includes(r)) e.refs.push(r);
  ev.set(k, e);
};
for (const l of LINES) {
  add(l.start, l.stext || l.first + 'が設立', l.sref, l.sunv);
  if (l.end) add(l.end, l.etext, l.eref, l.eunv);
}
for (const s of SESSIONS) { add(s.to, s.ttext, s.tref); for (const m of s.members) add(m.from, m.text, m.ref); }
for (const [d, t, r, u] of EXTRA) add(d, t, r, u);
const EVENTS = [...ev.values()].map((e, i) => [e, i]).sort(([a, i], [b, j]) => D(a.date) - D(b.date) || i - j).map(([e]) => e);
const order = [...new Set([...EVENTS.flatMap(e => e.refs), ...SITU.flatMap(e => e[3])])];
const cite = refs => refs.map(k => `[${order.indexOf(k) + 1}]`).join(', ');
const WARN = '<svg class="warn" viewBox="0 0 24 24"><path d="M12 3L22 20H2z"/><path d="M12 10v5M12 17.5v.5"/></svg>';
// 表1・表2 と参考文献は行数が多いため、折りたたみを最初に開いたときに描く（読み込みを軽くするため）
let tablesDone = false;
function fillTables() {
  if (tablesDone) return; tablesDone = true;
  $('events').innerHTML = EVENTS.map(e =>
    `<tr><td>${esc(e.date)}</td><td>${esc(e.text)}</td><td>${cite(e.refs)}${e.unv ? `${e.refs.length ? ' ' : ''}<span class="unv">${WARN}${esc(e.unv)}は未確認</span>` : ''}</td></tr>`).join('');
  $('situ').innerHTML = SITU.map(([a, b, n, refs, , note]) =>
    `<tr><td>${a}${b ? '〜' + b : ''}</td><td>${esc(n)}${note ? `<span class="note-p">　※ ${esc(note)}</span>` : ''}</td><td>${cite(refs)}</td></tr>`).join('');
  $('refs').innerHTML = order.map((k, i) => `<li>[${i + 1}] ${esc(REFS[k][0])}${REFS[k][1] ? ` [Online]. Available: ${link(REFS[k][1])}${SEEN}` : ''}</li>`).join('');
  $('relrefs').innerHTML = Object.entries(RELATION_URLS).map(([k, us]) => `<li>${esc(RELS[k].name)}（${us.length}件）：${us.map(link).join('、')}</li>`).join('')
    + Object.values(RELS).filter(r => r.source).map(r => `<li>${esc(r.name)}：${esc(r.source.text)}（${link(r.source.url)}）</li>`).join('');
}
for (const d of document.querySelectorAll('details.fold')) d.addEventListener('toggle', fillTables);
for (const id of ['nline', 'nline2']) if ($(id)) $(id).textContent = LINES.length;   // 説明の段落を消したページでも止まらないようにする
$('nodate').innerHTML = NODATE.length ? '線の始点または終点の日付が未確認のため、図に線を描いていない事業者（' + NODATE.length + '社）：' + NODATE.map(n => esc(n[0])).join('、') : '';

show(relNow, { still: true });
$('loading').remove();
// 表3 が画面に入ったときに、交差の数を数え始める（スマートフォンで読み込み直後の操作を妨げないため）
new IntersectionObserver((es, ob) => { if (es.some(e => e.isIntersecting)) { ob.disconnect(); fillCrossings(Object.keys(RELS)); } }).observe($('metrics'));

// ---- 検査 ------------------------------------------------------------------
// 交差、文字・ロゴの重なり、図の外へのはみ出し、出典も未確認の印もない出来事を数える。
// 「法人別」では全て 0 件であること。ほかの定義では、交差と重なりの件数を比較に使う。
function check() {
  const L = cur;
  if (L.crossings === undefined) L.crossings = countCrossings(L);
  const lines = L.shown.map(l => { const g = L.geo.get(l.id); return { l, g, ymin: Math.min(g.ya, g.yb, ...g.ys), ymax: Math.max(g.ya, g.yb, ...g.ys) }; });
  const boxes = [...svg.querySelectorAll('text:not(.era), image')].map(t => ({ t: t.textContent || t.getAttribute('href'), b: t.getBBox() }));
  const hit = (p, q) => p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
  const textOverlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++)
    if (hit(boxes[i].b, boxes[j].b)) textOverlaps.push(boxes[i].t + ' / ' + boxes[j].t);
  const textOnLine = [];
  for (const { t, b } of boxes) for (const { l, g, ymin, ymax } of lines) {
    if (ymax <= b.y || ymin >= b.y + b.height) continue;
    const inBox = (x, y) => x > b.x + 1 && x < b.x + b.width - 1 && y > b.y + 2 && y < b.y + b.height - 2;
    if (inBox(l.x0, g.ya) || inBox(l.x1, g.yb) || g.ys.some((y, i) => inBox(g.xi + i, y))) textOnLine.push(t + ' / ' + l.id);
  }
  // 行を詰めたあとも、同じ時期にある線どうしの上下の順（詰める前の行の順）が変わらず、同じ行に重ならないこと
  let rowOrder = 0;
  for (const [, ls] of L.groups) for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
    const a = ls[i], b = ls[j], p = L.geo.get(a.id), q = L.geo.get(b.id);
    if (p && q && a.x0 < b.x1 && b.x0 < a.x1 && (p.row - q.row) * (p.y - q.y) <= 0) rowOrder++;
  }
  const outside = boxes.filter(({ b }) => b.x < -2 || b.x + b.width > W || b.y < 0 || b.y + b.height > L.H).map(x => x.t);
  const focusLost = svg.classList.contains('hl') && !svg.querySelector('.ln.on');   // 強調中なのに、強調した線が 1 本もない（全ての線が薄くなる）
  return { rel: L.relKey, focusLost, renameNoLabel: noLabel.slice(), lines: L.shown.length, crossings: L.crossings, textOverlaps: textOverlaps.length, textOnLine: textOnLine.length, rowOrder, outside,
           sample: [...textOverlaps.slice(0, 3), ...textOnLine.slice(0, 3)],
           unsourced: EVENTS.filter(e => !e.refs.length && !e.unv).length, unverified: EVENTS.filter(e => e.unv).length };
}
