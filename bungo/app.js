// 図の配置・描画・操作・検査。data.js・data-auto.js・data-relations.js・data-order.js を読み込んだあとに実行する。
// セッション（線を近づける集まり）の定義は、切り替えボタンで選ぶ。

// ---- 共通の定数と関数 -------------------------------------------------------
const ML = 150, FAM = 22, ROW = 26, LW = 5, CW = 18, TOP = 104, GGAP = 84, LEAD = 30;
// 横軸は区間ごとに 1 年の幅（px）を変える。[開始年, 1年の幅]
// 横軸：1 年の幅を、その年の出来事（設立・吸収・分割・合併・改称）の数から決める。
// 出来事が多い年ほど広くし、線の出入りが重ならないようにする。1 年の幅＝BASE＋PER×（前後 1 年を含めた出来事の数）。
const Y0 = 1828, Y1 = 2027, BASEW = 3, PERW = 2.4, TOTALW = 3660;   // 92 人版：1 年の幅の平均を 40 人版（167 年で 3060px）とそろえる
const evYears = [];
for (const l of LINES) { evYears.push(+l.start.slice(0, 4)); if (l.end) evYears.push(+l.end.slice(0, 4)); for (const [d] of l.ren || []) evYears.push(+d.slice(0, 4)); }
for (const s of SESSIONS) { evYears.push(+s.to.slice(0, 4)); for (const m of s.members) evYears.push(+m.from.slice(0, 4)); }
// 文豪：関係の始まり・終わりが多い年も広げる（定義ごとに重みをそろえるため、定義の数で割らずに年の集合で数える）
for (const y of new Set(Object.values(RELATIONS).flatMap(r => r.sessions.flatMap(s => s.members.flatMap(m => [+m.from.slice(0, 4), +m.to.slice(0, 4)]))))) for (let i = 0; i < 3; i++) evYears.push(y);
const evCount = new Array(Y1 - Y0 + 1).fill(0);
for (const y of evYears) if (y >= Y0 && y <= Y1) evCount[y - Y0]++;
const rawW = evCount.map((_, i) => BASEW + PERW * ((evCount[i - 1] || 0) * .5 + evCount[i] + (evCount[i + 1] || 0) * .5));
// 国鉄の線区の引き継ぎ（1984〜87年、13社）と JR の発足（1987年）が密集する年は、さらに広げる（利用者の指示、2026-12-20）
const BOOST = {};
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
const XE = X(Y1);
const D = s => { const [y, m = 1, d = 1] = String(s).split('-').map(Number); return y + (m - 1) / 12 + (d - 1) / 365; };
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
const byId = Object.fromEntries(LINES.map(l => [l.id, l]));
for (const l of LINES) { l.x0 = X(D(l.start)); l.x1 = X(D(l.end || NOW)); l.kids = []; }
for (const l of LINES) if (l.into || l.from) byId[l.into || l.from].kids.push(l);
const textW = s => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 8 : 13.5), 0);
const MR = LEAD + 16 + Math.max(...LINES.map(l => (l.logo ? 90 : 10) + textW(l.last)));
const W = XE + MR, LX = XE + LEAD;   // LX：右端の社名の列
const smooth = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// 調査結果に由来する URL は、http(s) のものだけをリンクにする
const link = u => /^https?:\/\//.test(u) ? `<a href="${esc(u)}">${esc(u)}</a>` : esc(u);
let INK = '#1F2933', SUB = '#5B6670', HI = '#FBE9C8', HI_INK = '#C9821A', BAND = '#DDE1E6';
// 文豪らしい見た目の案（?theme=genko 原稿用紙、?theme=washi 和綴じ本）。線の色は日本の伝統色。人物の区別は色相のまま（Munzner の identity チャネル）
const THEME = new URLSearchParams(location.search).get('theme');
const DENTO = [['藍', '#165E83'], ['臙脂', '#B94047'], ['萌黄', '#7B9A2F'], ['山吹', '#D9A000'], ['江戸紫', '#745399'], ['浅葱', '#00A3AF'], ['柿', '#ED6D3D'], ['鉄紺', '#17184B'],
  ['若竹', '#3E9E6A'], ['蘇芳', '#9E3D3F'], ['群青', '#4C6CB3'], ['黄土', '#B8862F'], ['牡丹', '#D6457E'], ['松葉', '#6B8746'], ['桔梗', '#5654A2'], ['茜', '#B7282E'],
  ['青磁', '#4F9C84'], ['鶯', '#7A7432'], ['紅梅', '#D45F7C'], ['納戸', '#00718E'], ['焦茶', '#6F4B3E'], ['瑠璃', '#1E50A2']];
let ERA_BG = ['#F6F7F8', '#fff'];
if (THEME) {
  document.body.classList.add('theme-' + THEME);
  LINES.forEach((l, i) => { l.c = DENTO[i % DENTO.length][1]; l.dento = DENTO[i % DENTO.length][0]; });
  if (THEME === 'genko') { INK = '#2B2523'; SUB = '#6B5E58'; BAND = '#ECEAE6'; ERA_BG = ['#FFFEFA', '#FFFEFA']; }
  if (THEME === 'washi') { INK = '#2E2A24'; SUB = '#6E6656'; BAND = '#E7E4DE'; ERA_BG = ['#F3F1EC', '#FBFAF7']; }
}
const spanX = (a, b) => [X(D(a)), b ? X(D(b) + (b.length > 4 ? 0 : 1)) : X(D(a))];   // 年のみの終了は年末まで
const svg = document.getElementById('fig');
svg.style.minWidth = Math.ceil(W) + 'px';   // 図を縮小せず、原寸で横にスクロールする（縮小すると文字と線の間隔が読めない）
// 名前の文字の色：線の色を使い、白地で読めるよう明るい色は暗くする（明度 L を 0.42 以下に抑える）
function labelColor(l) {
  return l.c;   // 人物名の文字の色は、必ず線の色と同じにする（指示、2026-12-22）。以前は明るい色を暗くしていた
  const [h, s, L] = hsl(l.c);
  if (L <= 0.42) return l.c;
  const l2 = 0.42, c = (1 - Math.abs(2 * l2 - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l2 - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}
// 線の太さ：営業キロを 10 倍ごとの 4 段階に分ける（10km 未満、10〜100km、100〜1,000km、1,000km 以上）。
// 営業キロの値がない線（現存しない会社、施設のみを持つ事業者の一部）は、最も細い段階にする。
const TIERS = [[0, 3, '10km 未満'], [10, 4.5, '10〜100km'], [100, 6.5, '100〜1,000km'], [1000, 9, '1,000km 以上']];
let thick = true, branchOn = true, indepOn = true;   // indepOn：法人別の構造を使わず、各定義の関係だけで図を作る   // branchOn：枝分かれを描く
const widthOf = l => { if (!thick) return LW; const k = SIZE.km[l.id]; return k == null ? TIERS[0][1] : TIERS.filter(t => k >= t[0]).pop()[1]; };
const gap = () => thick ? 10 : 6;   // 束の中の線の間隔。太い線どうしが重ならない値にする
const $ = id => document.getElementById(id);

// セッションの定義の一覧。base は「法人別」（合併していた期間）で、ほかの定義でも常に描く。
const LEGAL = SESSIONS.map(s => ({ name: s.name, below: s.below, anchor: s.anchor, legal: true,
  members: s.members.map(m => ({ id: m.id, from: m.from, to: s.to, off: m.off })) }));
delete RELATIONS.E;   // 鉄道の「色相」の定義は文豪では使わない
const RELS = { base: { name: '人物別', desc: '1 人 1 本の線（生年の順）。どの線も束ねない', sessions: [] }, ...RELATIONS };
for (const r of Object.values(RELS)) r.short = r.short || r.name.replace(/^[A-Z]\d?\. /, '');

// 親子の線の並び：吸収された線と分かれた線を、親の線の隣に置く。keep は、親と同じまとまりに残す子の条件。
// 親に近い順は「吸収された線（吸収が早い順）→ 分かれた線（分かれたのが遅い順）」。
// この順にすると、遠い線が親へ出入りするとき、近い線が存在する期間を横切らない。
function family(p, keep = () => true) {
  const key = k => k.into ? [0, D(k.end)] : [1, -D(k.start)];
  const side = s => p.kids.filter(k => keep(k) && (k.side || 'up') === s)
    .map((k, i) => [k, i]).sort(([a, i], [b, j]) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1] || i - j).map(([k]) => family(k, keep));
  return [...side('up').reverse().flat(), p, ...side('down').flat()];
}
const BASE_ORDER = GROUPS.flatMap(([g]) => LINES.filter(l => l.g === g && !l.into && !l.from).flatMap(p => family(p)));
const baseIdx = new Map(BASE_ORDER.map((l, i) => [l.id, i]));
// 独立に作る図で使う、法人別に頼らない順：開業（設立）の古い順、同じなら線の id の順
const startIdx = new Map([...LINES].sort((a, b) => D(a.start) - D(b.start) || (a.id < b.id ? -1 : 1)).map((l, i) => [l.id, i]));

// ---- 配置 ------------------------------------------------------------------
// opt.order：セッションに入るまとまりの先頭の線の並び（省略時は保存済みの並び、なければ発見的な並び）
// opt.hideOut：セッションに入らない会社を描かない
// ---- 居住地：区間固定の配置（lanes.py が storyflow_paper.py の layout_lanes で求めた y 座標）を図に入れる ----
// 場所の y 軸の区間は location tree（国 ＞ 都道府県・州 ＞ 区・市町村 ＞ 町・地区）から決まり、4 つの粒度で共有する。
const LANE_SC = 10 / 36;   // 配置プログラムの d_in = 36 を、この図の束の中の線の間隔 10px に合わせる
function applyLanes(L) {
  const S = typeof LANES !== 'undefined' && LANES.scales[L.relKey];
  if (!S) return L;
  const OFF = TOP + 30, yy = v => OFF + v * LANE_SC, nF = S.y.length, P = 7;
  const XS = Array.from({ length: nF + 1 }, (_, f) => X(LANES.y0 + f));   // 各年の始まりの x
  let maxY = 0;
  for (const l of L.shown) {
    const c = String(+l.id.slice(1)), g = L.geo.get(l.id);
    const v = S.y.map(m => m[c] === undefined ? null : yy(m[c]));
    if (v.every(x => x === null)) continue;   // 配置の計算に入っていない線（計算の後に足した人物）は、元の位置のまま描く
    for (let f = 1; f < nF; f++) if (v[f] === null) v[f] = v[f - 1];          // 居住の記録がない年は、前の年の位置のまま
    for (let f = nF - 2; f >= 0; f--) if (v[f] === null) v[f] = v[f + 1];
    const at = x => {
      let f = 0; while (f < nF - 1 && XS[f + 1] <= x) f++;
      const h = Math.min(9, (XS[f + 1] - XS[f]) / 2);
      if (f > 0 && x < XS[f] + h) return v[f - 1] + (v[f] - v[f - 1]) * smooth((x - (XS[f] - h)) / (2 * h));
      if (f < nF - 1 && x > XS[f + 1] - h) return v[f] + (v[f + 1] - v[f]) * smooth((x - (XS[f + 1] - h)) / (2 * h));
      return v[f];
    };
    for (let i = 0; i < g.ys.length; i++) g.ys[i] = at(g.xi + i);
    g.ya = at(l.x0); g.yb = at(l.x1); g.home = g.yb; g.row = g.ya; g.curved = true;
    maxY = Math.max(maxY, g.ya, g.yb, ...g.ys);
  }
  // 場所の帯：その粒度の場所ごとに、誰かがいる年の続きを 1 つの長方形にする（y は固定の区間）
  L.lanes = [];
  const NM = S.names || LANES.names;
  for (const [loc, [a, b]] of Object.entries(S.lanes)) {
    if (String(NM[loc]).startsWith('個人:')) continue;   // どの集まりにも属さない時期の位置には、帯と名前を描かない
    let run = null, first = true;
    for (let f = 0; f <= nF; f++) {
      const on = f < nF && Object.values(S.loc[f]).some(x => String(x) === loc);
      if (on && run === null) run = f;
      if (!on && run !== null) { L.lanes.push({ x0: XS[run], x1: XS[f], y0: yy(a) - P, y1: yy(b) + P, name: NM[loc] }); first = false; run = null; }
    }
  }
  for (const b of S.bands || []) L.lanes.push({ kind: 'meet', xa: (XS[b.year - LANES.y0] + XS[b.year - LANES.y0 + 1]) / 2, xb: (XS[(b.year_end || b.year) - LANES.y0] + XS[(b.year_end || b.year) - LANES.y0 + 1]) / 2, x0: XS[b.year - LANES.y0], x1: XS[(b.year_end || b.year) - LANES.y0 + 1], y0: yy(b.y0) - P, y1: yy(b.y1) + P, name: b.name, ys: (b.ys || []).map(yy), who: b.who || [], remote: !!b.remote });
  for (const m of S.marks || []) L.lanes.push({ kind: 'remote', x: (XS[m.year - LANES.y0] + XS[m.year - LANES.y0 + 1]) / 2, ys: m.ys.map(yy), who: m.who, name: m.name, mk: m.kind });
  L.sessions = []; L.branches = []; L.inRel = new Set(L.shown.map(l => l.id));
  L.groups = [[S.title || '居住地：場所の区間を固定（場所の順は、北から南）', L.shown], ['', []]]; L.groupTop = [OFF, OFF];
  L.AXIS_Y = maxY + 40; L.H = L.AXIS_Y + (THEME ? 62 : 44); L.crossings = undefined;
  return L;
}
function layout(relKey, opt = {}) { return applyLanes(layout0(relKey, opt)); }
function layout0(relKey, opt = {}) {
  const rel = RELS[relKey], isBase = relKey === 'base';
  // 独立に作る図（法人別以外で indepOn のとき）：法人の束（合併していた期間）、親子の線を隣に保つ並び、
  // 吸収・分割で親の線へ寄る曲線、法人別の並びを、どれも使わない。線（会社）と、その定義のセッションのみで作る。
  const indep = !isBase && indepOn, LEG = indep ? [] : LEGAL, bIdx = indep ? startIdx : baseIdx;
  const live = s => ({ ...s, members: s.members.filter(m => byId[m.id]).map(m => ({ ...m })) });
  const relS = rel.sessions.map(live).filter(s => s.members.length >= 2)
    .sort((a, b) => Math.min(...a.members.map(m => D(m.from))) - Math.min(...b.members.map(m => D(m.from))));
  const inRel = new Set(relS.flatMap(s => s.members.map(m => m.id)));

  let groups, order = null, finalOut = new Map();   // groups：[[見出し, 線の配列], ...]
  if (isBase) groups = GROUPS.map(([g, name]) => [name, BASE_ORDER.filter(l => l.g === g)]);
  else {
    // 線ごとの履歴：属したセッションの番号と加入日を、古い順に並べた配列
    const hist = new Map();
    relS.forEach((s, si) => { for (const m of s.members) (hist.get(m.id) || hist.set(m.id, []).get(m.id)).push({ si, from: D(m.from) }); });
    for (const v of hist.values()) v.sort((a, b) => a.from - b.from);
    // まとまりの先頭：親子（吸収・分割）の線は隣に保つ。ただし、親がセッションに入らず子が入る場合（国鉄と JR 各社など）は、
    // 子を別のまとまりの先頭にして、同じセッションの線の隣へ移す。
    const isHead = l => indep || (!l.into && !l.from) || (hist.has(l.id) && !hist.has(l.into || l.from));
    const cut = p => indep ? [p] : family(p, k => !isHead(k));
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
    const cands = opt.order ? [opt.order] : [treeOrder, ...(opt.noSaved ? [] : [...(indep ? [(typeof COUPLED_INDEP !== 'undefined' && COUPLED_INDEP[orderMethod] || {})[relKey], (typeof ORDER_INDEP !== 'undefined' ? ORDER_INDEP : {})[relKey]] : [(typeof COUPLED !== 'undefined' && COUPLED[orderMethod] || {})[relKey], ORDER[relKey]])])];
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
    groups = [['セッションに入る人物', rows], ['セッションに入らない人物', opt.hideOut ? [] : out]];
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
      if (prev && (isBase || (gi === 1 && !indep)) && root(prev) !== root(l)) y += FAM;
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
    if (ms.length < 2 && !s.legal) continue;
    // 法人のセッションの線が、ほかの定義の並びで離れた行にある場合（色相など）は描かない。
    // 離れた行の線を一時期だけ寄せると、ほかの線を横切る長い移動と、線の入らない空の帯が残るため。
    if (s.legal && !isBase && (Y.get(ms[ms.length - 1]) - Y.get(ms[0])) / ROW > ms.length + 1) continue;
    const anchor = s.anchor || ms[Math.floor((ms.length - 1) / 2)], ai = ms.indexOf(anchor);
    s.anchorY = Y.get(anchor);
    for (const m of s.members) {
      const l = byId[m.id];
      if (!Y.has(l.id)) continue;
      const off = s.legal ? m.off : ms.indexOf(l.id) - ai;
      const xa = X(D(m.from)), xb = m.to ? X(D(m.to)) : Infinity;
      if (xb <= l.x0 || xa >= l.x1) continue;
      const slot = { id: l.id, ty: s.anchorY + off * gap(), xa: Math.max(xa, l.x0), xb, x1: Math.min(xb, l.x1), born: xa <= l.x0, from: m.from, to: m.to, sn: s.name, legal: !!s.legal };
      mem.get(l.id).push(slot); s.slots.push(slot);
    }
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
    const p = !indep && byId[l.into || l.from];
    if (p && Y.has(p.id)) {
      if (l.into) y += (pY(p, x) - y) * smooth((x - (l.x1 - CW)) / CW);
      else y += (pY(p, Math.min(x, p.x1)) - y) * (1 - smooth((x - l.x0) / CW));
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
    const par = !indep && byId[l.into || l.from];
    if (par && Y.has(par.id)) { if (l.into) mark(l.x1 - CW, l.x1); else mark(l.x0, l.x0 + CW); }
    for (let i = 0; i < n; i++) ys[i] = i > 0 && !win[i] && !win[i - 1] ? ys[i - 1] : yAt(l, xi + i);
    if (n && xi + n - 1 >= l.x1) ys.length = n - 1;
    geo.set(l.id, { xi, ys, ya: yAt(l, l.x0), yb: yAt(l, l.x1), home: Y.get(l.id), row: Y.get(l.id), curved: !!((!indep && (l.into || l.from)) || mem.get(l.id).length) });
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
      const flush = () => { if (seg && seg.full && seg.ys.length > 2) branches.push(seg); seg = null; };
      for (let i = 0; i < g.ys.length; i++) {
        const x = g.xi + i, t = g.ys[i], k = kOf(x), dy = (m.ty - t) * k;
        if (Math.abs(dy) > 0.5) {
          if (!seg) seg = { id: l.id, sn: m.sn, legal: m.legal, xi: Math.max(g.xi, x - 1), ys: i > 0 ? [g.ys[i - 1]] : [], curved: true };
          seg.ys.push(t + dy); if (k > 0.999 && x > m.xa && x < m.xb && ms.some(o => o !== m && o.xa < x && x < o.xb)) seg.full = true;   // 別の所属と本当に同時の時刻
        } else if (seg) { seg.ys.push(t); flush(); }
      }
      flush();
    }
  }
  // 右端の社名：線の終わりの真横（yb）に置く。隣の社名と重なる場合のみ、重なる社名の組をまとめて上下に広げ、
  // 組の位置は、各社名の理想の位置からのずれの平均が 0 になる所にする（順は yb の順のまま。引き出し線は交差しない）。
  {
    const hOf = l => l.logo ? 24 : 19;
    const its = shown.filter(l => !l.end).map(l => ({ l, d: geo.get(l.id).yb, h: hOf(l) })).sort((p, q) => p.d - q.d || Y.get(p.l.id) - Y.get(q.l.id));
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
  return { relKey, rel, isBase, indep, opt, groups, groupTop, sessions, inRel, shown, geo, branches, order, finalOf: finalOut, situ, SITU_TOP, AXIS_Y, H: AXIS_Y + (THEME ? 62 : 44) };
}

// 交差の数：整数の x ごとの y を比べ、2 本の線の上下が入れ替わった回数を数える
// 交差の数：2本の線の上下の符号が入れ替わる回数。符号が変わりうるのは、どちらかの線の y が変わる列だけなので、
// 重なる範囲の最初の列と、2本の「y が変わる列」の和集合だけで符号を調べる（全ての列を調べた結果と同じ数になる）。
function countCrossings(L) {
  // 枝は別の線として数える。ただし同じ会社の本体と枝、枝どうしの交差は数えない
  const g = [...L.shown.map(l => Object.assign(L.geo.get(l.id), { own: l.id })), ...(L.branches || []).map(b => Object.assign(b, { own: b.id }))];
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

// ---- ビューの間の並びの結合（docs/RQ-multi-relation.md）---------------------------------
// 目的関数：Σ_r C_r(π_r) + λ Σ_{r<s} w_rs D(π_r, π_s)。C は交差の数、D は並び順の距離。
// D：2つのビューに共通する線の組のうち、上下の順が逆になる組の割合（正規化した Kendall の τ 距離、0〜1）。
const VIEWS6 = ['base', 'A', 'B', 'C', 'D', 'E'];
const rankOf = L => { const ids = [...L.geo.keys()].sort((p, q) => L.geo.get(p).row - L.geo.get(q).row); return new Map(ids.map((id, i) => [id, i])); };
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
const pathOf = (l, g, t = 1, g0 = null, step = 1) => {   // t：旧配置 g0 から新配置 g への補間の割合
  const mix = (a, b) => g0 ? b + (a - b) * (1 - t) : b;
  const xs = [l.x0], ys = [mix(g0 && g0.ya, g.ya)];
  for (let i = 0; i < g.ys.length; i += step) { xs.push(g.xi + i); ys.push(mix(g0 && g0.ys[i], g.ys[i])); }
  xs.push(l.x1); ys.push(mix(g0 && g0.yb, g.yb));
  // 前後の点と同じ高さの点を省く（水平な区間は端の 2 点のみ）。スマートフォンでも描画が重くならないようにするため。
  let d = `M${xs[0].toFixed(1)} ${ys[0].toFixed(1)}`;
  for (let i = 1; i < xs.length; i++) {
    if (i < xs.length - 1 && Math.abs(ys[i] - ys[i - 1]) < 0.05 && Math.abs(ys[i + 1] - ys[i]) < 0.05) continue;
    d += `L${+xs[i].toFixed(1)} ${ys[i].toFixed(1)}`;
  }
  return d;
};
// 線の一部の点列：pathTo は始点から x まで、pathFrom は x から終点まで
const pathTo = (l, g, x) => { let d = `M${l.x0.toFixed(1)} ${g.ya.toFixed(1)}`; for (let i = 0; i < g.ys.length && g.xi + i <= x; i++) d += `L${g.xi + i} ${g.ys[i].toFixed(1)}`; return d; };
const pathFrom = (l, g, x) => { const i0 = Math.max(0, Math.ceil(x - g.xi)); if (i0 >= g.ys.length) return pathOf(l, g);
  let d = `M${g.xi + i0} ${g.ys[i0].toFixed(1)}`, py = g.ys[i0];
  for (let i = i0 + 1; i < g.ys.length; i++) { if (i < g.ys.length - 1 && Math.abs(g.ys[i] - py) < 0.05 && Math.abs(g.ys[i + 1] - g.ys[i]) < 0.05) continue; d += `L${g.xi + i} ${g.ys[i].toFixed(1)}`; py = g.ys[i]; }
  return d + `L${l.x1.toFixed(1)} ${g.yb.toFixed(1)}`; };
const leadOf = (l, ye, home) => `M${l.x1} ${ye}C${l.x1 + LEAD / 2} ${ye} ${LX - LEAD / 2} ${home} ${LX} ${home}`;

// 和暦：西暦の年を「明治43」の形にする（改元の年は新しい元号。1868 年は明治元）
const WAREKI = [['昭和', 1926], ['大正', 1912], ['明治', 1868]];
const wareki = y => { const e = WAREKI.find(([, s]) => y >= s); if (!e) return ''; const n = y - e[1] + 1; return e[0] + (n === 1 ? '元' : n); };
// 筆の線：線の可視の経路をなぞり、太さが変わる塗りの形（起筆で太く、送筆でゆるやかに揺れ、収筆で細く払う）に置き換える。
// 太さの変化は装飾で、量を表さない（凡例に明記）。切り替えの動きの間は元の線に戻し、動き終わってから描き直す。
function brushify() {
  return;   // 筆の線は使わない：線の太さは量を表す視覚チャネルとして使いうるため、装飾で太さを変えると誤読される（指摘、2026-12-22）
  if (!THEME) return;
  for (const g of svg.querySelectorAll('g.ln')) {
    const vis = g.querySelector('path.vis'); if (!vis) continue;
    g.querySelector('path.brush')?.remove();
    const len = vis.getTotalLength(); if (!(len > 4)) continue;
    const seed = [...(g.dataset.id || '')].reduce((a, c) => a + c.charCodeAt(0), 0);
    const base = 3.4, step = 3, n = Math.max(2, Math.ceil(len / step)), L = [], R = [];
    const pts = Array.from({ length: n + 1 }, (_, i) => vis.getPointAtLength(Math.min(len, i * len / n)));
    for (let i = 0; i <= n; i++) {
      const s = i * len / n, a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)];
      let dx = b.x - a.x, dy = b.y - a.y; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      const wob = 0.82 + 0.2 * Math.sin(s / 83 + seed) + 0.08 * Math.sin(s / 29 + seed * 1.7);
      const head = s < 12 ? 0.75 + 0.55 * Math.sin(Math.PI / 2 * s / 12) : 1.3 - 0.3 * Math.min(1, (s - 12) / 40);
      const tail = Math.min(1, (len - s) / 26) ** 0.7;
      const w = base * wob * head * Math.max(0.18, tail) / 2;
      L.push([pts[i].x - dy * w, pts[i].y + dx * w]); R.push([pts[i].x + dy * w, pts[i].y - dx * w]);
    }
    const d = 'M' + [...L, ...R.reverse()].map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'Z';
    const br = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    br.setAttribute('class', 'brush'); br.setAttribute('d', d); br.setAttribute('fill', vis.getAttribute('stroke')); br.setAttribute('pointer-events', 'none');
    vis.after(br); g.classList.add('brushed');
  }
}
function unbrush() { for (const b of svg.querySelectorAll('path.brush')) b.remove(); for (const g of svg.querySelectorAll('g.brushed')) g.classList.remove('brushed'); }
function draw(L) {
  const { AXIS_Y, H, isBase } = L;
  let out = '', evs = '';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  // 元号の帯
  ERAS.forEach(([n, y], i) => {
    const x0 = X(Math.max(y, 1870)), x1 = i + 1 < ERAS.length ? X(ERAS[i + 1][1]) : XE;
    out += `<rect x="${x0}" y="14" width="${x1 - x0}" height="${AXIS_Y - 14}" fill="${i % 2 ? ERA_BG[1] : ERA_BG[0]}"${THEME === 'genko' ? ' fill-opacity="0.55"' : ''}/>`
         + `<text class="era" x="${x0 + 8}" y="32" fill="${SUB}">${n}</text>`;
  });
  // 強調する情勢：図の縦幅全体の背景帯（単発の出来事は縦線）
  for (const s of L.situ) if (s.hi)
    out += s.period ? `<rect x="${s.x0 + 1}" y="44" width="${s.x1 - s.x0 - 2}" height="${AXIS_Y - 44}" fill="${HI}"/>`
                    : `<line x1="${s.x0}" x2="${s.x0}" y1="44" y2="${AXIS_Y}" stroke="${HI_INK}" stroke-width="2"/>`;
  // 時間軸：目盛りと年の数字（図の上と下）
  const labeled = [];
  for (const y of [...Array(Y1 - Y0).keys()].map(i => Y0 + i).sort((a, b) => (b % 10 === 0) - (a % 10 === 0))) {
    const ok = y % 10 === 0 || (y % 5 === 0 && rate(y) >= WIDE);
    if (ok && labeled.every(v => Math.abs(X(v) - X(y)) >= 30)) labeled.push(y);
  }
  for (let y = 1870; y <= 2026; y++) {
    const r = rate(y), isL = labeled.includes(y);
    if (!isL && !(r >= WIDE || y % 5 === 0)) continue;
    if (isL) out += `<line x1="${X(y)}" x2="${X(y)}" y1="60" y2="${AXIS_Y}" stroke="#E4E7EA"/>`
                 + `<text class="yr" x="${X(y)}" y="54" text-anchor="middle" fill="${SUB}">${y}</text>`
                 + `<text class="yr" x="${X(y)}" y="${AXIS_Y + 24}" text-anchor="middle" fill="${INK}">${y}</text>`
                 + (THEME ? `<text class="yr wareki" x="${X(y)}" y="${AXIS_Y + 42}" text-anchor="middle" fill="${SUB}">${wareki(y)}</text>` : '');
    out += `<line x1="${X(y)}" x2="${X(y)}" y1="${AXIS_Y}" y2="${AXIS_Y + (isL ? 8 : 4)}" stroke="${INK}"/>`;
  }
  out += `<path d="M${ML} ${AXIS_Y}H${XE + 14}m-7 -4l7 4l-7 4" stroke="${INK}" fill="none"/>`;
  for (let y = Y0; y <= Y1; y++) if (rate(y) >= WIDE)   // 1年の幅を広げた年は軸を太くする
    out += `<line x1="${X(y)}" x2="${X(y + 1)}" y1="${AXIS_Y}" y2="${AXIS_Y}" stroke="${INK}" stroke-width="4"/>`;
  out += `<text x="${XE + 20}" y="${AXIS_Y + 4}" fill="${INK}">年</text>`;

  // セッションの背景帯と名前（切り替えのときは、線が動いたあとに現れる）
  let bands = '', names = '';
  // 名前を置いた範囲。線の始まりの社名は位置が決まっているため、改称の名前を探す前に全て登録しておく
  // （登録しないと、後で描く線の始まりの社名と、先に置いた改称の名前が重なる）。
  const free = l => !l.from || L.indep;   // 始まりに社名を出す線（独立に作る図では、分かれてできた線も親から離れて始まる）
  const placed = L.shown.filter(free).map(l => { const g = L.geo.get(l.id), w = textW(l.first || l.last || '') * 0.8; return [l.x0 - 11 - w, g.ya - 6, l.x0 - 11, g.ya + 6]; });
  noLabel.length = 0;   // 置き場所がなく名前を出せなかった改称（検査で数える）（改称の名前を、セッションの名前とほかの改称の名前に重ねない）
  for (const s of L.sessions) {
    if (!s.slots.length) continue;
    const P = (thick ? 9 : LW) / 2 + 5, tys = [...s.slots.map(m => m.ty), ...(s.legal ? [s.anchorY] : [])];
    for (const m of s.slots) {
      const y0 = (s.legal ? Math.min(s.anchorY, m.ty) : m.ty) - P, y1 = (s.legal ? Math.max(s.anchorY, m.ty) : m.ty) + P;
      bands += `<rect x="${m.xa}" y="${y0}" width="${Math.max(0, Math.min(m.x1, XE) - m.xa)}" height="${y1 - y0}" rx="${s.legal ? 8 : 5}" fill="${BAND}"/>`;
    }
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
      const hitLine = (cx, by) => L.shown.some(o => { const og = L.geo.get(o.id); for (let xx = Math.ceil(cx - w / 2); xx < cx + w / 2; xx += 3) { const k = xx - og.xi; if (k >= 0 && k < og.ys.length && og.ys[k] > by - 12 && og.ys[k] < by + 3) return true; } return false; });
      const hitBox = (cx, by) => placed.some(b => cx - w / 2 < b[2] && b[0] < cx + w / 2 && by - 12 < b[3] && b[1] < by + 3);
      const p = cands.find(([cx, by]) => !hitLine(cx, by) && !hitBox(cx, by)) || cands[0];
      [lx, ly] = p; placed.push([lx - w / 2, ly - 12, lx + w / 2, ly + 3]);
    } else placed.push([xa0 + 4, top - 16, xa0 + 4 + textW(s.name) * 0.9, top - 1]);
    names += s.legal
      ? `<text class="lab band" x="${lx}" y="${ly}" text-anchor="middle" fill="${INK}">${esc(s.name)}</text>`
      : `<text class="lab band halo" x="${xa0 + 4}" y="${top - 4}" fill="${INK}">${esc(s.name)}</text>`;
  }
  for (const r of L.lanes || []) {
    if (r.kind === 'remote') {   // 非対面の交流（書簡・誌上）：線は動かさず、両者の線の上に同じ形の印を置く。書簡＝四角、誌上＝ひし形。縁は人物の線の色
      const s = 4;
      names += `<g class="remote"><title>${esc(r.name)}（${esc(r.who.join('・'))}）</title>` + r.ys.map((y, k) => {
        const c = (LINES.find(l => l.first === r.who[k]) || {}).c || INK;
        return r.mk === '書簡' ? `<rect x="${r.x - s}" y="${y - s}" width="${2 * s}" height="${2 * s}" fill="#fff" stroke="${c}" stroke-width="1.8"/>`
                              : `<path d="M${r.x} ${y - s - 1}L${r.x + s + 1} ${y}L${r.x} ${y + s + 1}L${r.x - s - 1} ${y}Z" fill="#fff" stroke="${c}" stroke-width="1.8"/>`;
      }).join('') + '</g>';
      continue;
    }
    if (r.kind === 'meet') {   // 交流：集まった線を角の丸い枠（短い交流では円に近い形）で囲み、各線に白抜きの丸を付ける。名前はマウスを重ねたときに出す
      // 囲みは丸にぴったり沿わせる：丸の半径＋線の太さ分のみ外側に広げる。複数年に続く交流は、始まりと終わりの年の丸を結ぶ横長の囲み
      const R0 = 3.6, pad = R0 + 2.2, ya = Math.min(...r.ys), yb = Math.max(...r.ys), xs = r.xa === r.xb ? [r.xa] : [r.xa, r.xb];
      names += `<g class="meet"><title>${esc(r.name)}（${esc(r.who.join('・'))}）</title>`
             + `<rect x="${r.xa - pad}" y="${ya - pad}" width="${r.xb - r.xa + 2 * pad}" height="${yb - ya + 2 * pad}" rx="${pad}" fill="none" stroke="${INK}" stroke-width="1.5"${r.remote ? ' stroke-dasharray="4 3"' : ''}/>`
             + xs.map(cx => r.ys.map((y, k) => `<circle cx="${cx}" cy="${y}" r="${R0}" fill="#fff" stroke="${(LINES.find(l => l.first === r.who[k]) || {}).c || INK}" stroke-width="1.8"/>`).join('')).join('') + '</g>';   // 丸の色は、その人物の線の色（指示、2026-12-22）
      continue;
    }
    bands += `<rect x="${r.x0}" y="${r.y0}" width="${r.x1 - r.x0}" height="${r.y1 - r.y0}" rx="5" fill="${BAND}"/>`;
    if (r.name && THEME) {   // 落款のような印：墨色の角を丸めた枠に白抜きの文字。色相を持たせない（線の色相は人物の識別に使うため、ほかの要素に色の意味を足さない。指摘、2026-12-22）
      const w = textW(r.name) * 0.92 + 10;
      names += `<g class="seal"><rect x="${r.x0 + 2}" y="${r.y0 - 19}" width="${w}" height="17" rx="2.5" fill="${INK}"/>`
             + `<rect x="${r.x0 + 4}" y="${r.y0 - 17}" width="${w - 4}" height="13" rx="1.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".8"/>`
             + `<text class="lab band" x="${r.x0 + 7}" y="${r.y0 - 6.5}" fill="#fff">${esc(r.name)}</text></g>`;
    } else if (r.name) names += `<text class="lab band halo" x="${r.x0 + 4}" y="${r.y0 - 3}" fill="${INK}">${esc(r.name)}</text>`;
  }
  out += `<g class="fade">${bands}</g>`;
  // 見出し・注釈・情勢の段
  let heads = '';
  L.groups.forEach(([name, lines], i) => {
    if (lines.length) heads += `<text class="lab grp" x="0" y="${L.groupTop[i] - 30}" fill="${INK}">${esc(name)}${isBase ? '' : `（${lines.filter(l => (i === 0) === L.inRel.has(l.id)).length}人）`}</text>`;
  });
  if (isBase) for (const [g, yr, t, dy = 0] of NOTES) heads += `<text class="lab note" x="${X(yr)}" y="${L.groupTop[GROUPS.findIndex(x => x[0] === g)] - 30 + dy}" text-anchor="middle" fill="${INK}">${esc(t)}</text>`;
  if (SITU.length) heads += `<text class="lab grp" x="0" y="${L.SITU_TOP - 30}" fill="${INK}">日本の情勢</text>`;
  for (const s of L.situ) {
    heads += s.period ? `<rect x="${s.x0}" y="${s.y - 5}" width="${s.x1 - s.x0}" height="10" rx="5" fill="${s.hi ? HI_INK : '#AEB6BE'}"/>`
                      : `<path d="M${s.x0} ${s.y - 6}l6 6l-6 6l-6 -6z" fill="${s.hi ? HI_INK : INK}"/>`;
    heads += `<text class="lab situ" x="${s.x1 + 8}" y="${s.y + 4.5}" fill="${INK}"${s.hi ? ' font-weight="700"' : ''}>${esc(s.label)}</text>`;
  }
  out += `<g class="fade">${heads}</g>`;

  // 線・設立の印・社名・ロゴ。セッションに入らない線は薄くする（「法人別」以外）。
  for (const l of L.shown) {
    const g = L.geo.get(l.id), d = pathOf(l, g), dim = !isBase && !L.inRel.has(l.id);
    // 分かれ方の区別：親の線がそのあとも続く場合は「線区の引き継ぎ」とし、分かれる曲線を点線にする。
    // 親の線がその日に終わる場合（国鉄の分割）は「分割」とし、実線のままにする。
    const par = !L.indep && l.from && byId[l.from], transfer = par && (!par.end || D(par.end) > D(l.start) + 1e-6);
    out += `<g class="ln${dim ? ' dim' : ''}" data-id="${esc(l.id)}"><path class="vis" d="${transfer ? pathFrom(l, g, l.x0 + CW) : d}" stroke="${l.c}" style="stroke-width:${widthOf(l)}"/>`
         + (transfer ? `<path class="xfer" d="${pathTo(l, g, l.x0 + CW)}" stroke="${l.c}" style="stroke-width:${Math.max(2, widthOf(l) - 1)}"/>` : '')
         + `<path class="hit" d="${d}"/>`
         + L.branches.filter(b => b.id === l.id).map(b => { const bd = 'M' + b.ys.map((y, i) => `${b.xi + i} ${y.toFixed(1)}`).join('L');
             return `<path class="br fade" d="${bd}" stroke="${l.c}" style="stroke-width:${widthOf(l)}"/><path class="hit" d="${bd}"/>`; }).join('');
    // 出来事の点：分岐（線区の引き継ぎ・分割）で始まる線の始点と、合併・廃止で終わる線の終点。押すと出来事の文と出典を出す
    if (l.from) evs += `<circle class="ev" data-id="${esc(l.id)}" data-k="s" cx="${l.x0}" cy="${g.ya}" r="3.6" stroke="${l.c}"/>`;
    if (l.end) evs += `<circle class="ev" data-id="${esc(l.id)}" data-k="e" cx="${l.x1}" cy="${g.yb}" r="3.6" stroke="${l.c}"/>`;
    if (free(l)) out += `<circle cx="${l.x0}" cy="${g.ya}" r="4.6" fill="#fff" stroke="${l.c}" stroke-width="2.6"/>`
                      + `<text class="lab first" x="${l.x0 - 11}" y="${g.ya + 4}" text-anchor="end" fill="${labelColor(l)}">${esc(l.first || l.last || '')}</text>`;
    for (const [dt, nm] of l.ren || []) {   // 改称：線の上に短い縦線と、改称後の社名を出す（名前は、ほかの線と文字に重ならない位置に置く）
      const x = X(D(dt)); if (x <= l.x0 || x >= l.x1) continue;
      const i = Math.min(g.ys.length - 1, Math.max(0, Math.round(x - g.xi))), y = g.ys[i] ?? g.ya;
      const w = textW(nm) * 0.8 + 4, cands = [...[0, 18, 36, 60].flatMap(dx => [[x + 2 + dx, y - 7], [x + 2 + dx, y + 16]]), [x - w - 2, y - 7], [x - w - 2, y + 16], [x + 2, y - 19], [x + 2, y + 28], [x - w - 2, y - 19], [x - w - 2, y + 28]];   // 名前は矢印の右上（または右下）に置き、空きがなければ右へずらし、それでもなければ矢印の左に置く
      const ok = ([tx, ty]) => !placed.some(b => tx < b[2] && b[0] < tx + w && ty - 10 < b[3] && b[1] < ty + 2)
        && !L.shown.some(o => { const og = L.geo.get(o.id); for (let xx = Math.ceil(tx); xx < tx + w; xx += 3) { const k = xx - og.xi; if (k >= 0 && k < og.ys.length && og.ys[k] > ty - 11 && og.ys[k] < ty + 3) return true; } return false; });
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
    else if (l.last && !l.ren) out += `<text class="lab last" x="${l.labelAt ? X(l.labelAt) : l.x1 - 12}" y="${g.yb - 9}" text-anchor="end" fill="${labelColor(l)}">${esc(l.last)}</text>`;
    out += '</g>';
  }
  svg.innerHTML = out + `<g class="fade">${names}</g><g class="evs">${evs}</g>`;
  brushify();
}

// 切り替え：線を旧配置から新配置へ連続的に動かす。背景帯・名前・見出しは、線が動いたあとに現れる。
let cur = null, raf = 0, crossT = 0, mode = 'story';
const noLabel = [];
function show(relKey, opt = {}) {
  if (mode === 'map') return showMap(relKey);
  const L = layout(relKey, { hideOut: $('hide').checked && relKey !== 'base', ...opt }), old = cur;
  cancelAnimationFrame(raf); clearTimeout(crossT);
  draw(L);
  cur = L;
  const still = !old || matchMedia('(prefers-reduced-motion: reduce)').matches || opt.still;
  if (!still) {
    const els = [...svg.querySelectorAll('.ln')].map(el => {
      const l = byId[el.dataset.id], g = L.geo.get(l.id), g0 = old.geo.get(l.id);
      if (!g0) { el.classList.add('enter'); return null; }
      return { l, g, g0, vis: el.querySelector('.vis'), hit: el.querySelector('.hit'), c: el.querySelector('circle'), first: el.querySelector('.first'),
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
        if (e.c) { e.c.setAttribute('cy', ya); e.first.setAttribute('y', ya + 4); }
        if (e.lead) { e.lead.setAttribute('d', leadOf(e.l, yb, home)); e.now.setAttribute('y', home + 4.5); if (e.img) e.img.setAttribute('y', home - 11); }
        if (e.last) e.last.setAttribute('y', yb - 9);
      }
      if (done) { svg.classList.remove('moving'); brushify(); } else raf = requestAnimationFrame(frame);
    };
    unbrush(); raf = requestAnimationFrame(frame);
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
// 並びの方式：ビューの間で並びを近づけるかどうか（coupled.js の結果。docs/RQ-multi-relation.md）
let orderMethod = 'none';
$('omethod').onchange = () => { orderMethod = $('omethod').value; if (mode === 'story') show(relNow, { still: true }); };
let relNow = RELS[location.hash.slice(1)] ? location.hash.slice(1) : 'base';
$('tabs').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.rel === relNow) return; relNow = b.dataset.rel; history.replaceState(null, '', '#' + relNow); show(relNow); };
$('hide').onchange = () => show(relNow);
$('thick').onchange = () => { thick = $('thick').checked; if (mode === 'story') show(relNow); };
$('indep').onchange = () => { indepOn = $('indep').checked; if (mode === 'story') show(relNow, { still: true }); };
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
const ym = d => { const [y, m] = String(d).split('-'); return y + '年' + (m ? Number(m) + '月' : ''); };
function tipFor(l) {
  const ss = cur.sessions.filter(s => s.slots.some(m => m.id === l.id));
  return `<b>${esc(l.last || l.first)}</b>`
    + `<div>${l.first && l.first !== l.last ? esc(l.first) + '　' : ''}${ym(l.start)}〜${l.end ? ym(l.end) : '現在'}</div>`
    + `<div class="s">色：${l.colorSrc === 'official' ? '公式のロゴ・サイトから調べた色' : l.colorSrc === 'commons' ? 'Wikimedia Commons のロゴの色（公式の出典は未確認）' : l.end ? '現存しない会社' : '未確認'}</div>`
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
svg.addEventListener('click', e => {   // 線を押すと強調を固定し、もう一度押すか余白を押すと解除する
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
    + (refs.length ? `<div class="rf">出典：${refs.map(k => REFS[k] ? `<a href="${esc(REFS[k][1])}" target="_blank" rel="noopener">${esc(REFS[k][0])}</a>` : '').join('、')}</div>` : '')
    + (unv ? `<div class="rf unv">${esc(unv)}は未確認</div>` : '');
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
function storyPts(L, l) { const g = L.geo.get(l.id); return [[l.x0, g.ya], ...g.ys.map((y, i) => [g.xi + i, y]), [l.x1, g.yb]]; }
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
  const done = () => { drawMap(L); svg.setAttribute('viewBox', vb.join(' ')); };
  if (fromStory) morphLines(fromStory, true, [0, 0, W, fromStory.H], vb, done); else done();
  cur = L;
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
  [sw(`<path d="M8 11H38"/><circle cx="7" cy="11" r="4.2" fill="#fff" stroke-width="2.4"/><circle cx="39" cy="11" r="3.2" fill="#fff" stroke-width="2"/>`), '1人の文豪（生年〜没年）'],
  [sw(`<rect x="9" y="1" width="28" height="20" rx="5" fill="${BAND}" stroke="none"/><path d="M2 3C7 3 7 8 12 8H34C39 8 39 3 44 3M2 14H44"/>`), '集まり・場所の区間（y 軸の位置は全ての年で同じ）'],
  [sw('<path d="M2 11H44" stroke-width="1"/><path d="M14 11H32" stroke-width="4" stroke-linecap="butt"/>'), '1年の幅を広げた年（出来事が多い年）'],
  ...(THEME ? [[`<svg width="46" height="22" viewBox="0 0 46 22"><rect x="2" y="3" width="42" height="16" rx="2.5" fill="${INK}"/><text x="23" y="15" font-size="10" fill="#fff" text-anchor="middle">印</text></svg>`, '集まりの名前'],
    [sw(''), '目盛りの下段は和暦']] : []),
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
for (const [d, t, r] of EXTRA) add(d, t, r);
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
  $('refs').innerHTML = order.map((k, i) => `<li>[${i + 1}] ${esc(REFS[k][0])} [Online]. Available: ${link(REFS[k][1])}${SEEN}</li>`).join('');
  $('relrefs').innerHTML = Object.entries(RELATION_URLS).map(([k, us]) => `<li>${esc(RELS[k].name)}（${us.length}件）：${us.map(link).join('、')}</li>`).join('');
}
for (const d of document.querySelectorAll('details.fold')) d.addEventListener('toggle', fillTables);
$('nline').textContent = $('nline2').textContent = LINES.length;
$('nodate').innerHTML = NODATE.length ? '線の始点の日付が未確認のため、図に線を描いていない事業者（' + NODATE.length + '社）：' + NODATE.map(n => esc(n[0])).join('、') : '';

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
  const outside = boxes.filter(({ b }) => b.x < -2 || b.x + b.width > W || b.y < 0 || b.y + b.height > L.H).map(x => x.t);
  return { rel: L.relKey, renameNoLabel: noLabel.slice(), lines: L.shown.length, crossings: L.crossings, textOverlaps: textOverlaps.length, textOnLine: textOnLine.length, outside,
           sample: [...textOverlaps.slice(0, 3), ...textOnLine.slice(0, 3)],
           unsourced: EVENTS.filter(e => !e.refs.length && !e.unv).length, unverified: EVENTS.filter(e => e.unv).length };
}
