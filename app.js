// 図の描画と検査。data.js・data-auto.js・data-relations.js を読み込んだあとに実行する。
// セッション（線を近づける集まり）の定義は、選択欄で切り替える。

// ---- 共通の定数と関数 -------------------------------------------------------
const ML = 150, ROW = 26, LW = 5, GAP = 6, CW = 18, TOP = 104, GGAP = 84, LEAD = 30;
// 横軸は区間ごとに 1 年の幅（px）を変える。[開始年, 1年の幅]
const SCALE = [[1870, 5], [1900, 12], [1910, 5], [1935, 24], [1950, 3], [1985, 14], [1990, 6], [2027, 0]];
const rate = y => SCALE.findLast(s => s[0] <= y)[1];
function X(t) {
  let x = ML;
  for (let i = 0; i < SCALE.length - 1; i++) {
    const [a, r] = SCALE[i], b = SCALE[i + 1][0];
    if (t <= b) return x + (t - a) * r;
    x += (b - a) * r;
  }
  return x;
}
const XE = X(2027);
const D = s => { const [y, m = 1, d = 1] = String(s).split('-').map(Number); return y + (m - 1) / 12 + (d - 1) / 365; };
const byId = Object.fromEntries(LINES.map(l => [l.id, l]));
for (const l of LINES) { l.x0 = X(D(l.start)); l.x1 = X(D(l.end || NOW)); }
const textW = s => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 8 : 13.5), 0);
const MR = LEAD + 16 + Math.max(...LINES.filter(l => !l.end).map(l => (l.logo ? 90 : 10) + textW(l.last)));
const W = XE + MR;
const smooth = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// 調査結果に由来する URL は、http(s) のものだけをリンクにする
const link = u => /^https?:\/\//.test(u) ? `<a href="${esc(u)}">${esc(u)}</a>` : esc(u);
const INK = '#1F2933', SUB = '#5B6670', HI = '#FBE9C8', HI_INK = '#C9821A', BAND = '#DDE1E6';
const spanX = (a, b) => [X(D(a)), b ? X(D(b) + (b.length > 4 ? 0 : 1)) : X(D(a))];   // 年のみの終了は年末まで
const svg = document.getElementById('fig');

// セッションの定義の一覧。base は「同じ法人」（合併していた期間）で、ほかの定義でも常に描く。
const LEGAL = SESSIONS.map(s => ({ name: s.name, below: s.below, anchor: s.anchor, legal: true,
  members: s.members.map(m => ({ id: m.id, from: m.from, to: s.to, off: m.off })) }));
const RELS = { base: { name: '同じ法人', desc: '合併して 1 つの会社になっていた期間（後に分離した系譜）', sessions: [] }, ...RELATIONS };

// 上下の並び：吸収された線と分かれた線を、親の線の隣に置く。
// 親に近い順は「吸収された線（吸収が早い順）→ 分かれた線（分かれたのが遅い順）」。
// この順にすると、遠い線が親へ出入りするとき、近い線が存在する期間を横切らない。
function family(p) {
  const key = k => k.into ? [0, D(k.end)] : [1, -D(k.start)];
  const side = s => p.kids.filter(k => (k.side || 'up') === s)
    .map((k, i) => [k, i]).sort(([a, i], [b, j]) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1] || i - j).map(([k]) => family(k));
  return [...side('up').reverse().flat(), p, ...side('down').flat()];
}
for (const l of LINES) l.kids = [];
for (const l of LINES) if (l.into || l.from) byId[l.into || l.from].kids.push(l);
const UNITS = GROUPS.flatMap(([g]) => LINES.filter(l => l.g === g && !l.into && !l.from).map(p => ({ g, lines: family(p) })));
UNITS.forEach((u, i) => { u.i = i; for (const l of u.lines) l.unit = u; });

let ctx;   // 現在の描画の状態（検査が使う）

// ---- 描画 ------------------------------------------------------------------
function render(relKey) {
  const rel = RELS[relKey], isBase = relKey === 'base';
  const live = s => ({ ...s, members: s.members.filter(m => byId[m.id]).map(m => ({ ...m })) });
  const relS = rel.sessions.map(live).filter(s => s.members.length >= 2);
  const inRel = new Set(relS.flatMap(s => s.members.map(m => m.id)));

  // 上下の並び。「同じ法人」では地域のまとまりの順。
  // ほかの定義では、同じセッションに属する線を隣に置き、加入が早い線を中心に、遅い線を外側に置く。
  // この順にすると、線が束へ向かうとき、間の行の線は既に束に入っているため、横切る線が減る。
  let groups;   // [[見出し, 線の配列], ...]
  if (isBase) groups = GROUPS.map(([g, name]) => [name, UNITS.filter(u => u.g === g).flatMap(u => u.lines)]);
  else {
    // 線ごとの履歴：属したセッションの番号と加入日を、古い順に並べた配列
    const hist = new Map();
    relS.forEach((s, si) => { for (const m of s.members) (hist.get(m.id) || hist.set(m.id, []).get(m.id)).push({ si, from: D(m.from) }); });
    for (const v of hist.values()) v.sort((a, b) => a.from - b.from);
    // まとまりの先頭：親子（吸収・分割）の線は隣に保つ。ただし、親がセッションに入らず子が入る場合（国鉄と JR 各社など）は、
    // 子を別のまとまりの先頭にして、同じセッションの線の隣へ移す。
    const isHead = l => (!l.into && !l.from) || (hist.has(l.id) && !hist.has(l.into || l.from));
    const cut = p => {
      const key = k => k.into ? [0, D(k.end)] : [1, -D(k.start)];
      const side = sd => p.kids.filter(k => !isHead(k) && (k.side || 'up') === sd)
        .map((k, i) => [k, i]).sort(([a, i], [b, j]) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1] || i - j).map(([k]) => cut(k));
      return [...side('up').reverse().flat(), p, ...side('down').flat()];
    };
    const base = new Map(UNITS.flatMap(u => u.lines).map((l, i) => [l.id, i]));
    const heads = LINES.filter(isHead).sort((a, b) => base.get(a.id) - base.get(b.id));
    // 隣に保つ先頭の組：法人のセッション（合併）で一緒になる線、セッションに入らない親と先頭になった最初の子
    const atomOf = new Map(heads.map(h => [h.id, [h]]));
    const glue = ids => {
      const hs = [...new Set(ids.map(id => atomOf.get(id)).filter(Boolean).flat())].sort((a, b) => base.get(a.id) - base.get(b.id));
      for (const h of hs) atomOf.set(h.id, hs);
    };
    for (const s of LEGAL) glue([s.anchor, ...s.members.map(m => m.id)]);
    for (const h of heads) if (!hist.has(h.id)) {
      const kid = cut(h).flatMap(l => l.kids).filter(isHead).sort((a, b) => base.get(a.id) - base.get(b.id))[0];
      if (kid) glue([h.id, kid.id]);
    }
    const atoms = [...new Set(atomOf.values())].map(hs => ({ hs, h: (hs.map(x => hist.get(x.id)).find(Boolean)) || null, i: base.get(hs[0].id) }));
    // 再帰的に並べる：d は、末尾から数えて共通するセッションの数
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
    const inS = arrange(atoms.filter(a => a.h), 0).flatMap(a => a.hs);
    const out = atoms.filter(a => !a.h).sort((a, b) => a.i - b.i).flatMap(a => a.hs);
    groups = [['セッションに入る会社', inS.flatMap(cut)], ['セッションに入らない会社', out.flatMap(cut)]];
  }
  let y = TOP;
  const groupTop = [];
  for (const [, lines] of groups) {
    groupTop.push(y);
    for (const l of lines) { y += (isBase ? l.pad || 0 : 0) * ROW; l.y = y; y += ROW; }
    y += GGAP - ROW;
  }
  const SITU_TOP = y, SITU_ROW = 24;

  // セッションの中の位置。法人のセッションは data.js の指定、ほかは線の並びから決める。
  const sessions = [...LEGAL.map(live), ...relS];
  for (const l of LINES) { l.mem = []; l.pts = null; }
  for (const s of sessions) {
    const ms = [...new Map(s.members.map(m => [m.id, m])).keys()].map(id => byId[id]).sort((a, b) => a.y - b.y);
    const anchor = s.anchor ? byId[s.anchor] : ms[Math.floor((ms.length - 1) / 2)];
    const ai = ms.indexOf(anchor);
    s.anchorY = anchor.y; s.slots = [];
    for (const m of s.members) {
      const l = byId[m.id];
      const off = s.legal ? m.off : ms.indexOf(l) - ai;
      const xa = X(D(m.from)), xb = m.to ? X(D(m.to)) : Infinity;
      if (xb <= l.x0 || xa >= l.x1) continue;
      const mem = { ty: anchor.y + off * GAP, xa: Math.max(xa, l.x0), xb, born: xa <= l.x0 };
      if (off !== 0 || !s.legal) { l.mem.push(mem); s.slots.push({ ...mem, x1: Math.min(xb, l.x1) }); }
    }
  }

  // 線の y 座標。描画と交差の検査の両方がこの関数を使う。
  function yAt(l, x) {
    let y = l.y;
    for (const m of l.mem) {
      const k = x <= m.xa ? (m.born ? 1 : smooth((x - (m.xa - CW)) / CW)) : x <= m.xb ? 1 : 1 - smooth((x - m.xb) / CW);
      y += (m.ty - l.y) * k;
    }
    if (l.into) y += (yAt(byId[l.into], x) - y) * smooth((x - (l.x1 - CW)) / CW);
    if (l.from) { const p = byId[l.from]; y = y + (yAt(p, Math.min(x, p.x1)) - y) * (1 - smooth((x - l.x0) / CW)); }
    return y;
  }
  // 線の点列：整数の x ごとに y を求める（始点と終点は実数の x）
  const pts = l => l.pts || (l.pts = (() => {
    const p = [[l.x0, yAt(l, l.x0)]];
    for (let x = Math.ceil(l.x0 + 1e-6); x < l.x1; x++) p.push([x, yAt(l, x)]);
    p.push([l.x1, yAt(l, l.x1)]);
    return p;
  })());

  let out = '', lane = '';
  // 日本の情勢の段：期間は帯、単発の出来事はひし形。文字が重ならない行に上から詰める。
  const rowEnd = [];
  for (const [a, b, name, , hi] of SITU) {
    const [x0, x1] = spanX(a, b);
    const label = name + ' ' + a.slice(0, 4) + (b ? '–' + b.slice(2, 4) : '');
    let r = 0; while (rowEnd[r] > x0 - 14) r++;
    rowEnd[r] = x1 + 8 + textW(label);
    const y = SITU_TOP + r * SITU_ROW;
    lane += b ? `<rect x="${x0}" y="${y - 5}" width="${x1 - x0}" height="10" rx="5" fill="${hi ? HI_INK : '#AEB6BE'}"/>`
              : `<path d="M${x0} ${y - 6}l6 6l-6 6l-6 -6z" fill="${hi ? HI_INK : INK}"/>`;
    lane += `<text class="lab situ" x="${x1 + 8}" y="${y + 4.5}" fill="${INK}"${hi ? ' font-weight="700"' : ''}>${esc(label)}</text>`;
  }
  const AXIS_Y = SITU_TOP + rowEnd.length * SITU_ROW + 14, H = AXIS_Y + 44;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  // 元号の帯
  ERAS.forEach(([n, y], i) => {
    const x0 = X(Math.max(y, 1870)), x1 = i + 1 < ERAS.length ? X(ERAS[i + 1][1]) : XE;
    out += `<rect x="${x0}" y="14" width="${x1 - x0}" height="${AXIS_Y - 14}" fill="${i % 2 ? '#fff' : '#F6F7F8'}"/>`
         + `<text class="era" x="${x0 + 8}" y="32" fill="${SUB}">${n}</text>`;
  });
  // 強調する情勢：図の縦幅全体の背景帯（単発の出来事は縦線）
  for (const [a, b, , , hi] of SITU) if (hi) {
    const [x0, x1] = spanX(a, b);
    out += b ? `<rect x="${x0 + 1}" y="44" width="${x1 - x0 - 2}" height="${AXIS_Y - 44}" fill="${HI}"/>`
             : `<line x1="${x0}" x2="${x0}" y1="44" y2="${AXIS_Y}" stroke="${HI_INK}" stroke-width="2"/>`;
  }

  // 時間軸：目盛りと年の数字
  const labeled = [];
  for (const y of [...Array(2027 - 1870).keys()].map(i => 1870 + i).sort((a, b) => (b % 10 === 0) - (a % 10 === 0))) {
    const ok = y % 10 === 0 || (y % 5 === 0 && rate(y) >= 12);
    if (ok && labeled.every(v => Math.abs(X(v) - X(y)) >= 30)) labeled.push(y);
  }
  for (let y = 1870; y <= 2026; y++) {
    const r = rate(y), isL = labeled.includes(y);
    if (!isL && !(r >= 12 || y % 5 === 0)) continue;
    if (isL) out += `<line x1="${X(y)}" x2="${X(y)}" y1="44" y2="${AXIS_Y}" stroke="#E4E7EA"/>`
                 + `<text class="yr" x="${X(y)}" y="${AXIS_Y + 24}" text-anchor="middle" fill="${INK}">${y}</text>`;
    out += `<line x1="${X(y)}" x2="${X(y)}" y1="${AXIS_Y}" y2="${AXIS_Y + (isL ? 8 : 4)}" stroke="${INK}"/>`;
  }
  out += `<path d="M${ML} ${AXIS_Y}H${XE + 14}m-7 -4l7 4l-7 4" stroke="${INK}" fill="none"/>`;
  for (let i = 0; i < SCALE.length - 1; i++) if (SCALE[i][1] >= 12)   // 1年の幅を広げた区間は軸を太くする
    out += `<line x1="${X(SCALE[i][0])}" x2="${X(SCALE[i + 1][0])}" y1="${AXIS_Y}" y2="${AXIS_Y}" stroke="${INK}" stroke-width="4"/>`;
  out += `<text x="${XE + 20}" y="${AXIS_Y + 4}" fill="${INK}">年</text>`;

  // セッションの背景帯と名前
  let names = '';
  for (const s of sessions) {
    if (!s.slots.length) continue;
    const P = LW / 2 + 5, tys = [...s.slots.map(m => m.ty), ...(s.legal ? [s.anchorY] : [])];
    for (const m of s.slots) {
      const y0 = (s.legal ? Math.min(s.anchorY, m.ty) : m.ty) - P, y1 = (s.legal ? Math.max(s.anchorY, m.ty) : m.ty) + P;
      out += `<rect x="${m.xa}" y="${y0}" width="${Math.max(0, Math.min(m.x1, XE) - m.xa)}" height="${y1 - y0}" rx="${s.legal ? 8 : 5}" fill="${BAND}"/>`;
    }
    const xa0 = Math.min(...s.slots.map(m => m.xa)), x1m = Math.max(...s.slots.map(m => Math.min(m.x1, XE)));
    const top = Math.min(...tys) - P, bot = Math.max(...tys) + P;
    names += s.legal
      ? `<text class="lab band" x="${(xa0 + x1m) / 2}" y="${s.below ? bot + 15 : top - 6}" text-anchor="middle" fill="${INK}">${esc(s.name)}</text>`
      : `<text class="lab band halo" x="${xa0 + 4}" y="${top - 4}" fill="${INK}">${esc(s.name)}</text>`;
  }

  // 見出し・注釈・情勢の段
  groups.forEach(([name, lines], i) => { if (lines.length) out += `<text class="lab grp" x="0" y="${groupTop[i] - 30}" fill="${INK}">${esc(name)}${isBase ? '' : `（${lines.filter(l => !l.end && (i === 0) === inRel.has(l.id)).length}社）`}</text>`; });
  if (isBase) for (const [g, yr, t] of NOTES) out += `<text class="lab note" x="${X(yr)}" y="${groupTop[GROUPS.findIndex(x => x[0] === g)] - 30}" text-anchor="middle" fill="${INK}">${esc(t)}</text>`;
  out += `<text class="lab grp" x="0" y="${SITU_TOP - 30}" fill="${INK}">日本の情勢</text>` + lane;

  // 線・設立の印・社名・ロゴ。セッションに入らない線は薄くする（「同じ法人」以外）。
  const LX = XE + LEAD;   // 右端の社名の列。線が束の中で終わる場合は、細い引き出し線で結ぶ。
  for (const l of LINES) {
    const p = pts(l), d = 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
    const ys = p[0][1], ye = p[p.length - 1][1];
    const tip = (l.first ? l.first + '（' : '（') + l.start.slice(0, 4) + '年〜' + (l.end ? l.end.slice(0, 4) + '年' : '') + '）';
    const dim = !isBase && !inRel.has(l.id);
    out += `<g class="ln${dim ? ' dim' : ''}"><title>${esc(l.end ? tip : l.last + '\n' + tip)}</title>`
         + `<path class="vis" d="${d}" stroke="${l.c}"/><path class="hit" d="${d}"/>`;
    if (!l.from) out += `<circle cx="${l.x0}" cy="${ys}" r="4.6" fill="#fff" stroke="${l.c}" stroke-width="2.6"/>`
                      + `<text class="lab first" x="${l.x0 - 11}" y="${ys + 4}" text-anchor="end" fill="${SUB}">${esc(l.first)}</text>`;
    if (!l.end) out += `<path class="lead" d="M${l.x1} ${ye}C${l.x1 + LEAD / 2} ${ye} ${LX - LEAD / 2} ${l.y} ${LX} ${l.y}" stroke="${l.c}"/>`
                     + (l.logo ? `<image href="logos/${esc(l.logo)}.svg" x="${LX + 6}" y="${l.y - 11}" width="72" height="22" preserveAspectRatio="xMinYMid meet"/>` : '')
                     + `<text class="lab now" x="${LX + (l.logo ? 86 : 6)}" y="${l.y + 4.5}" fill="${INK}">${esc(l.last)}</text>`;
    else if (l.last) out += `<text class="lab" x="${l.labelAt ? X(l.labelAt) : l.x1 - 12}" y="${ye - 9}" text-anchor="end" fill="${INK}">${esc(l.last)}</text>`;
    out += '</g>';
  }
  svg.innerHTML = out + names;

  // 交差の数：整数の x ごとの y を比べ、上下が入れ替わった回数を数える
  let crossings = 0;
  const curved = l => l.into || l.from || l.mem.length;
  const yi = new Map(LINES.map(l => [l, { x0: Math.ceil(l.x0 + 1e-6), ys: pts(l).slice(1, -1).map(q => q[1]) }]));
  for (let i = 0; i < LINES.length; i++) for (let j = i + 1; j < LINES.length; j++) {
    const a = LINES[i], b = LINES[j];
    if (!curved(a) && !curved(b)) continue;   // 曲がらない線どうしは交差しない
    const A = yi.get(a), B = yi.get(b), xs = Math.max(A.x0, B.x0), xe = Math.min(A.x0 + A.ys.length, B.x0 + B.ys.length);
    let prev = 0;
    for (let x = xs; x < xe; x++) {
      const s = Math.sign(Math.round((A.ys[x - A.x0] - B.ys[x - B.x0]) * 10));
      if (s && prev && s !== prev) crossings++;
      if (s) prev = s;
    }
  }
  ctx = { relKey, pts, W, H, crossings };
  const cell = document.querySelector(`#metrics [data-cross="${relKey}"]`);
  if (cell) cell.textContent = crossings.toLocaleString();
  document.getElementById('reldesc').textContent = rel.desc;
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
document.getElementById('metrics').innerHTML = Object.entries(RELS).map(([k, r]) => {
  const m = metrics(k);
  return `<tr><td>${esc(r.name)}</td><td class="num">${m.sessions}</td><td class="num">${pct(m.cover)}</td><td class="num">${m.joins}</td>`
       + `<td class="num">${m.leaves}</td><td class="num">${m.max}</td><td class="num">${pct(m.lone)}</td><td class="num" data-cross="${k}">未描画</td></tr>`;
}).join('');

// ---- 選択欄・凡例・表 --------------------------------------------------------
const sel = document.getElementById('rel');
sel.innerHTML = Object.entries(RELS).map(([k, r]) => `<option value="${k}">${esc(r.name)}</option>`).join('');
sel.value = RELS[location.hash.slice(1)] ? location.hash.slice(1) : 'base';
sel.onchange = () => { location.hash = sel.value; render(sel.value); };

// 凡例：記号の見本＋短い名前
const sw = (body, w = 46) => `<svg width="${w}" height="22" viewBox="0 0 ${w} 22" fill="none" stroke="${SUB}" stroke-width="3" stroke-linecap="round">${body}</svg>`;
document.getElementById('legend').innerHTML = [
  [sw(`<path d="M8 11H44"/><circle cx="7" cy="11" r="4.2" fill="#fff" stroke-width="2.4"/>`), '設立'],
  [sw('<path d="M2 16H44M2 5H20C30 5 30 16 40 16"/>'), '吸収'],
  [sw(`<rect x="9" y="1" width="28" height="20" rx="7" fill="${BAND}" stroke="none"/><path d="M2 3C7 3 7 8 12 8H34C39 8 39 3 44 3M2 14H44"/>`), 'セッションに属する期間'],
  [sw('<path d="M2 11H18C28 11 28 4 44 4M18 11C28 11 28 18 44 18"/>'), '分割'],
  [sw(`<path d="M2 11H44" stroke="${OLD}"/>`), '現存しない会社'],
  [sw(`<path d="M2 11H44" stroke="${PLAIN}"/>`), 'ロゴから色を取得していない会社'],
  [sw('<rect x="6" y="6" width="34" height="10" rx="5" fill="#AEB6BE" stroke="none"/>'), '情勢（期間）'],
  [sw(`<path d="M23 5l6 6l-6 6l-6 -6z" fill="${INK}" stroke="none"/>`), '情勢（出来事）'],
  [sw(`<rect x="6" y="0" width="34" height="22" fill="${HI}" stroke="none"/><rect x="6" y="6" width="34" height="10" rx="5" fill="${HI_INK}" stroke="none"/>`), '合併・分割と時期が重なる、または直前の情勢'],
  [sw('<path d="M2 11H44" stroke-width="1"/><path d="M14 11H32" stroke-width="4" stroke-linecap="butt"/>'), '1年の幅を広げた区間'],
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
document.getElementById('events').innerHTML = EVENTS.map(e =>
  `<tr><td>${e.date}</td><td>${esc(e.text)}</td><td>${cite(e.refs)}${e.unv ? `${e.refs.length ? ' ' : ''}<span class="unv">${WARN}${e.unv}は未確認</span>` : ''}</td></tr>`).join('');
document.getElementById('situ').innerHTML = SITU.map(([a, b, n, refs, , note]) =>
  `<tr><td>${a}${b ? '〜' + b : ''}</td><td>${esc(n)}${note ? `<span class="note-p">　※ ${esc(note)}</span>` : ''}</td><td>${cite(refs)}</td></tr>`).join('');
document.getElementById('refs').innerHTML = order.map((k, i) =>
  `<li>[${i + 1}] ${esc(REFS[k][0])} [Online]. Available: ${link(REFS[k][1])}${SEEN}</li>`).join('');
document.getElementById('relrefs').innerHTML = Object.entries(RELATION_URLS).map(([k, us]) =>
  `<li>${esc(RELS[k].name)}（${us.length}件）：${us.map(link).join('、')}</li>`).join('');
document.getElementById('nline').textContent = LINES.length;
document.getElementById('nline2').textContent = LINES.length;
document.getElementById('nodate').innerHTML = NODATE.length ? '線の始点の日付が未確認のため、図に線を描いていない事業者（' + NODATE.length + '社）：' + NODATE.map(n => esc(n[0])).join('、') : '';

render(sel.value);

// ---- 検査 ------------------------------------------------------------------
// 交差、文字・ロゴの重なり、図の外へのはみ出し、出典も未確認の印もない出来事を数える。
// 「同じ法人」では全て 0 件であること。ほかの定義では、交差と重なりの件数を比較に使う。
function check() {
  const { pts, W, H } = ctx;
  for (const l of LINES) { const ys = pts(l).map(p => p[1]); l.ymin = Math.min(...ys); l.ymax = Math.max(...ys); }
  const boxes = [...svg.querySelectorAll('text:not(.era), image')].map(t => ({ t: t.textContent || t.getAttribute('href'), b: t.getBBox() }));
  const hit = (p, q) => p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
  const textOverlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++)
    if (hit(boxes[i].b, boxes[j].b)) textOverlaps.push(boxes[i].t + ' / ' + boxes[j].t);
  const textOnLine = [];
  for (const { t, b } of boxes) for (const l of LINES)
    if (l.ymax > b.y && l.ymin < b.y + b.height && pts(l).some(([x, y]) => x > b.x + 1 && x < b.x + b.width - 1 && y > b.y + 2 && y < b.y + b.height - 2)) textOnLine.push(t + ' / ' + l.id);
  const outside = boxes.filter(({ b }) => b.x < -2 || b.x + b.width > W || b.y < 0 || b.y + b.height > H).map(x => x.t);
  return { rel: ctx.relKey, lines: LINES.length, crossings: ctx.crossings, textOverlaps: textOverlaps.length, textOnLine: textOnLine.length, outside,
           sample: [...textOverlaps.slice(0, 3), ...textOnLine.slice(0, 3)],
           unsourced: EVENTS.filter(e => !e.refs.length && !e.unv).length, unverified: EVENTS.filter(e => e.unv).length };
}
