// 図のデータ。index.html が読み込む。年月日は出典で確かめた桁までを書く（'1881-12' は日が未確認）。
const NOW = '2026-12-19';
const SEEN = '（閲覧日：2026年12月19日）';
const REFS = {   // 番号は表に出てくる順に付ける
  mlit: ['国土交通省, 「鉄道主要年表」, 2024年3月.', 'https://www.mlit.go.jp/common/000227427.pdf'],
  nankai: ['南海電気鉄道, 「2023 HAND BOOK NANKAI」年譜, 2023.', 'https://www.nankai.co.jp/lib/company/handbook/pdf/handbook2023_04.pdf'],
  hiroshima: ['広島県立文書館, 「資料で見る 広島県の鉄道のあゆみ」広島県鉄道史関係年表.', 'https://www.pref.hiroshima.lg.jp/uploaded/attachment/41150.pdf'],
  keikyu: ['京浜急行電鉄, 「沿革・歴史」.', 'https://www.keikyu.co.jp/company/history.html'],
  keihan: ['京阪ホールディングス, 「沿革」.', 'https://www.keihan.co.jp/corporate/company/history.html'],
  mie: ['三重県, 「地域交通：関西本線のあらまし」.', 'https://www.pref.mie.lg.jp/KOTSU/HP/kansaihonsen/74408045363.htm'],
  hankyu: ['阪急阪神ホールディングス, 「有価証券報告書 第188期」沿革, 2026年6月.', 'https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100YCBL.pdf'],
  kintetsu: ['近鉄グループホールディングス, 「沿革」.', 'https://www.kintetsu-g-hd.co.jp/corporate/history.html'],
  keio: ['京王電鉄, 「年表」.', 'https://www.keio.co.jp/assets/pdf/company/corporate/history/chronology.pdf'],
  tokyu: ['東急, 「有価証券報告書 第153期」沿革, 2022年6月.', 'https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100OIH8.pdf'],
  odakyu: ['小田急電鉄, 「会社小史・略年表」.', 'https://www.odakyu.jp/company/history/'],
  tobu: ['東武鉄道, 「会社の沿革 1895年～1920年」.', 'https://www.tobu.co.jp/corporation/history/fhistory01.html'],
  seibu: ['西武鉄道, 「年譜」.', 'https://www.seiburailway.jp/company/history/chronology/'],
  seibu2: ['西武鉄道, 「会社要覧2023」沿革, 2023.', 'https://www.seiburailway.jp/railways/youran-fbook/2023/pageindices/index95.html'],
  keisei: ['京成電鉄, 「有価証券報告書 第182期」沿革, 2025年6月.', 'https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100W81A.pdf'],
  shinkeisei: ['新京成電鉄, 「有価証券報告書」沿革, 2022年6月.', 'https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100OJ1Q.pdf'],
  sotetsu: ['相鉄ホールディングス, 「相鉄グループ100年史」年表.', 'https://www.sotetsu.co.jp/media/2019/trans/group/history/pdf/100years_018.pdf'],
  sotetsu1: ['相鉄ホールディングス, 「相鉄グループ100年史」第1章.', 'https://www.sotetsu.co.jp/media/2019/trans/group/history/pdf/100years_003.pdf'],
  metro: ['東京地下鉄, 「沿革」.', 'https://www.tokyometro.jp/corporate/profile/history/index.html'],
  metro2: ['東京地下鉄, 「有価証券報告書」沿革, 2025年6月.', 'https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/S100W3LV.pdf'],
  tokyuhist: ['東急, 「東急100年史」第1章 第3節 第2項.', 'https://www.tokyu.co.jp/history/chapter01_3_2/'],
  meitetsu: ['名古屋鉄道, 「130周年記念ライブラリー」.', 'https://www.meitetsu.co.jp/library/memorial130/'],
  meitetsu1: ['名古屋鉄道, 「120年の軌跡 Vol.1」.', 'https://www.meitetsu.co.jp/library/memorial/history/vol01.html'],
  hanshin: ['阪神電気鉄道, 「会社案内ハンドブック」.', 'https://www.hanshin.co.jp/company/pdf/handbook_all.pdf'],
  nishitetsu: ['西日本鉄道, 「沿革 1908年〜1945年」.', 'https://www.nishitetsu.co.jp/ja/group/company/history/1908-1945.html'],
  tohoku: ['国土交通省東北運輸局, 「東日本大震災の記録」第3章 三陸鉄道.', 'https://wwwtb.mlit.go.jp/tohoku/content/000175072.pdf'],
  shinano: ['しなの鉄道, 「会社概要」, 2025.', 'https://www.shinanorailway.co.jp/mobile/pdf/company2025.pdf'],
  igr: ['IGRいわて銀河鉄道, 「会社概要」.', 'https://www.igr.jp/company/'],
  aoimori: ['青い森鉄道, 「青い森鉄道線について」.', 'https://aoimorirailway.com/company/aoimori'],
  hisatsu: ['肥薩おれんじ鉄道, 「肥薩おれんじ鉄道『おれんじ食堂』の取り組み」, 国土交通省, 2014.', 'https://www.mlit.go.jp/sogoseisaku/soukou/soukou-magazine/1412hisatsu.pdf'],
  ainokaze: ['富山県, 「第5回あいの風とやま鉄道利用促進協議会 資料2」, 2015年2月.', 'https://www.pref.toyama.jp/documents/4908/01428166.pdf'],
  ainokaze2: ['あいの風とやま鉄道, 「会社概要」.', 'https://ainokaze.co.jp/company/outline'],
  ir: ['IRいしかわ鉄道, 「利用の手引き」.', 'https://www.ishikawa-railway.jp/company/pdf/tebiki1.pdf'],
  isaribi: ['道南いさりび鉄道, 「会社概要・沿革」.', 'https://www.shr-isaribi.jp/company/outline/'],
  hapiline: ['ハピラインふくい, 「会社情報」.', 'https://www.hapi-line.co.jp/outline/'],
  iyotetsu: ['伊予鉄グループ, 「会社概要」.', 'https://www.iyotetsu.co.jp/group/company/'],
  chitetsu: ['富山地方鉄道, 「沿革」.', 'https://www.chitetsu.co.jp/?page_id=718'],
  kotoden: ['高松琴平電気鉄道, 「会社概要」.', 'https://www.kotoden.co.jp/publichtm/kotoden/company/'],
  enoden: ['江ノ島電鉄, 「沿革」.', 'https://www.enoden.co.jp/corporate/company/history/'],
  daitetsu: ['大井川鐵道, 「会社概要」.', 'https://daitetsu.jp/about'],
  ichibata: ['一畑電気鉄道, 「企業概要」.', 'https://www.ichibata.co.jp/dentetsu/'],
  ichibata2: ['一畑電車, 「企業概要」.', 'https://railway.ichibata.co.jp/company/profiles/'],
  ndl: ['国立国会図書館, 「史料にみる日本の近代」年表.', 'https://www.ndl.go.jp/modern/utility/chronology.html'],
  egov: ['デジタル庁, e-Gov 法令検索「陸上交通事業調整法（昭和十三年法律第七十一号）」.', 'https://laws.e-gov.go.jp/api/2/laws?law_id=313AC0000000071'],
  cao2000: ['経済企画庁, 「平成12年度 年次経済報告」第2章, 2000.', 'https://www5.cao.go.jp/j-j/wp/wp-je00/wp-je00-0020j.html'],
  mot40: ['運輸省, 「昭和40年度 運輸白書」, 1965.', 'https://www.mlit.go.jp/hakusyo/transport/shouwa40/ind040201/002.html'],
  epa74: ['経済企画庁, 「昭和49年 年次世界経済報告」第3章, 1974.', 'https://www5.cao.go.jp/keizai3/sekaikeizaiwp/wp-we74/wp-we74-00401.html'],
  esri: ['内閣府経済社会総合研究所, 「景気基準日付」.', 'https://www.esri.cao.go.jp/jp/stat/di/hiduke.html'],
  cao2018: ['内閣府, 「日本経済2018－2019」第1章第3節, 2019.', 'https://www5.cao.go.jp/keizai3/2018/0125nk/n18_1_3.html'],
  jma: ['気象庁, 「気象庁が名称を定めた気象・地震・火山現象一覧」.', 'https://www.jma.go.jp/jma/kishou/know/meishou/meishou_ichiran.html'],
};

const GROUPS = [['A', '国有鉄道と JR'], ['B', '関東の大手私鉄'], ['C', '関西の大手私鉄'], ['D', '中部・九州の大手私鉄'],
  ['R1', '北海道・東北の鉄道'], ['R2', '関東の鉄道'], ['R3', '中部の鉄道'], ['R4', '近畿の鉄道'], ['R5', '中国・四国の鉄道'], ['R6', '九州・沖縄の鉄道']];
const OLD = '#8A939C', JNR = '#37424D', PLAIN = '#7D6B91';   // 現存しない会社は灰色、国有鉄道は濃い灰色、ロゴから色を取れない会社は紫

// 1 本の線＝1 つの会社の系譜。グループ内の上下の並びは、この配列の順と親子関係から自動で決まる。
//   first: 設立時の社名　last: 現在（または最後）の社名　c: 線の色（現存する会社はロゴの色）　logo: logos/ のファイル名
//   start / stext / sref / sunv: 始点の年月日・出来事の文・出典・未確認の内容
//   end / etext / eref / eunv: 終点（現存する会社にはない）
//   into: 吸収先の線　from: 分割元の線　side: 親の線の上（up）か下（down）　pad: 上に空ける行数
const JR_SPLIT = { start: '1987-04-01', stext: '日本国有鉄道を分割し、JR 7社が発足', sref: ['mlit'], from: 'kokutetsu' };
// ren：改称の年月日と改称後の社名（図の線の上に印と名前を出す）
const RENAMES = {"kokutetsu": [["1949-06-01", "日本国有鉄道"]], "seibu": [["1945-09-22", "西武農業鉄道"], ["1946-11-15", "西武鉄道"]], "tokyu": [["1939-10-16", "東京横浜電鉄"], ["1942-05-01", "東京急行電鉄"], ["2019-10-01", "東急電鉄"]], "keio": [["1948-06-01", "京王帝都電鉄"], ["1998-07-01", "京王電鉄"]], "odakyu": [["1941-03", "小田急電鉄"]], "keikyu": [["1948-06-01", "京浜急行電鉄"]], "hankyu": [["1943-10-01", "京阪神急行電鉄"], ["1973-04", "阪急電鉄"]], "kintetsu": [["1910-10-15", "大阪電気軌道"], ["1941-03-15", "関西急行鉄道"], ["1944-06-01", "近畿日本鉄道"]], "nankai": [["1884-11-22", "阪堺鉄道"], ["1947-06-01", "南海電気鉄道"]], "hanshin": [["1899-07-07", "阪神電気鉄道"]], "meitetsu": [["1930-09-05", "名岐鉄道"], ["1935-08-01", "名古屋鉄道"]], "nishitetsu": [["1942-09-22", "西日本鉄道"]], "metro": [["1941-09", "帝都高速度交通営団"], ["2004-04-01", "東京地下鉄"]]};
const LINES = [
  { id: 'kokutetsu', g: 'A', c: JNR, first: '官設鉄道', last: '日本国有鉄道（1949年〜）', labelAt: 1982,
    start: '1872-10-14', stext: '官設鉄道の新橋–横浜間が開業', sref: ['mlit'], end: '1987-04-01', etext: JR_SPLIT.stext, eref: ['mlit'] },
  { id: 'tanko', g: 'A', c: OLD, first: '北海道炭礦鉄道', start: '1889', sunv: '設立年', end: '1906-10-01', eunv: '年月日', etext: '北海道炭礦鉄道を国有化', into: 'kokutetsu', side: 'up' },
  { id: 'nippon', g: 'A', c: OLD, first: '日本鉄道', start: '1881-12', sref: ['mlit'], end: '1906-11-01', eunv: '年月日', etext: '日本鉄道を国有化', into: 'kokutetsu', side: 'up' },
  { id: 'sanyo', g: 'A', c: OLD, first: '山陽鉄道', start: '1888-01-04', stext: '山陽鉄道に免許を交付', sref: ['hiroshima'], end: '1906-12-01', eref: ['hiroshima'], etext: '山陽鉄道を国有化', into: 'kokutetsu', side: 'down' },
  { id: 'kyushu', g: 'A', c: OLD, first: '九州鉄道', start: '1888', sunv: '設立年', end: '1907-07-01', eunv: '年月日', etext: '九州鉄道を国有化', into: 'kokutetsu', side: 'down' },
  { id: 'kansai', g: 'A', c: OLD, first: '関西鉄道', start: '1888', sunv: '設立年', end: '1907-10-01', eref: ['mie'], eunv: '月日', etext: '関西鉄道を国有化', into: 'kokutetsu', side: 'down' },
  { id: 'jr2', g: 'A', c: '#EE6D00', last: 'JR東海', logo: 'jr2', side: 'up', ...JR_SPLIT },
  { id: 'jr1', g: 'A', c: '#0A8C0D', last: 'JR東日本', logo: 'jr1', side: 'up', ...JR_SPLIT },
  { id: 'jr0', g: 'A', c: '#44AF35', last: 'JR北海道', logo: 'jr0', side: 'up', ...JR_SPLIT },
  { id: 'jr3', g: 'A', c: '#0068B7', last: 'JR西日本', logo: 'jr3', side: 'down', ...JR_SPLIT },
  { id: 'jr4', g: 'A', c: '#309AC3', last: 'JR四国', logo: 'jr4', side: 'down', ...JR_SPLIT },
  { id: 'jr5', g: 'A', c: '#E50012', last: 'JR九州', logo: 'jr5', side: 'down', ...JR_SPLIT },
  { id: 'jr6', g: 'A', c: '#367193', last: 'JR貨物', logo: 'jr6', side: 'down', ...JR_SPLIT },
  // 国鉄・JR から経営を分離して開業した第三セクター
  { id: 'sanriku', g: 'A', c: PLAIN, last: '三陸鉄道', from: 'kokutetsu', side: 'up', start: '1984-04-01', stext: '国鉄の盛線・宮古線・久慈線を引き継ぎ、三陸鉄道が開業', sref: ['tohoku'] },
  { id: 'shinano', g: 'A', c: PLAIN, last: 'しなの鉄道', from: 'jr1', start: '1997-10-01', stext: 'JR東日本の信越本線（軽井沢–篠ノ井）を引き継ぎ、しなの鉄道が開業', sref: ['shinano'] },
  { id: 'igr', g: 'A', c: PLAIN, last: 'IGRいわて銀河鉄道', from: 'jr1', start: '2002-12-01', stext: 'JR東日本の東北本線（盛岡–目時）を引き継ぎ、IGRいわて銀河鉄道が開業', sref: ['igr'] },
  { id: 'aoimori', g: 'A', c: PLAIN, last: '青い森鉄道', from: 'jr1', start: '2002-12-01', stext: 'JR東日本の東北本線（目時–八戸）を引き継ぎ、青い森鉄道が開業', sref: ['aoimori'] },
  { id: 'isaribi', g: 'A', c: PLAIN, last: '道南いさりび鉄道', from: 'jr0', start: '2016-03-26', stext: '江差線（五稜郭–木古内）を引き継ぎ、道南いさりび鉄道が開業', sref: ['isaribi'], sunv: '引き継ぎ元の会社名' },
  { id: 'ainokaze', g: 'A', c: '#019F40', last: 'あいの風とやま鉄道', logo: 'ainokaze', from: 'jr3', side: 'down', start: '2015-03-14', stext: 'JR西日本の北陸本線（富山県内）を引き継ぎ、あいの風とやま鉄道が開業', sref: ['ainokaze', 'ainokaze2'] },
  { id: 'ir', g: 'A', c: '#01A7E3', last: 'IRいしかわ鉄道', logo: 'ir', from: 'jr3', side: 'down', start: '2015-03-14', stext: 'JR西日本の並行在来線（金沢–倶利伽羅）を引き継ぎ、IRいしかわ鉄道が開業', sref: ['ir'] },
  { id: 'hapiline', g: 'A', c: PLAIN, last: 'ハピラインふくい', from: 'jr3', side: 'down', start: '2024-03-16', stext: 'JR西日本の北陸本線（敦賀–大聖寺）を引き継ぎ、ハピラインふくいが開業', sref: ['hapiline'] },
  { id: 'hisatsu', g: 'A', c: '#7AA81A', last: '肥薩おれんじ鉄道', logo: 'hisatsu', from: 'jr5', side: 'down', start: '2004-03-13', stext: '鹿児島本線（八代–川内）を引き継ぎ、肥薩おれんじ鉄道が開業', sref: ['hisatsu'], sunv: '引き継ぎ元の会社名' },

  { id: 'tobu', g: 'B', c: '#005BAB', first: '東武鉄道', last: '東武鉄道', logo: 'tobu', start: '1897-11-01', sref: ['tobu'] },
  { id: 'seibu', g: 'B', c: '#2B78C6', first: '武蔵野鉄道', last: '西武鉄道', logo: 'seibu', start: '1912-05-07', sref: ['seibu'] },
  { id: 'kawagoe', g: 'B', c: OLD, first: '川越鉄道', start: '1892-08-05', sref: ['seibu2'], end: '1945-09-22', eref: ['seibu', 'seibu2'],
    etext: '武蔵野鉄道が旧・西武鉄道（川越鉄道の後身）を合併し、西武農業鉄道に改称', into: 'seibu' },
  { id: 'keisei', g: 'B', c: '#004EA2', first: '京成電気軌道', last: '京成電鉄', logo: 'keisei', start: '1909-07', sref: ['keisei'] },
  { id: 'shinkeisei', g: 'B', c: OLD, first: '新京成電鉄', start: '1946-10', sref: ['shinkeisei'], end: '2025-04-01', eref: ['keisei'], etext: '京成電鉄が新京成電鉄を吸収合併', into: 'keisei' },
  { id: 'metro', g: 'B', c: '#00A3D9', first: '東京地下鉄道', last: '東京メトロ', logo: 'metro', start: '1920-08-29', sref: ['metro'] },
  { id: 'kosoku', g: 'B', c: OLD, first: '東京高速鉄道', start: '1934-09', sref: ['tokyuhist'], end: '1941-08', eref: ['metro2'],
    etext: '帝都高速度交通営団が東京地下鉄道・東京高速鉄道から営業線を譲受', into: 'metro' },
  { id: 'keio', g: 'B', c: '#C8006B', first: '京王電気軌道', last: '京王電鉄', logo: 'keio', start: '1910-09-21', sref: ['keio'] },
  { id: 'odakyu', g: 'B', c: '#0086D1', first: '小田原急行鉄道', last: '小田急電鉄', logo: 'odakyu', start: '1923-05-01', sref: ['odakyu'] },
  { id: 'tokyu', g: 'B', c: '#E73917', first: '目黒蒲田電鉄', last: '東急', logo: 'tokyu', start: '1922-09-02', sref: ['tokyu'] },
  { id: 'keikyu', g: 'B', c: '#1C90BD', first: '大師電気鉄道', last: '京浜急行電鉄', logo: 'keikyu', start: '1898-02-25', sref: ['keikyu'] },
  { id: 'sotetsu', g: 'B', c: '#2561A7', first: '相模鉄道', last: '相模鉄道', logo: 'sotetsu', start: '1917-12-18', stext: '相模鉄道が創立', sref: ['sotetsu1'] },
  { id: 'jinchu', g: 'B', c: OLD, first: '神中軌道', start: '1917-12-15', sref: ['sotetsu1'], end: '1943-04-01', eref: ['sotetsu'], etext: '相模鉄道が神中鉄道を吸収合併', into: 'sotetsu' },

  { id: 'keihan', g: 'C', c: '#4F9E8F', first: '京阪電気鉄道', last: '京阪電気鉄道', logo: 'keihan', start: '1906-11-19', sref: ['keihan'] },
  { id: 'hankyu', g: 'C', c: '#C90729', first: '箕面有馬電気軌道', last: '阪急電鉄', logo: 'hankyu', start: '1907-10', sref: ['hankyu'] },
  { id: 'hanshin', g: 'C', c: '#F29100', first: '摂津電気鉄道', last: '阪神電気鉄道', logo: 'hanshin', start: '1899-06-12', sref: ['hanshin'] },
  { id: 'kintetsu', g: 'C', c: '#0D529F', first: '奈良軌道', last: '近畿日本鉄道', logo: 'kintetsu', start: '1910-09-16', sref: ['kintetsu'], pad: 0.7 },
  { id: 'nankai', g: 'C', c: '#FF6A00', first: '大阪堺間鉄道', last: '南海電気鉄道', logo: 'nankai', start: '1884-06-16', sref: ['nankai'] },

  { id: 'meitetsu', g: 'D', c: '#00A496', first: '名古屋鉄道', last: '名古屋鉄道', logo: 'meitetsu', start: '1921-06-13', sref: ['meitetsu'] },
  { id: 'aiden', g: 'D', c: OLD, first: '愛知電気鉄道', start: '1910', sref: ['meitetsu1'], end: '1935-08-01', eref: ['meitetsu'], etext: '名岐鉄道と愛知電気鉄道が合併し、名古屋鉄道が発足', into: 'meitetsu' },
  { id: 'nishitetsu', g: 'D', c: '#E83820', first: '九州電気軌道', last: '西日本鉄道', logo: 'nishitetsu', start: '1908-12-17', sref: ['nishitetsu'] },

  { id: 'iyotetsu', g: 'R5', c: PLAIN, first: '伊予鉄道', last: '伊予鉄道', logo: 'iyotetsu', start: '1887-09-14', sref: ['iyotetsu'] },
  { id: 'chitetsu', g: 'R3', c: PLAIN, first: '富山電気鉄道', last: '富山地方鉄道', logo: 'chitetsu', start: '1930-02-11', sref: ['chitetsu'] },
  { id: 'kotoden', g: 'R5', c: '#3A9CDD', first: '高松琴平電気鉄道', last: '高松琴平電気鉄道', logo: 'kotoden', start: '1943-11-01', stext: '琴平電鉄・高松電気軌道・讃岐電鉄の事業統合で、高松琴平電気鉄道が設立', sref: ['kotoden'] },
  { id: 'choshi', g: 'R2', c: PLAIN, first: '銚子鉄道', last: '銚子電気鉄道', start: '1922', sunv: '設立年' },
  { id: 'enoden', g: 'R2', c: '#005C3F', first: '江ノ島電気鉄道', last: '江ノ島電鉄', logo: 'enoden', start: '1926-07-10', sref: ['enoden'] },
  { id: 'daitetsu', g: 'R3', c: PLAIN, first: '大井川鐵道', last: '大井川鐵道', start: '1925-03-10', sref: ['daitetsu'] },
  { id: 'ichibata', g: 'R5', c: PLAIN, first: '一畑軽便鉄道', last: '一畑電車', start: '1912-04-06', sref: ['ichibata', 'ichibata2'] },
];

// 合併していた期間（後に分離した系譜）。off は anchor の線から何本分離れて並走するか。
const SESSIONS = [
  { name: '東京急行電鉄（大東急）', anchor: 'tokyu', below: true,
    to: '1948-06-01', ttext: '東京急行電鉄から小田急電鉄・京浜急行電鉄・京王帝都電鉄が分離', tref: ['tokyu', 'mlit'], members: [
    { id: 'odakyu', off: -1, from: '1942-05-01', text: '東京横浜電鉄が小田急電鉄・京浜電気鉄道を合併し、東京急行電鉄に改称', ref: ['tokyu', 'mlit'] },
    { id: 'keikyu', off: 1, from: '1942-05-01', text: '東京横浜電鉄が小田急電鉄・京浜電気鉄道を合併し、東京急行電鉄に改称', ref: ['tokyu', 'mlit'] },
    { id: 'keio', off: -2, from: '1944-05-31', text: '東京急行電鉄が京王電気軌道を合併', ref: ['tokyu', 'keio'] } ] },
  { name: '京阪神急行電鉄', anchor: 'hankyu', to: '1949-12-01', ttext: '京阪神急行電鉄から京阪電気鉄道が分離', tref: ['mlit'], members: [
    { id: 'keihan', off: -1, from: '1943-10-01', text: '阪神急行電鉄と京阪電気鉄道が合併し、京阪神急行電鉄が発足', ref: ['mlit'] } ] },
  { name: '近畿日本鉄道', anchor: 'kintetsu', to: '1947-06-01', ttext: '近畿日本鉄道から南海電気鉄道が分離', tref: ['kintetsu', 'mlit'], members: [
    { id: 'nankai', off: 1, from: '1944-06-01', text: '関西急行鉄道と南海鉄道が合併し、近畿日本鉄道が発足', ref: ['kintetsu', 'mlit'] } ] },
];
// 線の始点・終点・合併期間以外の出来事（表1 にのみ載せる）。[年月日, 出来事, 出典]
const EXTRA = [
  ['1906-03-31', '鉄道国有法が公布（17社を買収）', ['mlit']],
  ['1942-09-19', '九州電気軌道が九州鉄道・博多湾鉄道汽船・福博電車・筑前参宮鉄道を合併（22日に西日本鉄道に改称）', ['nishitetsu']],
  ['1943-01-01', '富山電気鉄道が富山県内の交通事業を統合し、富山地方鉄道に改称', ['chitetsu']],
  ['1949-06-01', '日本国有鉄道が発足', ['mlit']],
  ['2006-04-01', '一畑電気鉄道から一畑電車が分社', ['ichibata']],
];
const NOTES = [   // 図の頭上の注釈：[グループ, 中心の年, 文]
  ['A', 1907, '1906〜07年　私鉄5社を国有化'],
  ['A', 1983.2, '1984〜87年　国鉄の線区を引き継いで13社が開業', -20],
  ['A', 1990.5, '1987年4月　国鉄を JR 7社に分割'],
];
const ERAS = [['明治', 1868], ['大正', 1912.58], ['昭和', 1926.98], ['平成', 1989.02], ['令和', 2019.33]];

// 同時期の日本の情勢。[開始, 終了（単発は null）, 名前, 出典, 強調（図の縦幅全体に背景帯を引く）, 注]
const SITU = [
  ['1889-02-11', null, '大日本帝国憲法の発布', ['ndl']],
  ['1894-08-01', '1895-04-17', '日清戦争', ['ndl']],
  ['1904-02-10', '1905-09-05', '日露戦争', ['ndl'], true],
  ['1914', '1918-11-11', '第一次世界大戦', ['ndl']],
  ['1923-09-01', null, '関東大震災', ['ndl']],
  ['1937-07-07', '1945-09-02', '日中戦争・太平洋戦争', ['ndl'], true],
  ['1938-04-02', null, '陸上交通事業調整法の公布', ['egov'], true],
  ['1945-09-02', '1952-04-28', '連合国軍による占領', ['ndl'], true, '始まりは降伏文書の調印日とした'],
  ['1947-05-03', null, '日本国憲法の施行', ['ndl']],
  ['1955', '1972', '高度経済成長', ['cao2000']],
  ['1964-10-01', null, '東海道新幹線の開業', ['mot40']],
  ['1973-10', null, '第1次石油危機', ['epa74']],
  ['1986-11', '1991-02', 'バブル景気', ['esri', 'cao2018']],
  ['1995-01-17', null, '阪神・淡路大震災', ['jma']],
  ['2011-03-11', null, '東日本大震災', ['jma']],
];
for (const l of LINES) if (RENAMES[l.id]) l.ren = RENAMES[l.id];
