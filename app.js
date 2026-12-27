'use strict';
/* Hangul Quest: 태국어 화자를 위한 한국어 단어 게임.
   단어 자료는 words/<번호>.json(국립국어원 한국어기초사전, CC BY-SA 2.0 KR), 생존 문장은 words/sentences.json. */

/* ===== 설정 ===== */
const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) || location.protocol === 'file:';
const SHEET_URL = LOCAL ? '' : SHEET_LIVE;   // 시트 주소(SHEET_LIVE)는 config.js에 있다. 로컬에서 시험할 때는 시트로 보내지 않는다.
const CHECK = /(^|[?&])check(=|&|$)/.test(location.search);   // 어른 확인용: 기록하지 않는다.
/* 메신저 속 화면(라인·카카오톡 등)에서는 읽어 주기·녹음·홈 화면 추가가 안 된다. 사파리로 내보낸다. */
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA);
const ALONE = navigator.standalone === true || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
function inApp(ua, alone) { return !alone && (/\bLine\/|KAKAOTALK|FBAN|FBAV|FB_IAB|Instagram|NAVER\(inapp|DaumApps|MicroMessenger/.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua))); }
function outUrl(ua, u) {
  if (/\bLine\//.test(ua)) return u + '?openExternalBrowser=1';
  if (/KAKAOTALK/.test(ua)) return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u);
  if (/iPhone|iPad|iPod/.test(ua)) return 'x-safari-' + u;
  return 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;end';
}
const INAPP = inApp(UA, ALONE);
const KEY = 'hangul-quest.v1';
const PACKS = 6, TOTAL_WORDS = 3000;         // words/1.json … words/<PACKS>.json
const ATT = 1200, ATT2 = 2400;               // 출석 20분, 추가 보상 40분(초)
const G_ATT = 100, G_ATT2 = 50, G_WEEK = 200, G_MONTH = 500;
const GOAL_WORDS = 1500;                      // 입국 날짜(GOAL_DATE)와 관문(GATES)은 config.js에 있다.
const EXAM_N = 50, EXAM_PASS = 40;           // 관문 시험: 문제 수, 통과 기준
const FZ_PRICE = 150, FZ_MAX = 2;            // 쉬기권 값, 가질 수 있는 수
const CHEST = [30, 30, 40, 40, 50, 50, 60, 60, 80, 100];   // 보물 상자에서 나오는 골드
const IV = [0, 1, 2, 4, 8, 16, 32, 64];      // 상자별 복습 간격(일)

/* ===== 화면 글(태국어) ===== */
const T = {
  next: 'ต่อไป', cont: 'เรียนต่อ', toHome: 'กลับหน้าแรก', listen: 'ฟัง', right: 'ถูกต้อง! ', again: 'ลองอีกครั้งนะ',
  qListen: 'ฟังแล้วเลือกความหมาย', qRead: 'คำนี้ภาษาเกาหลีคือคำไหน', newWord: 'คำใหม่',
  hgA: 'ฟังแล้วเลือกตัวอักษร', hgB: 'ตัวนี้อ่านว่าอะไร', report: 'คำแปลแปลกไหม? แจ้งได้ที่นี่', reported: 'ส่งแล้ว ขอบคุณนะ',
  speakQ: 'ฟัง แล้วพูดตาม', model: 'ต้นแบบ', mine: 'เสียงฉัน', micHint: 'กดไมค์แล้วพูด', recOn: 'กำลังอัด… กดอีกครั้งเพื่อหยุด',
  recDone: 'เทียบเสียงตัวเองกับต้นแบบดูนะ', srBtn: '🤖 ให้เครื่องลองฟัง', srOn: 'กำลังฟัง… พูดได้เลย', srOk: 'เครื่องฟังออก!', srGot: 'เครื่องได้ยินว่า', srNone: 'ไม่ได้ยินเสียง ลองอีกครั้งนะ', srOff: 'เครื่องนี้ใช้ระบบฟังเสียงไม่ได้ ใช้การอัดเสียงแทนนะ', noMic: 'ใช้ไมค์ไม่ได้ พูดออกเสียงดังๆ แล้วกดต่อไปได้เลย', skip: 'ข้าม ›',
  matchQ: 'จับคู่คำกับความหมาย', stepDone: 'เยี่ยมมาก!', nextIs: 'ต่อไป:', allDone: 'จบบทเรียนวันนี้แล้ว!',
  noVoice: 'ไม่พบเสียงภาษาเกาหลีในเครื่อง ไปที่ การตั้งค่า > การช่วยการเข้าถึง > เนื้อหาที่อ่านออกเสียง > เสียง > เกาหลี แล้วดาวน์โหลดเสียง',
  min: 'นาที', gold: 'โกลด์', words: 'คำ'
};
const STEP = {
  h: ['🔤', 'ฮันกึล', '한글'], r: ['🔁', 'ทบทวน', '복습'], n: ['✨', 'คำใหม่', '새 단어'], s: ['🎙', 'ฝึกพูด', '말하기']
};

/* ===== 작은 도구 ===== */
const $ = id => document.getElementById(id);
const stage = $('stage');
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function shuf(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function p2(n) { return (n < 10 ? '0' : '') + n; }
function dk(t) { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
function kd(k) { const a = k.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
function dayNum(k) { const a = k.split('-'); return Math.round(Date.UTC(+a[0], +a[1] - 1, +a[2]) / 864e5); }
function todayK() { return dk(Date.now()); }
function todayN() { return dayNum(todayK()); }
function prevK(k) { const d = kd(k); return dk(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1).getTime()); }
function fmtT(s) { const m = Math.floor(s / 60); if (m < 60) return m + ' ' + T.min; return Math.floor(m / 60) + ' ชม. ' + (m % 60 ? (m % 60) + ' ' + T.min : ''); }

/* ===== 저장 ===== */
let G, canSave = true;
function newDev() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = new Uint8Array(6); crypto.getRandomValues(a); return Array.from(a, x => A[x % A.length]).join(''); }
function norm(d) {
  d = d && d.days ? d : { days: {} };
  d.v = 1; d.nick = d.nick || ''; d.dev = d.dev || newDev();
  d.w = d.w || {};            // 단어 id → [상자, 다음 복습 날 번호, 틀린 횟수]
  d.hg = d.hg || 0;           // 끝낸 한글 과 수
  d.sn = d.sn || 0;           // 다음에 배울 생존 문장 자리
  d.ln = d.ln || { k: '', ids: [] };   // 가장 최근에 배운 새 단어(말하기에서 씀)
  d.set = Object.assign({ nw: 15, snd: true, tr: false }, d.set || {});
  d.bs = d.bs || {};          // 이미 축하한 보너스
  d.pr = d.pr || [];          // 받은 칭찬: {id, g 골드, m 한마디, f 보낸 사람, t 시각}
  d.sp = d.sp || [];          // 상점에서 쓴 골드: {id 물건, g, t}
  d.own = d.own || {};        // 산 물건(값이 0인 기본 물건은 적지 않는다)
  d.eq = Object.assign({}, AV.START, d.eq || {});   // 지금 차림: 자리 → 물건
  d.gt = d.gt || {};          // 통과한 관문: 단어 수 → {k 날짜, s 점수, t 시각}
  d.gtTry = d.gtTry || '';    // 관문 시험을 마지막으로 본 날
  d.gtSent = d.gtSent || {}; d.gtPaid = d.gtPaid || {};   // 시트에 올린 관문, 상금을 받은 관문
  d.ch = d.ch || {};          // 보물 상자: 날짜 → 받은 골드
  d.fz = d.fz || {}; d.fz.n = d.fz.n || 0; d.fz.u = d.fz.u || {};   // 쉬기권: 가진 수, 쓴 날
  d.fzAsk = d.fzAsk || '';    // 쉬기권을 쓸지 마지막으로 물은 날
  d.syn = d.syn || {}; d.rq = d.rq || []; d.best = d.best || {};
  return d;
}
function load() {
  if (CHECK) { canSave = false; G = norm({ nick: 'ตรวจสอบ', days: {} }); return; }
  let d = null;
  try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { canSave = false; }
  G = norm(d);
}
function save() { if (CHECK) return; try { localStorage.setItem(KEY, JSON.stringify(G)); canSave = true; } catch (e) { canSave = false; } }
function day() { const k = todayK(); return G.days[k] || (G.days[k] = { s: 0, nw: 0, rv: 0, ok: 0, sp: 0, c: {} }); }

/* ===== 출석·골드 ===== */
function att(k) { const x = G.days[k]; return !!x && x.s >= ATT; }
function dayGold(k) { const x = G.days[k]; return x ? (x.s >= ATT ? G_ATT : 0) + (x.s >= ATT2 ? G_ATT2 : 0) : 0; }
function kept(k) { return att(k) || !!G.fz.u[k]; }   // 쉬기권을 쓴 날은 연속 출석이 끊기지 않는다(날수에는 안 센다).
function runBefore(k) { let n = 0; k = prevK(k); while (kept(k)) { if (att(k)) n++; k = prevK(k); } return n; }
function streakNow() { const k = todayK(); return att(k) ? runBefore(k) + 1 : runBefore(k); }
function attDays() { let n = 0; for (const k in G.days) if (att(k)) n++; return n; }
/* 보너스: 달력 한 줄(일~토)에 6일 이상 출석하면 다음 일요일에, 한 달을 하루도 빠짐없이 출석하면 그 달 마지막 날에 준다. */
function bonuses() {
  const B = [], seen = {}, td = todayK();
  for (const k in G.days) {
    if (!att(k)) continue;
    const d = kd(k), y = d.getFullYear(), m = d.getMonth(), e = d.getDate() - d.getDay() + 7;
    const s = dk(new Date(y, m, e).getTime());
    let id = 'w' + s, n, i;
    if (!seen[id]) { seen[id] = 1; for (n = 0, i = 1; i <= 7; i++) if (att(dk(new Date(y, m, e - i).getTime()))) n++; if (n >= 6 && s <= td) B.push({ id, d: s, g: G_WEEK }); }
    id = 'm' + k.slice(0, 7);
    if (!seen[id]) { seen[id] = 1; const nd = new Date(y, m + 1, 0).getDate(); for (n = 0, i = 1; i <= nd; i++) if (att(dk(new Date(y, m, i).getTime()))) n++; if (n === nd) B.push({ id, d: k.slice(0, 8) + p2(nd), g: G_MONTH }); }
  }
  return B;
}
function earned() { let g = 0; for (const k in G.days) g += dayGold(k); bonuses().forEach(b => g += b.g); G.pr.forEach(p => g += p.g || 0); for (const k in G.ch) g += G.ch[k] || 0; return g; }
function goldNow() { return earned() - G.sp.reduce((a, x) => a + (x.g || 0), 0); }
function totSec() { let s = 0; for (const k in G.days) s += G.days[k].s; return s; }
function learnedN() { return Object.keys(G.w).length; }
function strongN() { let n = 0; for (const id in G.w) if (G.w[id][0] >= 3) n++; return n; }
function spokenN() { let n = 0; for (const k in G.days) n += G.days[k].sp || 0; return n; }

/* ===== 한글 → 태국 글자 발음 표기 ===== */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const TH_C1 = { ㄱ: 'ค', ㄷ: 'ท', ㅂ: 'พ', ㅈ: 'ช' };   // 낱말 첫머리의 예사소리
const TH_C = { ㄱ: 'ก', ㄲ: 'ก', ㄴ: 'น', ㄷ: 'ด', ㄸ: 'ต', ㄹ: 'ร', ㅁ: 'ม', ㅂ: 'บ', ㅃ: 'ป', ㅅ: 'ซ', ㅆ: 'ซ', ㅇ: 'อ', ㅈ: 'จ', ㅉ: 'จ', ㅊ: 'ช', ㅋ: 'ค', ㅌ: 'ท', ㅍ: 'พ', ㅎ: 'ฮ' };
const TH_F = { ㄱ: 'ก', ㄲ: 'ก', ㅋ: 'ก', ㄳ: 'ก', ㄺ: 'ก', ㄴ: 'น', ㄵ: 'น', ㄶ: 'น', ㄷ: 'ด', ㅅ: 'ด', ㅆ: 'ด', ㅈ: 'ด', ㅊ: 'ด', ㅌ: 'ด', ㅎ: 'ด', ㄹ: 'ล', ㄼ: 'ล', ㄽ: 'ล', ㄾ: 'ล', ㅀ: 'ล', ㅁ: 'ม', ㄻ: 'ม', ㅂ: 'บ', ㅍ: 'บ', ㅄ: 'บ', ㄿ: 'บ', ㅇ: 'ง' };
// 모음: [앞에 붙는 반모음, 바탕 모음]
const TH_V = { ㅏ: ['', 'a'], ㅐ: ['', 'ae'], ㅑ: ['ย', 'a'], ㅒ: ['ย', 'ae'], ㅓ: ['', 'eo'], ㅔ: ['', 'e'], ㅕ: ['ย', 'eo'], ㅖ: ['ย', 'e'], ㅗ: ['', 'o'], ㅘ: ['ว', 'a'], ㅙ: ['ว', 'ae'], ㅚ: ['ว', 'e'], ㅛ: ['ย', 'o'], ㅜ: ['', 'u'], ㅝ: ['ว', 'eo'], ㅞ: ['ว', 'e'], ㅟ: ['ว', 'i'], ㅠ: ['ย', 'u'], ㅡ: ['', 'eu'], ㅢ: ['', 'ui'], ㅣ: ['', 'i'] };
function hsplit(ch) { const c = ch.charCodeAt(0) - 0xAC00; return c < 0 || c > 11171 ? null : [CHO[Math.floor(c / 588)], JUNG[Math.floor(c % 588 / 28)], JONG[c % 28]]; }
function hjoin(c, v, f) { return String.fromCharCode(0xAC00 + CHO.indexOf(c) * 588 + JUNG.indexOf(v) * 28 + JONG.indexOf(f || '')); }
function thSyl(ch, first, prevF) {
  const j = hsplit(ch); if (!j) return ch;
  const [c, v, f] = j, [gl, base] = TH_V[v], F = f ? TH_F[f] : '';
  let C = (first && TH_C1[c]) || TH_C[c];
  if (c === 'ㄹ' && prevF === 'ㄹ') C = 'ล';
  if ((c === 'ㅅ' || c === 'ㅆ') && (gl === 'ย' || v === 'ㅣ' || v === 'ㅟ')) C = 'ช';
  const lead = base === 'o' || base === 'ae' || base === 'e';   // 태국 글자에서 자음 앞에 쓰는 모음
  let head = C, mid = '';
  if (gl) { if (c === 'ㅇ') head = gl; else if (lead) mid = gl; else head = C + gl; }
  const L = { o: 'โ', ae: 'แ', e: 'เ' }[base];
  if (lead) return gl && c !== 'ㅇ' ? C + L + mid + F : L + head + F;
  if (base === 'a') return head + (F ? 'ั' + F : 'า');
  if (base === 'eo') return head + (F ? '็อ' + F : 'อ');
  if (base === 'u') return head + (F ? 'ุ' + F : 'ู');
  if (base === 'eu') return head + (F ? 'ึ' + F : 'ือ');
  if (base === 'i') return head + (F ? 'ิ' + F : 'ี');
  return head + 'ึย' + F;   // ㅢ
}
/* 발음(한글로 적은 것)을 음절별 태국 글자 배열로 바꾼다. 띄어쓰기 뒤는 낱말 첫머리로 본다. */
function thSyls(pron) {
  const out = []; let first = true, prevF = '';
  for (const ch of pron) {
    const j = hsplit(ch);
    if (!j) { first = true; prevF = ''; continue; }
    out.push(thSyl(ch, first, prevF)); first = false; prevF = j[2];
  }
  return out;
}
function thai(pron) { return thSyls(pron).join('-'); }

/* ===== 한글 과정 ===== */
/* items: [화면에 보이는 글자, 소리 낼 글자, 태국 글자 소리, 헷갈리는 소리 묶음]. jc·jv·jf는 이 과를 끝내면 읽을 수 있게 되는 첫소리·모음·받침. */
const HG = [
  { th: 'สระพื้นฐาน 1', ko: '모음 1', jv: 'ㅏㅓㅗㅜㅡㅣ', tip: 'สระพื้นฐาน 6 ตัว ตัว ㅇ ที่อยู่ข้างหน้าไม่มีเสียง เป็นแค่ที่วางสระ เช่น 아 = อา',
    items: [['ㅏ', '아', 'อา'], ['ㅓ', '어', 'ออ'], ['ㅗ', '오', 'โอ'], ['ㅜ', '우', 'อู'], ['ㅡ', '으', 'อือ'], ['ㅣ', '이', 'อี']] },
  { th: 'สระพื้นฐาน 2', ko: '모음 2', jv: 'ㅑㅕㅛㅠㅐㅔ', tip: 'เพิ่มขีดอีกหนึ่งขีด = เพิ่มเสียง ย ข้างหน้า เช่น ㅏ (อา) → ㅑ (ยา) ส่วน ㅐ กับ ㅔ ออกเสียงเกือบเหมือนกัน',
    items: [['ㅑ', '야', 'ยา'], ['ㅕ', '여', 'ยอ'], ['ㅛ', '요', 'โย'], ['ㅠ', '유', 'ยู'], ['ㅐ', '애', 'แอ', 'E'], ['ㅔ', '에', 'เอ', 'E']] },
  { th: 'พยัญชนะ 1', ko: '자음 1', jc: 'ㄱㄴㄷㄹㅁ', tip: 'พยัญชนะ 5 ตัวแรก ㄱ กับ ㄷ ถ้าอยู่ต้นคำเสียงจะคล้าย ค ท ถ้าอยู่กลางคำจะคล้าย ก ด',
    items: [['ㄱ', '가', 'ค / ก'], ['ㄴ', '나', 'น'], ['ㄷ', '다', 'ท / ด'], ['ㄹ', '라', 'ร / ล'], ['ㅁ', '마', 'ม']] },
  { th: 'พยัญชนะ 2', ko: '자음 2', jc: 'ㅂㅅㅇㅈㅎ', tip: 'ㅇ ถ้าอยู่หน้าสระจะไม่มีเสียง ส่วน ㅅ ออกเสียง ซ แต่ถ้าอยู่หน้าสระ ㅣ จะเป็น ช (시 = ชี)',
    items: [['ㅂ', '바', 'พ / บ'], ['ㅅ', '사', 'ซ'], ['ㅇ', '아', 'ไม่มีเสียง'], ['ㅈ', '자', 'ช / จ'], ['ㅎ', '하', 'ฮ']] },
  { th: 'ผสมคำ 1', ko: '글자 조합 1', tip: 'ภาษาเกาหลีเขียนพยัญชนะกับสระรวมกันเป็นหนึ่งช่อง สระตั้ง (ㅏ ㅓ ㅣ) อยู่ทางขวา สระนอน (ㅗ ㅜ ㅡ) อยู่ข้างล่าง ลองอ่านดูนะ',
    cons: 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅎ', vows: 'ㅏㅓㅗㅜㅡㅣ' },
  { th: 'พยัญชนะลมแรง', ko: '거센소리', jc: 'ㅋㅌㅍㅊ', tip: 'เพิ่มขีดอีกหนึ่งขีด = พ่นลมแรงขึ้น ㄱ→ㅋ ㄷ→ㅌ ㅂ→ㅍ ㅈ→ㅊ',
    items: [['ㅋ', '카', 'ค (ลมแรง)'], ['ㅌ', '타', 'ท (ลมแรง)'], ['ㅍ', '파', 'พ (ลมแรง)'], ['ㅊ', '차', 'ช (ลมแรง)']] },
  { th: 'พยัญชนะเสียงหนัก', ko: '된소리', jc: 'ㄲㄸㅃㅆㅉ', tip: 'เขียนซ้ำสองตัว = เสียงหนัก ไม่มีลม เหมือน ก ต ป จ ในภาษาไทย',
    items: [['ㄲ', '까', 'ก (เสียงหนัก)'], ['ㄸ', '따', 'ต'], ['ㅃ', '빠', 'ป'], ['ㅆ', '싸', 'ซ (เสียงหนัก)'], ['ㅉ', '짜', 'จ (เสียงหนัก)']] },
  { th: 'ผสมคำ 2', ko: '글자 조합 2', tip: 'อ่านพยัญชนะทุกตัวกับสระที่เรียนมาแล้ว',
    cons: CHO, vows: 'ㅏㅓㅗㅜㅡㅣㅑㅕㅛㅠㅐㅔ' },
  { th: 'สระผสม 1', ko: '복모음 1', jv: 'ㅘㅝㅚㅟㅢ', tip: 'สระผสม = สระสองตัวรวมกัน ㅗ+ㅏ = ㅘ (วา)  ㅜ+ㅓ = ㅝ (วอ)',
    items: [['ㅘ', '와', 'วา'], ['ㅝ', '워', 'วอ'], ['ㅚ', '외', 'เว', 'WE'], ['ㅟ', '위', 'วี'], ['ㅢ', '의', 'อึย']] },
  { th: 'สระผสม 2', ko: '복모음 2', jv: 'ㅒㅖㅙㅞ', tip: 'ㅙ ㅞ ㅚ ออกเสียงเกือบเหมือนกันหมด ไม่ต้องกังวล จำรูปร่างไว้ก็พอ',
    items: [['ㅒ', '얘', 'แย', 'YE'], ['ㅖ', '예', 'เย', 'YE'], ['ㅙ', '왜', 'แว', 'WE'], ['ㅞ', '웨', 'เว', 'WE']] },
  { th: 'ตัวสะกด 1', ko: '받침 1', jf: 'ㄴㅁㅇㄹ', tip: 'ตัวสะกด (받침) คือพยัญชนะที่อยู่ข้างล่างสุดของช่อง ㅇ เมื่อเป็นตัวสะกดออกเสียง ง',
    items: [['안', '안', 'อัน'], ['암', '암', 'อัม'], ['앙', '앙', 'อัง'], ['알', '알', 'อัล'], ['온', '온', 'โอน'], ['울', '울', 'อุล']] },
  { th: 'ตัวสะกด 2', ko: '받침 2', jf: 'ㄱㄷㅂㅅㅈㅊㅋㅌㅍㅎㄲㅆ', tip: 'ตัวสะกดมีเสียงแค่ 7 เสียง ㅅ ㅈ ㅊ ㅌ ㅎ เมื่อเป็นตัวสะกดจะออกเสียง ด ทั้งหมด',
    items: [['악', '악', 'อัก'], ['닫', '닫', 'ทัด'], ['밥', '밥', 'พับ'], ['옷', '옷', 'โอด'], ['낮', '낮', 'นัด'], ['꽃', '꽃', 'โกด']] },
  { th: 'อ่านคำ 1', ko: '단어 읽기 1', tip: 'อ่านคำจริงที่เรียนมาแล้ว ไม่มีคำอ่านภาษาไทยช่วยแล้วนะ', words: 0 },
  { th: 'อ่านคำ 2', ko: '단어 읽기 2', tip: 'อ่านคำจริงอีกรอบ ครั้งนี้คำยาวขึ้นนิดหน่อย', words: 1 }
];
function hgPool(i) {
  const L = HG[i];
  if (L.items) return L.items.map(a => ({ g: a[0], syl: a[1], label: a[2], key: a[3] || a[2] }));
  if (L.cons) {
    const seen = {}, out = [];
    while (out.length < 14) {
      const s = hjoin(L.cons[Math.floor(Math.random() * L.cons.length)], L.vows[Math.floor(Math.random() * L.vows.length)]);
      if (seen[s]) continue; seen[s] = 1;
      const lb = thSyl(s, true, '');
      out.push({ g: s, syl: s, label: lb, key: lb.replace(/แ/g, 'เ') });
    }
    return out;
  }
  // 단어 읽기: 적힌 대로 소리 나는 짧은 단어만 고른다.
  const ws = ORDER.map(id => WORDS[id]).filter(w => w.k === w.p && w.k.length >= 2 && w.k.length <= (L.words ? 4 : 2));
  return shuf(ws).slice(0, 14).map(w => ({ g: w.k, syl: w.k, label: thai(w.p), key: thai(w.p).replace(/แ/g, 'เ') }));
}
function learnedJamo() {
  const c = new Set(), v = new Set(), f = new Set();
  for (let i = 0; i < G.hg && i < HG.length; i++) { for (const x of HG[i].jc || '') c.add(x); for (const x of HG[i].jv || '') v.add(x); for (const x of HG[i].jf || '') f.add(x); }
  return { c, v, f };
}
function canRead() { return G.hg >= 5; }

/* ===== 단어 자료 ===== */
const WORDS = {}, ORDER = [], BUNDLES = []; let SENT = [];
let packN = 0, packBusy = false;
/* 단어 파일은 여섯 개다. 한꺼번에 받지 않고, 배운 단어가 모두 들어오고 안 배운 단어가 40개 넘게 남을 때까지만 차례로 받는다. */
async function loadWords() {
  if (!SENT.length) SENT = await (await fetch('words/sentences.json', { cache: 'no-cache' })).json();
  if (packBusy) return; packBusy = true;
  try {
    while (packN < PACKS && (!packN || newIds(40).length < 40 || Object.keys(G.w).some(id => !WORDS[id]))) {
      const d = await (await fetch('words/' + (packN + 1) + '.json', { cache: 'no-cache' })).json();
      d.bundles.forEach(b => { const bi = BUNDLES.length; BUNDLES.push(b); b.words.forEach(w => { w.b = bi; WORDS[w.id] = w; ORDER.push(w.id); }); });
      packN++;
    }
  } finally { packBusy = false; }
}
/* 한글을 음절마다 세우고 그 아래 태국 글자 발음을 단다. 이미 읽을 수 있는 음절의 표기는 가린다(단추로 다시 켠다). */
function wordHtml(w, small) {
  const ks = [...w.k].filter(ch => hsplit(ch) || ch === ' '), ps = thSyls(w.p || w.k), J = learnedJamo();
  const nk = ks.filter(ch => ch !== ' ').length;
  let h = '<div class="hw' + (small ? ' sm' : '') + (G.set.tr ? ' all' : '') + '">', i = 0;
  if (nk !== ps.length) return h + '<span class="sy"><b>' + esc(w.k) + '</b><i>' + esc(ps.join('-')) + '</i></span></div>';
  ks.forEach(ch => {
    if (ch === ' ') { h += '<span class="sy gap"></span>'; return; }
    const j = hsplit(ch), ok = J.c.has(j[0]) && J.v.has(j[1]) && (!j[2] || J.f.has(j[2]));
    h += '<span class="sy"><b>' + ch + '</b><i' + (ok ? ' class="hid"' : '') + '>' + ps[i++] + '</i></span>';
  });
  return h + '</div>';
}

/* ===== 소리: 폰 내장 한국어 읽어 주기 ===== */
let voice = null, voiceWarned = false;
function pickVoice() {
  if (!window.speechSynthesis) return;
  const vs = speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang));
  voice = vs.find(v => /premium|enhanced|고품질/i.test(v.name)) || vs.find(v => v.localService) || vs[0] || null;
}
function say(text, slow) {
  if (!window.speechSynthesis) return;
  try {
    if (!voice) pickVoice();
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();   // 아이폰은 끊자마자 말하면 소리가 안 날 때가 있다.
    const u = new SpeechSynthesisUtterance(text.replace(/[?,]/g, ' '));
    u.lang = 'ko-KR'; if (voice) u.voice = voice; u.rate = slow ? 0.55 : 0.9;
    u.onstart = () => dg('start'); u.onerror = e => dg('err:' + (e.error || ''));
    dg('try'); speechSynthesis.speak(u);
    if (!voice && !voiceWarned && speechSynthesis.getVoices().length) { voiceWarned = true; toast(T.noVoice, 7000); }
  } catch (e) { /* 소리가 안 나도 학습은 이어 간다 */ }
}
/* 소리가 실제로 났는지 백업에 같이 남긴다. 멀리 있는 폰의 소리 문제를 가려내는 데 쓴다. */
function dg(s) { try { G.dg = { env: INAPP ? 'inapp' : ALONE ? 'home' : 'browser', app: (UA.match(/Line|KAKAOTALK|FBAN|Instagram|CriOS|Android/) || [''])[0], os: (UA.match(/OS (\d+_\d+)/) || [])[1] || '', ko: speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)).length, say: s, ac: FX.state() }; } catch (e) { } }
function stopSay() { try { speechSynthesis.cancel(); } catch (e) { } }

/* ===== 효과음(Web Audio 합성)과 화면 연출 ===== */
const FX = (function () {
  let ac = null, out = null, nb = null, cv, cx, P = [], raf = 0;
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32, 2637.02, 3135.96];
  function A() {
    if (!G || !G.set.snd) return null;
    try {
      if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); const cp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = 0.8; out.connect(cp); cp.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function tone(f, t0, d, type, v, f2) { const a = A(); if (!a) return; const t = a.currentTime + t0, o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.03); }
  function noise(t0, d, v, fq) { const a = A(); if (!a) return; if (!nb) { nb = a.createBuffer(1, a.sampleRate, a.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const t = a.currentTime + t0, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = nb; f.type = 'highpass'; f.frequency.value = fq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4, d + 0.05); }
  function anim(el, c) { if (!el || RM) return; el.classList.remove('pop', 'shake'); void el.offsetWidth; el.classList.add(c); }
  function float(txt, cls) { const d = document.createElement('div'); d.className = 'ft ' + (cls || ''); d.textContent = txt; document.body.appendChild(d); setTimeout(() => d.remove(), 1100); }
  function confetti(n, cols) {
    if (RM) return; cols = cols || ['#a78bfa', '#ff6fb5', '#ffd166', '#5fe3a1', '#7c4dff', '#ffffff'];
    if (!cv) { cv = $('fxc'); cx = cv.getContext('2d'); }
    const dpr = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let i = 0; i < n; i++) P.push({ x: w / 2 + (Math.random() - 0.5) * 60, y: h * 0.38, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 5, r: Math.random() * 6 + 5, c: cols[i % cols.length], a: Math.random() * 6.3, va: (Math.random() - 0.5) * 0.4, l: 1 });
    if (!raf) raf = requestAnimationFrame(step);
    function step() { cx.clearRect(0, 0, w, h); P = P.filter(p => p.l > 0 && p.y < h + 30); P.forEach(p => { p.vy += 0.42; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.a += p.va; p.l -= 0.007; cx.save(); cx.globalAlpha = Math.min(1, p.l * 2); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore(); }); raf = P.length ? requestAnimationFrame(step) : 0; }
  }
  function fanfare() { [392, 392, 392].forEach((f, i) => tone(f, i * 0.13, 0.12, 'triangle', 0.25)); [523.25, 659.25, 783.99, 1046.5].forEach(f => tone(f, 0.42, 1.1, 'triangle', 0.16)); noise(0.42, 1.2, 0.12, 5500); }
  return {
    float, confetti, fanfare, state() { return ac ? ac.state : ''; },
    tap() { tone(520, 0, 0.045, 'sine', 0.14, 260); },
    right(c) {
      const i = Math.min(Math.max(c, 1) - 1, 11); tone(SC[i], 0, 0.14, 'triangle', 0.34); tone(SC[i + 2], 0.085, 0.38, 'triangle', 0.38);
      anim(document.querySelector('#stage .card'), 'pop');
      if (c >= 5 && c % 5 === 0) { float(c + ' COMBO!', 'combo'); confetti(70); } else if (c >= 2) float(c + ' COMBO');
    },
    wrong() { tone(310, 0, 0.16, 'square', 0.08, 150); tone(200, 0, 0.2, 'sine', 0.24, 100); anim(document.querySelector(dlgOn ? '#box' : '#stage .card'), 'shake'); },
    coins() { for (let i = 0; i < 12; i++) { const f = 1800 + Math.random() * 1600, t = i * 0.055; tone(f, t, 0.12, 'square', 0.05); tone(f * 1.5, t + 0.03, 0.18, 'sine', 0.09); } },
    done() { tone(523.25, 0, 0.12, 'triangle', 0.3); tone(659.25, 0.1, 0.12, 'triangle', 0.3); tone(783.99, 0.2, 0.3, 'triangle', 0.32); }
  };
})();

/* ===== 대화 상자와 축하 대기열 ===== */
let dlgOn = false; const CQ = [];
function openDlg(html, fn) { $('box').innerHTML = html; $('dlg').hidden = false; dlgOn = true; if (fn) fn(); }
function closeDlg() { $('dlg').hidden = true; dlgOn = false; lastAct = Date.now(); if (CQ.length) setTimeout(nextC, 300); }
function celebrate(fn) { CQ.push(fn); if (!dlgOn) nextC(); }
function nextC() { if (dlgOn) return; const f = CQ.shift(); if (f) f(); }
function okBtn(t) { return '<div class="row"><button class="btn p g" id="dOk">' + t + '</button></div>'; }
function toast(m, ms) { const d = document.createElement('div'); d.className = 'tst'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), ms || 2700); }
function goldDlg(title, g, sub) {
  celebrate(() => {
    openDlg(avHtml('dAv', 'jump') + '<h2 style="color:var(--gold);margin-top:4px"><span class="coin"></span> ' + title + '</h2><p style="font-size:22px;margin:4px 0"><b>+' + g + ' ' + T.gold + '</b></p><p class="sub">' + sub + '</p>' + okBtn('รับเลย!'), () => { $('dOk').onclick = closeDlg; avNow('dAv', 'face_happy'); });
    FX.coins(); FX.fanfare(); FX.confetti(140, ['#ffd166', '#fff3c4', '#ff6fb5', '#a78bfa']);
  });
}
function attendDone(lv) {
  if (lv === 1) goldDlg('เช็กชื่อสำเร็จ!', G_ATT, '🔥 ' + streakNow() + ' วันติดต่อกัน · เรียนต่อถึง 40 นาที ได้อีก ' + G_ATT2 + ' ' + T.gold);
  else goldDlg('เรียนครบ 40 นาที!', G_ATT2, 'ขยันมาก วันนี้เก่งที่สุดเลย');
  save(); sync(true);
}
function checkBonus() {
  if (CHECK) return;
  const nw = bonuses().filter(b => !G.bs[b.id]); if (!nw.length) return;
  nw.forEach(b => { G.bs[b.id] = 1; goldDlg(b.id[0] === 'w' ? 'โบนัสประจำสัปดาห์!' : 'เช็กชื่อครบทั้งเดือน!', b.g, b.id[0] === 'w' ? 'สัปดาห์ที่แล้วเช็กชื่อ 6 วันขึ้นไป' : 'ไม่ขาดเรียนเลยสักวัน สุดยอด!'); });
  save(); sync(true);
}

/* ===== 공부 시간: 활동 중이고, 화면이 보이고, 마지막 조작 뒤 2분 안일 때만 센다 ===== */
let inAct = false, tab = 'Learn', lastAct = Date.now(), lastTick = Date.now();
function studying() { return !CHECK && inAct && tab === 'Learn' && !!G.nick && !dlgOn; }
function accrue(dt) { const d = day(), b = d.s; d.s += dt; if (b < ATT && d.s >= ATT) attendDone(1); if (b < ATT2 && d.s >= ATT2) attendDone(2); }
function tick() {
  const t = Date.now(), dt = Math.min((t - lastTick) / 1000, 5); lastTick = t;
  if (dt > 0 && document.visibilityState === 'visible' && t - lastAct <= 120000 && studying()) accrue(dt);
  checkBonus(); fzCheck(); hud();
}
function hud() {
  const d = G.days[todayK()], s = d ? d.s : 0, st = streakNow();
  $('hNick').textContent = G.nick; $('hStreak').textContent = st ? '🔥 ' + st : ''; $('hGold').textContent = goldNow();
  $('hTd').style.width = Math.min(s / ATT2, 1) * 100 + '%';
  $('hToday').innerHTML = (s >= ATT ? '✔ ' : '') + '<b>' + Math.floor(s / 60) + '</b> / ' + (s < ATT ? 20 : 40) + ' ' + T.min;
}

/* ===== 활동 공통 ===== */
function actHead(done, total) { return '<div class="ah"><button class="ib" id="ax" aria-label="ออก">✕</button><div class="bar"><i style="width:' + (total ? done / total * 100 : 0) + '%"></i></div><span class="cnt">' + done + ' / ' + total + '</span></div>'; }
function enterAct() { inAct = true; document.body.classList.add('act'); lastAct = Date.now(); window.scrollTo(0, 0); }
function exitAct() { inAct = false; document.body.classList.remove('act'); stopSay(); releaseMic(); stopSR(); applyPendingHistory(); save(); sync(false); home(); }
function bindCommon() {
  const b = $('ax'); if (b) b.onclick = exitAct;
  const t = $('trb'); if (t) t.onclick = () => { G.set.tr = !G.set.tr; save(); document.querySelectorAll('.hw').forEach(e => e.classList.toggle('all', G.set.tr)); };
}
function runCards(cards, done) {
  let i = 0;
  (function show() {
    if (i >= cards.length) return done();
    const c = cards[i];
    stage.innerHTML = actHead(i, cards.length) + '<div class="card">' + c.html + '<div class="row"><button class="btn p g" id="nx">' + T.next + '</button></div></div>';
    bindCommon(); if (c.bind) c.bind();
    $('nx').onclick = () => { i++; show(); };
  })();
}
/* 고르기 문제. 틀리면 맞힐 때까지 다시 고르고, 틀린 문제는 뒤에 한 번 더 나온다. 첫 시도에 맞힌 것만 점수다.
   o.exam이면 시험 방식이다: 한 번만 고르고, 틀리면 정답만 보여 준 뒤 넘어간다. */
function runQuiz(o) {
  const queue = o.items.slice(), re = {}; let total = queue.length, n = 0, score = 0, combo = 0, best = 0;
  (function next() {
    if (!queue.length) return o.done({ score, total, best });
    const it = queue.shift(), q = o.build(it), key = o.key(it); let tries = 0, fin = false;
    stage.innerHTML = actHead(n, total) + '<div class="card"><p class="qt">' + q.title + '</p>' + q.top + '<div class="opts' + (q.two ? ' two' : '') + '" id="o"></div><div class="fb" id="fb"></div></div>';
    bindCommon(); if (q.bind) q.bind();
    const btns = q.opts.map(op => {
      const b = document.createElement('button'); b.className = 'opt' + (op.cls ? ' ' + op.cls : ''); b.innerHTML = op.html; $('o').appendChild(b);
      b.onclick = () => {
        if (fin || b.disabled) return;
        if (!op.ok) {
          tries++; combo = 0; b.classList.add('bad'); b.disabled = true; FX.wrong();
          if (op.tap) op.tap();
          if (o.exam) { fin = true; n++; btns[q.opts.findIndex(x => x.ok)].classList.add('ok'); return setTimeout(next, 1300); }
          if (o.sudden) { fin = true; btns[q.opts.findIndex(x => x.ok)].classList.add('ok'); return setTimeout(() => o.done({ score, total: n, best }), 1400); }
          $('fb').innerHTML = '<span class="no">' + T.again + '</span>'; return;
        }
        fin = true; b.classList.add('ok'); n++;
        const first = tries === 0, rep = !!re[key];
        if (first) { score++; combo++; if (combo > best) best = combo; }
        FX.right(first ? combo : 0);
        if (o.answer) o.answer(it, first, rep);
        if (!first && !o.sudden && (re[key] || 0) < 2) { re[key] = (re[key] || 0) + 1; queue.push(it); total++; }
        if (q.onRight) q.onRight();
        let gone = false; const go = () => { if (gone) return; gone = true; next(); };
        $('fb').innerHTML = (first ? '<span class="good">' + T.right + '</span>' : '') + (q.after || '') + '<div class="row"><button class="btn p g" id="nq">' + T.next + '</button></div>';
        $('nq').onclick = go;
        if (first) setTimeout(go, q.hold || 1200);
      };
      return b;
    });
  })();
}

/* ===== 한글 과 ===== */
function hgQ(it, all) {
  const x = it.x, seenG = { [x.g]: 1 }, seenK = { [x.key]: 1 }, ds = [];
  for (const y of shuf(all)) { if (seenG[y.g] || seenK[y.key]) continue; seenG[y.g] = 1; seenK[y.key] = 1; ds.push(y); if (ds.length === 3) break; }
  const opts = shuf(ds.concat([x]));
  if (it.type === 'A') return {
    title: T.hgA, two: true, top: '<div class="row" style="margin-top:0"><button class="btn pk" id="rp">🔊 ' + T.listen + '</button><button class="btn" id="rs">🐢</button></div>',
    bind() { $('rp').onclick = () => say(x.syl); $('rs').onclick = () => say(x.syl, true); say(x.syl); },
    opts: opts.map(y => ({ html: esc(y.g), cls: 'hg', ok: y === x, tap: () => say(y.syl) })), after: '<b>' + esc(x.g) + '</b> = ' + esc(x.label)
  };
  return {
    title: T.hgB, two: true, top: '<div class="glyph">' + esc(x.g) + '</div>',
    opts: opts.map(y => ({ html: esc(y.label), ok: y === x })), onRight: () => say(x.syl), after: '<b>' + esc(x.g) + '</b> = ' + esc(x.label)
  };
}
function hangulLesson(i, done) {
  const L = HG[i], pool = hgPool(i), old = [];
  for (let j = 0; j < i; j++) hgPool(j).forEach(x => old.push(x));
  const cards = [{ html: '<p class="qt">ฮันกึล บทที่ ' + (i + 1) + ' / ' + HG.length + '</p><div class="emo">🔤</div><h2>' + L.th + '</h2><p class="ko">' + L.ko + '</p><div class="tip">' + L.tip + '</div>' }];
  (L.items ? pool : pool.slice(0, 5)).forEach(x => cards.push({
    html: '<div class="glyph">' + esc(x.g) + '</div><div class="th">' + esc(x.label) + '</div><div class="row"><button class="btn pk" id="rp">🔊 ' + esc(x.syl) + '</button><button class="btn" id="rs">🐢</button></div>',
    bind() { $('rp').onclick = () => say(x.syl); $('rs').onclick = () => say(x.syl, true); say(x.syl); }
  }));
  runCards(cards, () => {
    const items = [];
    pool.forEach(x => { if (L.items) { items.push({ x, type: 'A' }); items.push({ x, type: 'B' }); } else items.push({ x, type: Math.random() < 0.5 ? 'A' : 'B' }); });
    shuf(old).slice(0, 6).forEach(x => items.push({ x, type: Math.random() < 0.5 ? 'A' : 'B' }));
    runQuiz({ items: shuf(items), key: it => it.x.g + it.type, build: it => hgQ(it, pool.concat(shuf(old))), done });
  });
}
function hangulReview(done) {
  const all = []; for (let j = 0; j < G.hg; j++) hgPool(j).forEach(x => all.push(x));
  runQuiz({ items: shuf(all).slice(0, 15).map(x => ({ x, type: Math.random() < 0.5 ? 'A' : 'B' })), key: it => it.x.g + it.type, build: it => hgQ(it, all), done });
}

/* ===== 단어 문제 ===== */
function distract(w, pool) {
  const out = [], seenK = { [w.k]: 1 }, seenT = { [w.t]: 1 };
  const cand = shuf(pool).sort((a, b) => (b.pos === w.pos) - (a.pos === w.pos));
  for (const x of cand) { if (seenK[x.k] || seenT[x.t]) continue; seenK[x.k] = 1; seenT[x.t] = 1; out.push(x); if (out.length === 3) break; }
  return out;
}
function learnedWords() { return Object.keys(G.w).map(id => WORDS[id]).filter(Boolean); }
function ansHtml(w) { return '<div>' + (w.e || '') + ' <b>' + esc(w.k) + '</b> = ' + esc(w.t) + '</div>'; }
function listenBtns() { return '<div class="row" style="margin-top:0"><button class="btn pk" id="rp">🔊 ' + T.listen + '</button><button class="btn" id="rs">🐢</button><button class="btn" id="trb">ก</button></div>'; }
function bindListen(w) { $('rp').onclick = () => say(w.k); $('rs').onclick = () => say(w.k, true); say(w.k); }
/* mode 'listen': 소리를 듣고 태국어 뜻을 고른다. 'read': 태국어 뜻을 보고 한글 단어를 고른다. known은 한글 보기로 낼 수 있는 단어들. */
function wordQ(w, mode, known) {
  if (mode === 'read') {
    const ds = distract(w, known);
    if (ds.length === 3) return {
      title: T.qRead, two: true, top: '<div class="emo">' + (w.e || '') + '</div><div class="th">' + esc(w.t) + '</div>',
      opts: shuf(ds.concat([w])).map(x => ({ html: esc(x.k), cls: 'hg', ok: x === w, tap: () => say(x.k) })), onRight: () => say(w.k), after: ansHtml(w)
    };
  }
  const ds = distract(w, BUNDLES[w.b].words.concat(learnedWords()));
  return {
    title: T.qListen, top: listenBtns() + wordHtml(w), bind: () => bindListen(w),
    opts: shuf(ds.concat([w])).map(x => ({ html: esc(x.t), ok: x === w })), after: ansHtml(w)
  };
}
function grade(id, first) {
  const r = G.w[id] || [0, 0, 0];
  if (first) r[0] = Math.min(r[0] + 1, 7); else { r[0] = 1; r[2]++; }
  r[1] = todayN() + IV[r[0]]; G.w[id] = r;
}
function dueIds() { const t = todayN(); return Object.keys(G.w).filter(id => WORDS[id] && G.w[id][1] <= t).sort((a, b) => G.w[a][1] - G.w[b][1]); }
function newIds(n) { return ORDER.filter(id => !G.w[id]).slice(0, n); }

/* ===== 하루 코스의 네 단계. 각 단계는 끝나면 done(건너뜀 여부)을 부른다. ===== */
function stepHangul(done) { hangulLesson(G.hg, () => { G.hg++; save(); done(false); }); }
function stepReview(done) {
  const ws = dueIds().slice(0, 50).map(id => WORDS[id]); if (!ws.length) return done(true);
  const known = learnedWords();
  runQuiz({
    items: shuf(ws), key: w => w.id,
    build: w => wordQ(w, canRead() && G.w[w.id][0] >= 2 && Math.random() < 0.35 ? 'read' : 'listen', known),
    answer(w, first, rep) { const d = day(); d.rv++; if (first) d.ok++; if (!rep) grade(w.id, first); save(); },
    done: () => done(false)
  });
}
function wordCard(w) {
  return {
    html: '<p class="qt">' + T.newWord + ' · ' + esc(BUNDLES[w.b].th) + '</p><div class="emo">' + (w.e || '') + '</div>' + wordHtml(w) + listenBtns() + '<div class="th">' + esc(w.t) + '</div>' + (w.d ? '<p class="thd">' + esc(w.d) + '</p>' : '') + '<button class="link" id="rpt">' + T.report + '</button>',
    bind() { bindListen(w); $('rpt').onclick = () => { G.rq.push({ id: w.id, k: w.k, t: w.t }); save(); sync(true); toast(T.reported); $('rpt').hidden = true; }; }
  };
}
function stepNew(done, count) {
  const ws = newIds(count || G.set.nw).map(id => WORDS[id]); if (!ws.length) return done(true);
  const chunks = []; for (let i = 0; i < ws.length; i += 5) chunks.push(ws.slice(i, i + 5));
  let ci = 0;
  (function chunk() {
    if (ci >= chunks.length) return final();
    const c = chunks[ci++];
    runCards(c.map(wordCard), () => runQuiz({ items: shuf(c), key: w => w.id, build: w => wordQ(w, 'listen'), done: chunk }));
  })();
  function final() {
    runQuiz({
      items: shuf(ws), key: w => w.id, build: w => wordQ(w, canRead() && Math.random() < 0.4 ? 'read' : 'listen', ws),
      done() {
        const d = day();
        ws.forEach(w => { if (!G.w[w.id]) { G.w[w.id] = [1, todayN() + 1, 0]; d.nw++; } });
        G.ln = { k: todayK(), ids: ws.map(w => w.id) }; save(); loadWords().catch(() => { }); done(false);
      }
    });
  }
}

/* ===== 말하기: 듣기 → 따라 말하며 녹음 → 내 소리와 본보기 소리 번갈아 듣기 ===== */
let rec = null, stream = null, micOK = true;
/* 음성 인식(브라우저 내장)은 덤이다. 되는 폰에서만 단추가 보이고, 한 번이라도 막히면 그 뒤로는 숨긴다. */
let sr = null, srOK = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
function stopSR() { try { if (sr) sr.abort(); } catch (e) { } sr = null; }
function plain(s) { return String(s).replace(/[\s.,?!~·]/g, ''); }
function releaseMic() { try { if (rec && rec.state === 'recording') rec.stop(); } catch (e) { } if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
async function micStart(maxMs, onStop) {
  stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks = []; rec = new MediaRecorder(stream);
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  // 녹음이 끝나면 마이크를 바로 놓는다. 아이폰은 마이크를 잡고 있는 동안 스피커 소리가 작아진다.
  rec.onstop = () => { const blob = new Blob(chunks, { type: rec.mimeType || 'audio/mp4' }); releaseMic(); onStop(URL.createObjectURL(blob)); };
  rec.start();
  setTimeout(() => { try { if (rec && rec.state === 'recording') rec.stop(); } catch (e) { } }, maxMs);
}
function speakItems() {
  const ids = G.ln.k === todayK() && G.ln.ids.length ? G.ln.ids : shuf(Object.keys(G.w)), items = [];
  shuf(ids).slice(0, 5).forEach(id => { if (WORDS[id]) items.push(WORDS[id]); });
  for (let i = 0; i < 3; i++) items.push(Object.assign({ sent: true }, SENT[(G.sn + i) % SENT.length]));
  if (G.sn > 0) shuf(SENT.slice(0, Math.min(G.sn, SENT.length))).slice(0, 2).forEach(s => items.push(Object.assign({ sent: true }, s)));
  return items;
}
function stepSpeak(done) {
  const items = speakItems(); let i = 0;
  (function show() {
    if (i >= items.length) { releaseMic(); G.sn = (G.sn + 3) % SENT.length; save(); return done(false); }
    const it = items[i]; let mine = null, on = false, counted = false, listening = false;
    stage.innerHTML = actHead(i, items.length) + '<div class="card"><p class="qt">' + T.speakQ + '</p>' + (it.e ? '<div class="emo">' + it.e + '</div>' : '') + wordHtml(it, it.sent)
      + '<div class="th" style="font-size:20px">' + esc(it.t) + '</div><div class="row"><button class="btn pk" id="rp">🔊 ' + T.model + '</button><button class="btn" id="rs">🐢</button><button class="btn" id="trb">ก</button></div>'
      + '<button class="mic" id="mic" aria-label="ไมค์">🎙</button><p class="sub" id="mst">' + (micOK ? T.micHint : T.noMic) + '</p>' + (srOK ? '<button class="btn" id="srb">' + T.srBtn + '</button><p class="sub" id="srt"></p>' : '') + '<div class="row" id="aft"></div><button class="link" id="sk">' + T.skip + '</button></div>';
    bindCommon();
    const model = slow => say(it.k, slow);
    $('rp').onclick = () => model(false); $('rs').onclick = () => model(true); model(false);
    const nextItem = () => { stopSay(); stopSR(); i++; show(); };
    const count = () => { if (!counted) { counted = true; day().sp++; save(); } };
    $('sk').onclick = nextItem;
    function after() {
      count();
      $('aft').innerHTML = (mine ? '<button class="btn" id="pm">▶ ' + T.mine + '</button>' : '') + '<button class="btn p g" id="ok">✓ ' + T.next + '</button>';
      if (mine) $('pm').onclick = () => { stopSay(); new Audio(mine).play().catch(() => { }); };
      $('ok').onclick = nextItem; $('sk').hidden = true;
    }
    const srb = $('srb'), srt = $('srt');
    if (srb) srb.onclick = () => {
      if (listening) return stopSR();
      if (on) return;
      stopSay(); stopSR();
      let got = false;
      try {
        const r = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        r.lang = 'ko-KR'; r.interimResults = false; r.maxAlternatives = 5;
        r.onresult = e => {
          got = true; if (!srb.isConnected) return;
          // 숫자 단어는 인식기가 '일'을 '1'로 적어 주기도 해서 뜻(숫자)과 같아도 맞은 것으로 본다.
          const alts = Array.from(e.results[0], a => a.transcript), hit = alts.some(a => plain(a) === plain(it.k) || plain(a) === it.t);
          srt.innerHTML = hit ? '<span class="good">✓ ' + T.srOk + '</span>' : T.srGot + ' “<b>' + esc(alts[0]) + '</b>”';
          if (hit) FX.right(0);
          after();
        };
        r.onerror = e => { if (e.error === 'no-speech' || e.error === 'aborted') return; got = true; srOK = false; if (srb.isConnected) { srb.hidden = true; srt.textContent = T.srOff; } };
        r.onend = () => { if (sr === r) sr = null; listening = false; if (!srb.isConnected) return; srb.textContent = T.srBtn; if (!got) srt.textContent = T.srNone; };
        sr = r; r.start(); listening = true; srb.textContent = '⏹ ' + T.srOn; srt.textContent = '';
      } catch (e) { srOK = false; srb.hidden = true; }
    };
    $('mic').hidden = !micOK;
    if (!micOK) { $('aft').innerHTML = '<button class="btn p g" id="ok">✓ ' + T.next + '</button>'; $('ok').onclick = () => { count(); nextItem(); }; return; }
    $('mic').onclick = () => {
      if (on) { try { rec.stop(); } catch (e) { } return; }
      stopSay(); stopSR(); on = true; $('mic').classList.add('on'); $('mst').textContent = T.recOn;
      micStart(it.sent ? 9000 : 5000, url => {
        on = false; mine = url; if (!$('mic')) return;
        $('mic').classList.remove('on'); $('mst').textContent = T.recDone;
        new Audio(url).play().catch(() => { }); after();
      }).catch(() => { on = false; micOK = false; show(); });
    };
  })();
}

/* ===== 하루 코스 ===== */
function steps() { return (G.hg < HG.length || day().c.h ? ['h'] : []).concat(['r', 'n', 's']); }
function nextStep() { const c = day().c; return steps().find(s => !c[s]); }
function startCourse() {
  const s = nextStep(); if (!s) return home();
  enterAct();
  ({ h: stepHangul, r: stepReview, n: stepNew, s: stepSpeak })[s](skipped => {
    day().c[s] = 1; save();
    if (skipped) return startCourse();
    stepDone(s);
  });
}
function stepDone(s) {
  FX.done(); sync(false);
  const nx = nextStep();
  if (!nx) {
    stage.innerHTML = '<div class="card">' + avHtml('eAv', 'jump') + '<h2>🏆 ' + T.allDone + '</h2><p class="sub">오늘 수업 끝!</p><div class="row"><button class="btn p g" id="go">' + T.toHome + '</button></div></div>';
    FX.fanfare(); FX.confetti(160); $('go').onclick = exitAct; avNow('eAv', 'face_star'); return;
  }
  stage.innerHTML = '<div class="card">' + avHtml('eAv', 'jump') + '<h2>' + T.stepDone + '</h2><p class="sub">' + STEP[s][1] + ' ✔</p><p>' + T.nextIs + ' ' + STEP[nx][0] + ' <b>' + STEP[nx][1] + '</b></p><div class="row"><button class="btn p g" id="go">' + T.cont + '</button></div><button class="link" id="hm">' + T.toHome + '</button></div>';
  $('go').onclick = startCourse; $('hm').onclick = exitAct; avNow('eAv', 'face_happy');
}

/* ===== 자유 놀이 ===== */
function freePlay(fn) { enterAct(); fn(() => { const d = day(); d.fp = (d.fp || 0) + 1; save(); sync(false); exitAct(); }); }
function playMatch(done) {
  const pick = [], seenK = {}, seenT = {};
  for (const w of shuf(learnedWords())) { if (seenK[w.k] || seenT[w.t]) continue; seenK[w.k] = 1; seenT[w.t] = 1; pick.push(w); if (pick.length === 6) break; }
  const L = shuf(pick), R = shuf(pick), t0 = Date.now(); let selL = null, selR = null, got = 0;
  let h = actHead(0, 6) + '<div class="card"><p class="qt">' + T.matchQ + '</p><div class="match">';
  for (let i = 0; i < 6; i++) h += '<button class="opt hg" data-s="L" data-i="' + i + '">' + esc(L[i].k) + '</button><button class="opt" data-s="R" data-i="' + i + '">' + esc(R[i].t) + '</button>';
  stage.innerHTML = h + '</div></div>'; bindCommon();
  stage.querySelectorAll('.match .opt').forEach(b => {
    b.onclick = () => {
      const left = b.dataset.s === 'L', w = (left ? L : R)[+b.dataset.i];
      if (left) { say(w.k); if (selL) selL.b.classList.remove('sel'); selL = { w, b }; } else { if (selR) selR.b.classList.remove('sel'); selR = { w, b }; }
      b.classList.add('sel');
      if (!selL || !selR) return;
      const a = selL, c = selR; selL = selR = null;
      if (a.w === c.w) {
        got++; FX.right(got); [a.b, c.b].forEach(x => { x.classList.remove('sel'); x.classList.add('ok'); setTimeout(() => x.classList.add('gone'), 350); });
        stage.querySelector('.ah .bar i').style.width = got / 6 * 100 + '%'; stage.querySelector('.ah .cnt').textContent = got + ' / 6';
        if (got === 6) setTimeout(() => {
          const sec = (Date.now() - t0) / 1000, bestOld = G.best.match, isBest = !bestOld || sec < bestOld; if (isBest) G.best.match = sec;
          result('🧩', sec.toFixed(1) + ' วินาที', (isBest ? 'สถิติใหม่! ' : 'สถิติดีที่สุด ' + bestOld.toFixed(1) + ' วินาที'), () => playMatch(done), done);
        }, 500);
      } else { FX.wrong(); [a.b, c.b].forEach(x => x.classList.remove('sel')); }
    };
  });
}
function playCombo(done) {
  const known = learnedWords();
  runQuiz({
    items: shuf(known).slice(0, 100), key: w => w.id, sudden: true, build: w => wordQ(w, canRead() && Math.random() < 0.3 ? 'read' : 'listen', known),
    done(st) { const old = G.best.combo || 0, isBest = st.score > old; if (isBest) G.best.combo = st.score; result('🔥', st.score + ' COMBO', isBest ? 'สถิติใหม่!' : 'สถิติดีที่สุด ' + old, () => playCombo(done), done); }
  });
}
function result(emo, big, sub, again, done) {
  save();
  stage.innerHTML = '<div class="card"><div class="emo">' + emo + '</div><h2>' + big + '</h2><p class="sub">' + sub + '</p><div class="row"><button class="btn g" id="hm">' + T.toHome + '</button><button class="btn p g" id="ag">อีกรอบ</button></div></div>';
  FX.done(); $('ag').onclick = again; $('hm').onclick = done;
}

/* ===== 첫 화면 ===== */
function home() {
  if (!ORDER.length) { stage.innerHTML = '<div class="card"><p>กำลังโหลด…</p></div>'; return; }
  const d = day(), st = steps(), nx = nextStep(), ln = learnedN(), left = dayNum(GOAL_DATE) - todayN(), due = dueIds().length, nw = newIds(G.set.nw).length;
  const info = { h: G.hg < HG.length ? 'บทที่ ' + (G.hg + 1) + ' · ' + HG[G.hg].th : 'จบแล้ว', r: due + ' ' + T.words, n: nw + ' ' + T.words, s: 'คำ + ประโยค' };
  let h = '<div class="hero"><button class="avbox" id="hAv" aria-label="อวาตาร์">' + avHtml('homeAv') + '</button><div class="hinfo"><div class="num">' + (left > 0 ? 'D-' + left : 'D-DAY') + '<small>ถึงวันไปเกาหลี 🇰🇷</small></div><div class="sub">คำที่เรียนแล้ว<br><b style="color:var(--ink);font-size:18px">' + ln + '</b> / ' + GOAL_WORDS.toLocaleString() + '</div><div class="pbar"><i style="width:' + Math.min(ln / GOAL_WORDS, 1) * 100 + '%"></i></div>' + (left > 0 && ln < GOAL_WORDS ? '<div class="ko">วันละ ' + Math.ceil((GOAL_WORDS - ln) / left) + ' คำ ถึงเป้า</div>' : '') + '<button class="btn sm" id="hShop">🛍️ แต่งตัว<small>꾸미기</small></button></div></div>';
  h += '<div class="panel"><b>บทเรียนวันนี้</b> <span class="ko">오늘의 수업</span><div class="steps">';
  st.forEach(s => { h += '<div class="step' + (d.c[s] ? ' done' : s === nx ? ' now' : '') + '"><span class="e">' + STEP[s][0] + '</span><span class="t">' + STEP[s][1] + ' <span class="ko">' + STEP[s][2] + '</span><small>' + info[s] + '</small></span><span class="c">' + (d.c[s] ? '✔' : '○') + '</span></div>'; });
  h += '</div>' + (nx ? '<button class="btn p big" id="go">' + (Object.keys(d.c).length ? T.cont : 'เริ่มเรียนวันนี้') + '<small>오늘 시작</small></button>' : '<p class="sub" style="text-align:center">' + T.allDone + ' 🎉</p>') + '</div>';
  const qs = quests(), qd = qs.filter(q => q.n >= q.m).length, tk = todayK();
  h += '<div class="panel"><b>ภารกิจวันนี้</b> <span class="ko">오늘의 과제</span><div class="steps">'
    + qs.map(q => '<div class="step' + (q.n >= q.m ? ' done' : '') + '"><span class="e">' + q.e + '</span><span class="t">' + q.t + ' <span class="ko">' + q.ko + '</span>' + (q.m > 1 ? '<small>' + q.n + ' / ' + q.m + '</small>' : '') + '</span><span class="c">' + (q.n >= q.m ? '✔' : '○') + '</span></div>').join('') + '</div>'
    + (G.ch[tk] != null ? '<p class="sub" style="text-align:center">🎁 เปิดหีบแล้ว +' + G.ch[tk] + ' ' + T.gold + '</p>'
      : '<button class="btn chest' + (qd === 3 ? ' p rdy' : '') + '" id="chest"' + (qd === 3 ? '' : ' disabled') + '>🎁 ' + (qd === 3 ? 'เปิดหีบสมบัติ!' : 'หีบสมบัติ ' + qd + ' / 3') + '<small>보물 상자</small></button>') + '</div>';
  const gt = nextGate();
  if (gt) {
    const rdy = ln >= gt[0], tried = G.gtTry === tk;
    h += '<div class="panel"><div class="hrow"><span style="font-size:30px">🚪</span><div style="flex:1"><b>ด่าน ' + gt[0].toLocaleString() + ' คำ</b> <span class="ko">관문 시험</span><div class="sub" style="margin:0">รางวัล ' + gt[1].toLocaleString() + ' บาท · ' + (rdy ? (tried ? 'พรุ่งนี้สอบใหม่ได้' : 'พร้อมสอบแล้ว!') : 'อีก ' + (gt[0] - ln) + ' ' + T.words) + '</div></div>'
      + (rdy && !tried ? '<button class="btn p" id="gGo">สอบเลย</button>' : '') + '</div>' + (rdy ? '' : '<div class="pbar"><i style="width:' + ln / gt[0] * 100 + '%"></i></div>') + '</div>';
  }
  h += '<div class="grid2">'
    + '<button class="tile" id="fMatch"' + (ln < 6 ? ' disabled' : '') + '><span class="e">🧩</span>จับคู่<small>짝 맞추기</small></button>'
    + '<button class="tile" id="fCombo"' + (ln < 8 ? ' disabled' : '') + '><span class="e">🔥</span>คอมโบ<small>연속 정답</small></button>'
    + '<button class="tile" id="fMore"' + (nx || !newIds(1).length ? ' disabled' : '') + '><span class="e">✨</span>คำใหม่เพิ่ม +5<small>새 단어 더</small></button>'
    + (G.hg < HG.length ? '<button class="tile" id="fHg"' + (!d.c.h ? ' disabled' : '') + '><span class="e">🔤</span>ฮันกึลบทถัดไป<small>한글 다음 과</small></button>'
      : '<button class="tile" id="fHr"><span class="e">🔤</span>ทบทวนฮันกึล<small>한글 복습</small></button>')
    + '</div>';
  stage.innerHTML = h;
  AV.draw($('homeAv'), G.eq); $('hShop').onclick = () => setTab('Shop');
  $('hAv').onclick = () => { const c = $('homeAv'); c.classList.remove('jump'); void c.offsetWidth; c.classList.add('jump'); AV.draw(c, G.eq, { face: 'face_happy' }); setTimeout(() => { if (c.isConnected) AV.draw(c, G.eq); }, 900); };
  if (nx) $('go').onclick = startCourse;
  if ($('chest')) $('chest').onclick = openChest; if ($('gGo')) $('gGo').onclick = gateIntro;
  $('fMatch').onclick = () => freePlay(playMatch); $('fCombo').onclick = () => freePlay(playCombo);
  $('fMore').onclick = () => freePlay(done => stepNew(done, 5));
  if ($('fHg')) $('fHg').onclick = () => freePlay(done => hangulLesson(G.hg, () => { G.hg++; save(); done(); }));
  if ($('fHr')) $('fHr').onclick = () => freePlay(hangulReview);
}

/* ===== 오늘의 과제와 보물 상자 ===== */
/* 과제 셋: 오늘 수업 끝내기, 복습 10문제(그날 복습할 것이 적으면 있는 만큼), 자유 놀이 한 판. 셋을 다 하면 보물 상자가 열린다. */
function quests() {
  const d = day();
  if (d.dq == null) d.dq = Math.min(10, d.rv + dueIds().length);
  return [
    { e: '📚', t: 'เรียนบทเรียนวันนี้ให้จบ', ko: '오늘 수업 끝내기', n: nextStep() ? 0 : 1, m: 1 },
    { e: '🔁', t: d.dq ? 'ทบทวน ' + d.dq + ' ข้อ' : 'วันนี้ไม่มีคำให้ทบทวน', ko: '복습', n: Math.min(d.rv, d.dq), m: d.dq },
    { e: '🎮', t: 'เล่นเกมหรือเรียนเพิ่ม 1 รอบ', ko: '자유 놀이 1판', n: Math.min(d.fp || 0, 1), m: 1 }
  ];
}
function openChest() {
  const k = todayK(); if (G.ch[k] != null || quests().some(q => q.n < q.m)) return;
  const g = CHEST[Math.floor(Math.random() * CHEST.length)]; G.ch[k] = g; save(); sync(true);
  celebrate(() => {
    openDlg('<div class="emo jump">🎁</div><h2 style="color:var(--gold)">หีบสมบัติ!</h2><p style="font-size:26px;margin:4px 0"><b>+' + g + ' ' + T.gold + '</b></p><p class="sub">ทำภารกิจครบ 3 อย่าง เก่งมาก</p>' + okBtn('รับเลย!'), () => { $('dOk').onclick = () => { closeDlg(); hud(); if (!inAct) home(); }; });
    FX.coins(); FX.fanfare(); FX.confetti(140, ['#ffd166', '#fff3c4', '#ff6fb5', '#a78bfa']);
  });
}

/* ===== 관문 시험: 배운 단어에서 50개, 소리만 듣고 뜻 고르기, 40개 이상이면 통과. 하루 한 번. ===== */
function nextGate() { return GATES.find(g => !G.gt[g[0]]); }
function gateIntro() {
  const g = nextGate(); if (!g || learnedN() < g[0] || G.gtTry === todayK()) return;
  openDlg('<div class="emo">🚪</div><h2>ด่าน ' + g[0].toLocaleString() + ' คำ</h2><p class="sub">관문 시험</p><p>ฟังเสียงแล้วเลือกความหมาย ' + EXAM_N + ' ข้อ<br>ถูก <b>' + EXAM_PASS + '</b> ข้อขึ้นไป = ผ่าน<br>รางวัล <b style="color:var(--gold)">' + g[1].toLocaleString() + ' บาท</b></p><p class="hint">สอบได้วันละ 1 ครั้ง ไม่มีตัวอักษรให้ดู แก้คำตอบไม่ได้ และถ้าออกกลางคันก็นับว่าสอบแล้ว</p><div class="row"><button class="btn g" id="dNo">ไว้ก่อน</button><button class="btn p g" id="dOk">เริ่มสอบ</button></div>',
    () => { $('dNo').onclick = closeDlg; $('dOk').onclick = () => { closeDlg(); gateExam(g); }; });
}
function gateExam(g) {
  const pool = learnedWords(); G.gtTry = todayK(); save(); enterAct();
  runQuiz({
    items: shuf(pool).slice(0, EXAM_N), key: w => w.id, exam: true,
    build: w => ({
      title: 'ด่าน ' + g[0].toLocaleString() + ' คำ · ' + T.qListen, bind: () => bindListen(w), hold: 700,
      top: '<div class="row" style="margin-top:0"><button class="btn pk" id="rp">🔊 ' + T.listen + '</button><button class="btn" id="rs">🐢</button></div>',
      opts: shuf(distract(w, pool).concat([w])).map(x => ({ html: esc(x.t), ok: x === w }))
    }),
    done(st) {
      const pass = st.score >= EXAM_PASS;
      if (pass) { G.gt[g[0]] = { k: todayK(), s: st.score, t: Date.now() }; save(); sync(true); }
      stage.innerHTML = pass ? certHtml(g[0], true)
        : '<div class="card"><div class="emo">💪</div><h2>' + st.score + ' / ' + EXAM_N + '</h2><p class="sub">ต้องได้ ' + EXAM_PASS + ' ข้อขึ้นไป' + (st.score >= EXAM_PASS - 8 ? ' อีกนิดเดียว!' : '') + ' ทบทวนแล้วพรุ่งนี้ลองใหม่นะ</p><div class="row"><button class="btn p g" id="go">' + T.toHome + '</button></div></div>';
      $('go').onclick = exitAct;
      if (pass) { FX.fanfare(); FX.coins(); FX.confetti(220, ['#ffd166', '#fff3c4', '#ff6fb5', '#a78bfa']); avNow('eAv', 'face_star'); } else FX.done();
    }
  });
}
/* 상금 증서. 어른에게 보여 주는 화면이라 한국어를 곁들인다. */
function certHtml(n, fresh) {
  const p = G.gt[n], g = GATES.find(x => x[0] === n);
  return '<div class="card cert">' + avHtml('eAv', fresh ? 'jump' : '') + '<div class="cz">CERTIFICATE · 합격 증서</div><h2>🏆 ผ่านด่าน ' + n.toLocaleString() + ' คำ!</h2><p><b>' + esc(G.nick) + '</b> · ' + p.k + '</p><p style="font-size:22px;margin:2px 0">' + p.s + ' / ' + EXAM_N + '</p><p class="prize">รางวัล ' + g[1].toLocaleString() + ' บาท<small>상금 ' + g[1].toLocaleString() + '바트' + (G.gtPaid[n] ? ' · 받았음 💵' : '') + '</small></p>'
    + (G.gtPaid[n] ? '' : '<p class="hint">เอาหน้านี้ให้ผู้ใหญ่ดูเพื่อรับรางวัล ดูใบนี้อีกครั้งได้ที่แท็บ "ฉัน"</p>') + '<div class="row"><button class="btn p g" id="go">' + (fresh ? T.toHome : 'ปิด') + '</button></div></div>';
}

/* ===== 쉬기권: 빠진 날이 있으면 다음에 앱을 열 때 쓸지 묻는다. 연속 출석만 지키고 골드는 주지 않는다. ===== */
function fzCheck() {
  if (CHECK || dlgOn || inAct || !G.nick || !G.fz.n || G.fzAsk === todayK()) return;
  const miss = []; let k = prevK(todayK());
  while (!kept(k) && miss.length <= FZ_MAX) { miss.push(k); k = prevK(k); }
  if (!miss.length || miss.length > G.fz.n) return;
  const run = runBefore(miss[miss.length - 1]); if (!run) return;
  G.fzAsk = todayK(); save();
  celebrate(() => openDlg('<div class="emo">🧊</div><h2>ใช้บัตรพักไหม?</h2><p>' + (miss.length === 1 ? 'เมื่อวาน' : miss.length + ' วันที่ผ่านมา') + 'ไม่ได้เช็กชื่อ<br>🔥 <b>' + run + ' วัน</b>ติดต่อกันกำลังจะหายไป</p><p class="sub">ใช้บัตรพัก ' + miss.length + ' ใบ (มีอยู่ ' + G.fz.n + ' ใบ) เพื่อรักษาไว้</p><div class="row"><button class="btn g" id="dNo">ไม่ใช้</button><button class="btn p g" id="dOk">ใช้เลย</button></div>', () => {
    $('dNo').onclick = closeDlg;
    $('dOk').onclick = () => { miss.forEach(x => G.fz.u[x] = 1); G.fz.n -= miss.length; save(); sync(true); closeDlg(); hud(); toast('🧊 รักษา ' + run + ' วันไว้แล้ว'); };
  }));
}
function buyFz() {
  if (G.fz.n >= FZ_MAX || goldNow() < FZ_PRICE) return;
  G.sp.push({ id: 'freeze', g: FZ_PRICE, t: Date.now() }); G.fz.n++; save(); sync(true); hud(); renderShop();
  FX.coins(); FX.float('🧊 +1', 'gold');
}

/* ===== 도감: 배운 단어를 묶음별로 보고 다시 듣는다. 익힘 단계는 복습 상자 번호로 정한다. ===== */
let dexOpen = -1;
function stageOf(r) { return r[0] >= 5 ? '🌳' : r[0] >= 3 ? '🌿' : '🌱'; }
function weakWords() { return learnedWords().filter(w => G.w[w.id][2] > 0 && G.w[w.id][0] < 4).sort((a, b) => G.w[b.id][2] - G.w[a.id][2]).slice(0, 20); }
function renderDex() {
  const c = { '🌱': 0, '🌿': 0, '🌳': 0 }; for (const id in G.w) c[stageOf(G.w[id])]++;
  const weak = weakWords(), wk = weak.length >= 4;
  let h = '<div class="stats s3">' + stat('🌱 เพิ่งเรียน', c['🌱']) + stat('🌿 กำลังโต', c['🌿']) + stat('🌳 จำแม่น', c['🌳']) + '</div>'
    + '<button class="btn big' + (wk ? ' p' : '') + '" id="dxWeak"' + (wk ? '' : ' disabled') + ' style="font-size:17px;margin-bottom:14px">💪 ฝึกคำที่ยังอ่อน' + (wk ? ' ' + weak.length + ' ' + T.words : '') + '<small>약한 단어 모아 풀기</small></button>';
  BUNDLES.forEach((b, i) => {
    const n = b.words.filter(w => G.w[w.id]).length; if (!n) return;
    h += '<div class="dx"><button class="dxh" data-i="' + i + '"><span class="e">' + b.e + '</span><span class="t">' + esc(b.th) + ' <span class="ko">' + esc(b.ko) + '</span></span><span class="c">' + n + ' / ' + b.words.length + ' ' + (dexOpen === i ? '▴' : '▾') + '</span></button>';
    if (dexOpen === i) h += '<div class="dxw">' + b.words.map(w => G.w[w.id] ? '<button class="dw" data-id="' + esc(w.id) + '"><span class="s">' + stageOf(G.w[w.id]) + '</span><b>' + esc(w.k) + '</b><i>' + (w.e ? w.e + ' ' : '') + esc(w.t) + '</i></button>' : '<div class="dw no">❓</div>').join('') + '</div>';
    h += '</div>';
  });
  const ln = learnedN();
  h += '<p class="hint" style="text-align:center">' + (ln ? '🔒 ยังไม่ได้เรียนอีก ' + Math.max(TOTAL_WORDS - ln, 0).toLocaleString() + ' ' + T.words + ' · แตะคำเพื่อฟังเสียง' : 'เรียนคำใหม่แล้ว คำจะมาอยู่ที่นี่') + '</p>';
  $('tDex').innerHTML = h;
  $('dxWeak').onclick = () => { setTab('Learn'); freePlay(playWeak); };
  document.querySelectorAll('#tDex .dxh').forEach(b => b.onclick = () => { const i = +b.dataset.i; dexOpen = dexOpen === i ? -1 : i; renderDex(); });
  document.querySelectorAll('#tDex .dw[data-id]').forEach(b => b.onclick = () => say(WORDS[b.dataset.id].k));
}
function playWeak(done) {
  const ws = weakWords(), known = learnedWords();
  runQuiz({ items: shuf(ws), key: w => w.id, build: w => wordQ(w, 'listen', known), done: st => result('💪', st.score + ' / ' + ws.length, 'ฝึกคำที่ยังอ่อนเสร็จแล้ว', () => playWeak(done), done) });
}

/* ===== 아바타와 상점 ===== */
function avHtml(id, cls) { return '<canvas class="av' + (cls ? ' ' + cls : '') + '" id="' + id + '" width="221" height="221"></canvas>'; }
function avNow(id, face) { const c = $(id); if (c) AV.draw(c, G.eq, { face, bg: false }); }
function needOf(id) { const x = AV.I[id][4]; return x && x.need; }
function owned(id) { const it = AV.I[id]; return !!it && (!!G.own[id] || (!it[3] && !needOf(id))); }
function needVal(n) { return n[0] === 'words' ? learnedN() : n[0] === 'hg' ? G.hg : streakNow(); }
function needTxt(n) { return { words: 'เรียนครบ ' + n[1] + ' คำ', hg: 'เรียนฮันกึลจบทุกบท', streak: 'เช็กชื่อ ' + n[1] + ' วันติดต่อกัน' }[n[0]]; }
let shopSlot = 'hair', tryId = null;   // tryId: 아직 안 산 물건을 입어 보는 중
function renderShop() {
  const s = shopSlot, old = document.querySelector('#tShop .chips'), sl = old ? old.scrollLeft : 0;
  const eq = Object.assign({}, G.eq); if (tryId && s !== 'util') eq[AV.I[tryId][0]] = tryId;
  let h = '<div class="shoptop"><div class="avbox">' + avHtml('sAv') + '</div><div class="sinfo" id="sInfo"></div></div><div class="chips">'
    + [['util', '🧊 ไอเทม', '도구']].concat(AV.SLOTS).map(a => '<button data-s="' + a[0] + '" class="' + (a[0] === s ? 'on' : '') + '">' + a[1] + '<small>' + a[2] + '</small></button>').join('') + '</div><div class="sgrid">';
  const chips = () => { document.querySelector('#tShop .chips').scrollLeft = sl; AV.draw($('sAv'), eq); document.querySelectorAll('#tShop .chips button').forEach(b => b.onclick = () => { shopSlot = b.dataset.s; tryId = null; renderShop(); }); };
  if (s === 'util') {   // 쉬기권: 입는 물건이 아니라 쓰는 물건
    const g = goldNow();
    $('tShop').innerHTML = h + '<button class="it on"><span class="tb none">🧊</span><span class="nm">บัตรพัก 1 วัน</span><span class="pr g"><span class="coin"></span>' + FZ_PRICE + '</span></button></div><p class="hint">วันไหนไม่ได้เรียน บัตรนี้ช่วยรักษา 🔥 วันติดต่อกันไว้ได้ (วันนั้นไม่ได้โกลด์) เก็บได้ไม่เกิน ' + FZ_MAX + ' ใบ</p>';
    chips();
    $('sInfo').innerHTML = '<div class="sub">ไอเทม</div><b>บัตรพัก 1 วัน</b><div class="ko">하루 쉬기권</div><div class="sub">มีอยู่ ' + G.fz.n + ' / ' + FZ_MAX + ' ใบ</div>'
      + (G.fz.n >= FZ_MAX ? '<div class="pr ok">เต็มแล้ว</div>' : '<div class="pr g"><span class="coin"></span>' + FZ_PRICE + '</div>' + (g >= FZ_PRICE ? '<button class="btn p sm" id="sBuy">ซื้อเลย</button>' : '<div class="sub">ขาดอีก ' + (FZ_PRICE - g) + ' ' + T.gold + '</div>'));
    if ($('sBuy')) $('sBuy').onclick = buyFz;
    return;
  }
  if (AV.OPT[s]) h += '<button class="it' + (!eq[s] ? ' on' : '') + '" data-id=""><span class="tb none">✕</span><span class="nm">ไม่ใส่</span><span class="pr">없음</span></button>';
  Object.keys(AV.I).filter(id => AV.I[id][0] === s).forEach(id => {
    const it = AV.I[id], n = needOf(id), own = owned(id);
    const pr = eq[s] === id && own ? '<span class="pr ok">✔ ใส่อยู่</span>' : own ? '<span class="pr">มีแล้ว</span>' : n ? '<span class="pr">' + (needVal(n) >= n[1] ? '🎁 รับฟรี' : '🔒') + '</span>' : '<span class="pr g"><span class="coin"></span>' + it[3] + '</span>';
    h += '<button class="it' + (eq[s] === id ? ' on' : '') + '" data-id="' + id + '">' + (s === 'hc' ? '<span class="tb sw" style="background:' + AV.swatch(id) + '"></span>' : '<canvas class="tb" data-th="' + id + '"></canvas>') + '<span class="nm">' + it[1] + '</span>' + pr + '</button>';
  });
  $('tShop').innerHTML = h + '</div>';
  chips();
  document.querySelectorAll('#tShop [data-th]').forEach(c => AV.thumb(c, c.dataset.th));
  document.querySelectorAll('#tShop .it').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (!id) { delete G.eq[s]; tryId = null; save(); }
    else if (owned(id)) { G.eq[s] = id; tryId = null; save(); }
    else tryId = id;
    renderShop();
  });
  // 고른 물건의 이름과 사기 단추
  const cur = tryId || eq[s], inf = $('sInfo');
  if (!cur) { inf.innerHTML = '<div class="sub">' + AV.SLOTS.find(a => a[0] === s)[1] + '</div><b>ไม่ใส่</b>'; return; }
  const it = AV.I[cur], n = needOf(cur), g = goldNow();
  let a = '<div class="sub">' + AV.SLOTS.find(x => x[0] === s)[1] + '</div><b>' + it[1] + '</b><div class="ko">' + it[2] + '</div>';
  if (owned(cur)) a += '<div class="pr ok">✔ ใส่อยู่</div>';
  else if (n) a += needVal(n) >= n[1] ? '<button class="btn p sm" id="sBuy">🎁 รับฟรี</button>' : '<div class="sub">🔒 ' + needTxt(n) + '<br><b>' + Math.min(needVal(n), n[1]) + ' / ' + n[1] + '</b></div>';
  else a += '<div class="pr g"><span class="coin"></span>' + it[3] + '</div>' + (g >= it[3] ? '<button class="btn p sm" id="sBuy">ซื้อเลย</button>' : '<div class="sub">ขาดอีก ' + (it[3] - g) + ' ' + T.gold + '</div>');
  inf.innerHTML = a;
  if ($('sBuy')) $('sBuy').onclick = () => buy(cur);
}
function buy(id) {
  const it = AV.I[id], p = needOf(id) ? 0 : it[3];
  if (owned(id) || goldNow() < p) return;
  if (p) G.sp.push({ id, g: p, t: Date.now() });
  G.own[id] = 1; G.eq[it[0]] = id; tryId = null; save(); sync(true); hud(); renderShop();
  FX.coins(); FX.confetti(90); FX.float(it[1] + ' ✔', 'gold');
  const c = $('sAv'); c.classList.add('jump');
}
/* 수업 중에 한글 진도가 바뀌면 과를 건너뛸 수 있으므로 수업이 끝날 때까지 기다린다. */
let pendingHistory = null;
function applyPendingHistory() {
  if (!pendingHistory || inAct) return;
  const h = pendingHistory; pendingHistory = null;
  if (!mergeStudyHistory(G, h)) return;
  for (const k in G.syn) if (k >= h.since) delete G.syn[k];
  save(); hud(); sync(true);
  if (tab !== 'Learn' || ORDER.length) setTab(tab);
  loadWords().then(() => { if (!inAct && tab === 'Learn') home(); }).catch(() => {});
  toast('รวมข้อมูลการเรียนและโกลด์จากเครื่องเดิมแล้ว', 5000);
}

/* 칭찬 골드와 이 기기에 지정된 이전 기록을 함께 받아 온다. */
let prT = 0;
function checkPraise() {
  if (!SHEET_URL || !G.nick || CHECK || Date.now() - prT < 300000) return;
  prT = Date.now();
  const dev = G.dev;
  fetch(SHEET_URL + '?praise=1&history=1&dev=' + encodeURIComponent(dev), { cache: 'no-store' }).then(r => r.json()).then(o => {
    if (!o.ok || G.dev !== dev) return;
    const have = {}; G.pr.forEach(x => have[x.id] = 1);
    (o.rows || []).forEach(x => {
      const g = Math.min(Math.floor(+x.g) || 0, 300); if (have[x.id] || g <= 0) return;
      const pr = { id: x.id, g, m: String(x.m || '').slice(0, 200), f: String(x.f || '').slice(0, 20), t: x.t };
      G.pr.push(pr);
      celebrate(() => {
        openDlg(avHtml('dAv', 'jump') + '<h2>💌 ' + esc(pr.f) + '</h2><p class="pmsg">' + esc(pr.m) + '</p><p style="font-size:22px;margin:4px 0;color:var(--gold)"><b>+' + g + ' ' + T.gold + '</b></p>' + okBtn('ขอบคุณ! 고마워요'), () => { $('dOk').onclick = closeDlg; avNow('dAv', 'face_star'); });
        FX.coins(); FX.fanfare(); FX.confetti(140, ['#ffd166', '#fff3c4', '#ff6fb5', '#a78bfa']);
      });
    });
    (o.paid || []).forEach(n => { G.gtPaid[n] = 1; });
    if (o.history && o.history.id !== G.historyId) { pendingHistory = o.history; applyPendingHistory(); }
    save(); hud();
  }).catch(() => { });
}

/* ===== 달력 ===== */
const now0 = new Date(); let calY = now0.getFullYear(), calM = now0.getMonth();
function renderCal() {
  const y = calY, m = calM, first = new Date(y, m, 1).getDay(), nd = new Date(y, m + 1, 0).getDate(), td = todayK(), ym = y + '-' + p2(m + 1);
  let tot = 0, ad = 0, g = 0, i, k, s;
  for (i = 1; i <= nd; i++) { k = ym + '-' + p2(i); if (G.days[k]) { tot += G.days[k].s; if (att(k)) ad++; g += dayGold(k); } }
  bonuses().forEach(b => { if (b.d.slice(0, 7) === ym) g += b.g; });
  let h = '<div class="calhd"><button class="ib" id="cPv" aria-label="เดือนก่อน">‹</button><b>' + (m + 1) + ' / ' + y + '</b><button class="ib" id="cNx" aria-label="เดือนถัดไป">›</button></div>'
    + '<div class="calsum"><div>เวลาเรียน<b>' + fmtT(tot) + '</b></div><div>เช็กชื่อ<b>' + ad + ' วัน</b></div><div>โกลด์ที่ได้<b>' + g + '</b></div></div><div class="cal">'
    + ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(w => '<div class="wd">' + w + '</div>').join('');
  for (i = 0; i < first; i++) h += '<div></div>';
  for (i = 1; i <= nd; i++) {
    k = ym + '-' + p2(i); s = G.days[k] ? G.days[k].s : 0; const a = s >= ATT;
    h += '<div class="d' + (a ? ' att' : '') + (k === td ? ' td' : '') + '"><div class="n">' + i + '</div>' + (s >= 60 ? '<div class="t">' + Math.floor(s / 60) + ' น.</div>' : '') + (a ? '<span class="coin"></span>' : G.fz.u[k] ? '<span class="fz">🧊</span>' : '') + (s > 0 && !a ? '<i class="pb" style="width:' + (s / ATT * 100) + '%"></i>' : '') + '</div>';
  }
  h += '</div><p class="hint">เรียนครบ 20 นาทีต่อวัน = เช็กชื่อ ได้ ' + G_ATT + ' ' + T.gold + ' เรียนครบ 40 นาที ได้เพิ่มอีก ' + G_ATT2 + ' ' + T.gold + ' เช็กชื่อ 6 วันขึ้นไปในหนึ่งสัปดาห์ (อาทิตย์–เสาร์) ได้โบนัส ' + G_WEEK + ' ' + T.gold + ' และถ้าไม่ขาดเลยทั้งเดือน ได้อีก ' + G_MONTH + ' ' + T.gold + ' เวลาจะนับเฉพาะตอนกำลังทำบทเรียน ถ้าไม่แตะหน้าจอ 2 นาที เวลาจะหยุดนับ</p>';
  $('tCal').innerHTML = h;
  $('cPv').onclick = () => { if (--calM < 0) { calM = 11; calY--; } renderCal(); };
  $('cNx').onclick = () => { if (++calM > 11) { calM = 0; calY++; } renderCal(); };
}

/* ===== 나 ===== */
function stat(l, v) { return '<div class="stat"><div class="l">' + l + '</div><div class="v">' + v + '</div></div>'; }
function renderMe() {
  const seg = (id, vals, cur, lab) => '<div class="seg" id="' + id + '">' + vals.map((v, i) => '<button data-v="' + v + '" class="' + (v === cur ? 'on' : '') + '">' + (lab ? lab[i] : v) + '</button>').join('') + '</div>';
  $('tMe').innerHTML = '<div class="panel" style="text-align:center"><h2>' + esc(G.nick) + '</h2><button class="btn" id="meNick" style="min-height:0;padding:6px 14px;font-size:14px">เปลี่ยนชื่อเล่น</button></div>'
    + '<div class="stats">' + stat('เวลาเรียนทั้งหมด', fmtT(totSec())) + stat('เช็กชื่อต่อเนื่อง', '🔥 ' + streakNow() + ' วัน') + stat('วันที่เช็กชื่อ', attDays() + ' วัน') + stat('คำที่เรียนแล้ว', learnedN() + ' ' + T.words) + stat('คำที่จำแม่น 🌳', strongN() + ' ' + T.words) + stat('ฝึกพูดไปแล้ว', spokenN() + ' ครั้ง') + stat('ชนะด่าน', '🏆 ' + Object.keys(G.gt).length + ' / ' + GATES.length) + stat('บัตรพัก', '🧊 ' + G.fz.n + ' ใบ') + '</div>'
    + '<div class="panel"><div class="hrow"><span class="coin" style="width:44px;height:44px"></span><div style="flex:1"><div class="sub" style="margin:0">โกลด์ของฉัน</div><div style="font-size:28px;font-weight:800;color:var(--gold)">' + goldNow() + '</div></div></div><div class="row"><button class="btn g" id="meShop">🛍️ ไปร้านแต่งตัว <span class="ko">상점</span></button></div></div>'
    + '<div class="panel"><b>🚪 ด่านและรางวัล</b> <span class="ko">관문과 상금</span>' + GATES.map(g => { const p = G.gt[g[0]]; return '<div class="prow"' + (p ? ' data-gt="' + g[0] + '"' : '') + '><div><b>' + g[0].toLocaleString() + ' ' + T.words + '</b>' + (p ? ' <span class="sub">' + p.k + ' · ' + p.s + '/' + EXAM_N + '</span>' : '') + '</div><span class="pg">' + g[1].toLocaleString() + ' ฿ ' + (p ? (G.gtPaid[g[0]] ? '💵' : '🏆') : '🔒') + '</span></div>'; }).join('')
    + '<p class="hint">🏆 ผ่านแล้ว (แตะเพื่อดูใบประกาศ) · 💵 ได้รับเงินแล้ว<br>โบนัสก่อนไปเกาหลี: ' + GATE_BONUS.map(b => 'ผ่านด่าน ' + b[0].toLocaleString() + ' คำ +' + b[1].toLocaleString() + ' ฿').join(' · หรือ ') + '</p></div>'
    + (G.pr.length ? '<div class="panel"><b>💌 คำชมที่ได้รับ</b> <span class="ko">받은 칭찬</span>' + G.pr.slice(-8).reverse().map(x => '<div class="prow"><div><b>' + esc(x.f) + '</b><br>' + esc(x.m) + '</div><span class="pg">+' + x.g + '</span></div>').join('') + '</div>' : '')
    + '<div class="panel"><b>ตั้งค่า</b><div class="setrow" style="margin-top:8px"><span>คำใหม่ต่อวัน</span>' + seg('sNw', [10, 15, 20], G.set.nw) + '</div><div class="setrow"><span>แสดงคำอ่านไทยทุกคำ</span>' + seg('sTr', [true, false], G.set.tr, ['เปิด', 'ปิด']) + '</div><div class="setrow"><span>เสียงเอฟเฟกต์</span>' + seg('sSnd', [true, false], G.set.snd, ['เปิด', 'ปิด']) + '</div></div>'
    + (SHEET_URL || !canSave ? '<div class="panel" style="text-align:center"><div class="sub">รหัสกู้คืน <span class="ko">복구 코드</span></div><div class="code">' + G.dev + '</div><p class="hint">' + (canSave ? 'จดรหัสนี้ไว้ ถ้าข้อมูลในเครื่องหาย ใช้รหัสนี้กู้คืนได้' : '⚠ เบราว์เซอร์นี้บันทึกข้อมูลไม่ได้ ถ้าเป็นโหมดส่วนตัวให้เปิดแบบปกติ') + (G.lastSync ? '<br>ส่งข้อมูลล่าสุด ' + new Date(G.lastSync).toLocaleString('th-TH') : '') + '</p></div>' : '')
    + '<p class="hint" style="text-align:center">คำศัพท์และคำแปลจาก 국립국어원 한국어기초사전 (krdict.korean.go.kr) · CC BY-SA 2.0 KR</p>';
  $('meNick').onclick = () => nickDlg(false); $('meShop').onclick = () => setTab('Shop');
  document.querySelectorAll('#tMe [data-gt]').forEach(r => r.onclick = () => openDlg(certHtml(+r.dataset.gt, false), () => { $('go').onclick = closeDlg; avNow('eAv', 'face_star'); }));
  const bindSeg = (id, fn) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { fn(b.dataset.v); save(); renderMe(); });
  bindSeg('sNw', v => G.set.nw = +v); bindSeg('sTr', v => G.set.tr = v === 'true'); bindSeg('sSnd', v => { G.set.snd = v === 'true'; $('sndBtn').textContent = G.set.snd ? '🔊' : '🔇'; });
}

/* ===== 처음 열 때 ===== */
function nickDlg(first) {
  openDlg('<h2>' + (first ? 'ยินดีต้อนรับ! 🌙' : 'เปลี่ยนชื่อเล่น') + '</h2><p class="sub">' + (first ? 'ตั้งชื่อเล่นที่จะใช้ในเกม' : 'ใส่ชื่อเล่นใหม่') + '</p><input type="text" id="nkIn" maxlength="12" autocomplete="off" placeholder="ชื่อเล่น"><p class="fb" id="nkFb"></p><div class="row">' + (first ? '' : '<button class="btn g" id="nkNo">ยกเลิก</button>') + '<button class="btn p g" id="nkOk">' + (first ? 'เริ่มเลย' : 'บันทึก') + '</button></div>' + (first && SHEET_URL ? '<button class="link" id="nkRs">กู้คืนข้อมูลเดิม</button>' : ''), () => {
    const inp = $('nkIn'); inp.value = G.nick;
    const ok = () => {
      const v = inp.value.trim(); if (!v) { $('nkFb').innerHTML = '<span class="no">ใส่ชื่อเล่นก่อนนะ</span>'; FX.wrong(); return; }
      G.nick = v; save(); closeDlg(); hud(); if (tab === 'Me') renderMe();
      if (first) { FX.fanfare(); FX.confetti(100); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { } sync(true); }
    };
    $('nkOk').onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
    if ($('nkNo')) $('nkNo').onclick = closeDlg; if ($('nkRs')) $('nkRs').onclick = restoreDlg;
  });
}
function restoreDlg() {
  openDlg('<h2>กู้คืนข้อมูลเดิม</h2><p class="sub">ใส่รหัสกู้คืน 6 ตัว</p><input type="text" id="rsIn" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="ABC123"><p class="fb" id="rsFb"></p><div class="row"><button class="btn g" id="rsNo">ย้อนกลับ</button><button class="btn p g" id="rsOk">กู้คืน</button></div>', () => {
    $('rsNo').onclick = () => nickDlg(true);
    $('rsOk').onclick = () => {
      const code = $('rsIn').value.trim().toUpperCase(); $('rsFb').textContent = 'กำลังค้นหา…';
      fetch(SHEET_URL + '?dev=' + encodeURIComponent(code)).then(r => r.json()).then(o => {
        if (!o.ok || !o.data) throw 0;
        G = norm(JSON.parse(o.data)); save(); closeDlg(); hud(); home(); toast('กู้คืนข้อมูลแล้ว');
      }).catch(() => { $('rsFb').innerHTML = '<span class="no">ไม่พบข้อมูลของรหัสนี้</span>'; FX.wrong(); });
    };
  });
}
function inappDlg() {
  const u = location.origin + location.pathname, B = IOS ? 'Safari' : 'Chrome', go = () => { location.href = outUrl(UA, u); };
  const start = () => { closeDlg(); if (!G.nick) welcome(); else { sync(true); checkPraise(); } };
  openDlg('<div class="emo">🧭</div><h2>เปิดใน ' + B + ' ก่อนนะ</h2><p>ตอนนี้เปิดอยู่ในแอปแชต เสียงกับไมค์จะใช้ไม่ได้<br><span class="sub">메신저 속 화면에서는 소리가 안 나요</span></p><div class="row"><button class="btn p g" id="ioGo">เปิดใน ' + B + '</button></div><p class="sub" style="text-align:left;margin-top:12px">ถ้ากดแล้วไม่เปิด: กดปุ่ม <b>⋯</b> หรือปุ่มแชร์ที่มุมจอ แล้วเลือก <b>“เปิดใน ' + B + '”</b> หรือคัดลอกลิงก์ไปวางใน ' + B + '</p><div class="row"><button class="btn g" id="ioCp">คัดลอกลิงก์</button><button class="btn g" id="ioNo">ใช้ต่อในหน้านี้</button></div>', () => {
    $('ioGo').onclick = go; $('ioNo').onclick = start;
    $('ioCp').onclick = () => { try { navigator.clipboard.writeText(u).then(() => toast('คัดลอกแล้ว'), () => toast(u, 6000)); } catch (e) { toast(u, 6000); } };
  });
  if (!/openExternalBrowser/.test(location.search)) setTimeout(go, 500);   // 먼저 알아서 넘겨 본다. 안 넘어가면 단추가 남는다.
}
/* 아이폰 사파리는 7일 동안 안 연 사이트의 기록을 지운다. 홈 화면에 추가한 앱은 예외라서 먼저 권한다. */
function welcome() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), alone = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (!ios || alone) return nickDlg(true);
  openDlg('<div class="emo">📲</div><h2>เพิ่มแอปไว้ที่หน้าจอโฮมก่อนนะ</h2><p style="text-align:left">1. กดปุ่มแชร์ <b>(สี่เหลี่ยมมีลูกศรชี้ขึ้น)</b> ของ Safari<br>2. เลือก <b>“เพิ่มไปยังหน้าจอโฮม”</b><br>3. ปิดหน้านี้ แล้วเปิดแอปจากไอคอนบนหน้าจอโฮม</p><p class="sub" style="text-align:left">ถ้าเปิดจากไอคอน ข้อมูลการเรียนและโกลด์จะไม่หาย</p><div class="row"><button class="btn g" id="wGo">ใช้ในหน้านี้ต่อ</button></div>', () => { $('wGo').onclick = () => nickDlg(true); });
}

/* ===== 탭 ===== */
function setTab(t) {
  tab = t; tryId = null; ['Learn', 'Shop', 'Dex', 'Cal', 'Me'].forEach(x => $('t' + x).hidden = x !== t);
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t));
  if (t === 'Cal') renderCal(); if (t === 'Me') renderMe(); if (t === 'Shop') renderShop(); if (t === 'Dex') renderDex(); if (t === 'Learn' && !inAct) home();
  window.scrollTo(0, 0);
}

/* ===== 구글 시트로 보내기(Apps Script 웹 앱) ===== */
function post(body, ok) { try { fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', body, keepalive: body.length < 60000 }).then(ok, () => { }); } catch (e) { } }
function sync(force) {
  if (!SHEET_URL || !G.nick || CHECK) return;
  const t = Date.now(); if (!force && t - (G.lastSync || 0) < 60000) return;
  if (G.rq.length) { const r = G.rq.slice(); post(JSON.stringify({ type: 'report', dev: G.dev, nick: G.nick, rows: r }), () => { G.rq = G.rq.filter(x => r.indexOf(x) < 0); save(); }); }
  GATES.forEach(g => { const p = G.gt[g[0]]; if (p && !G.gtSent[g[0]]) post(JSON.stringify({ type: 'gate', dev: G.dev, nick: G.nick, gate: g[0], score: p.s, date: p.k, phoneTime: p.t }), () => { G.gtSent[g[0]] = 1; save(); }); });
  const rows = [], sig = {};
  for (const k in G.days) { const d = G.days[k]; sig[k] = [Math.floor(d.s / 60), d.nw, d.rv, d.sp].join('|'); if (G.syn[k] !== sig[k] && (d.s >= 60 || d.rv || d.nw)) rows.push({ date: k, min: Math.floor(d.s / 60), att: att(k), gold: dayGold(k), nw: d.nw, rv: d.rv, ok: d.ok, sp: d.sp }); }
  rows.sort((a, b) => a.date < b.date ? -1 : 1);
  const historyId = G.historyId;
  if (rows.length) post(JSON.stringify({ type: 'day', dev: G.dev, nick: G.nick, historyId, phoneTime: t, rows: rows.slice(-14), tot: { gold: goldNow(), learned: learnedN(), strong: strongN(), hg: G.hg, streak: streakNow() } }), () => {
    if (G.historyId !== historyId) return;
    rows.slice(-14).forEach(x => G.syn[x.date] = sig[x.date]); G.lastSync = t; save();
  });
  if (force || t - (G.lastBk || 0) > 300000) post(JSON.stringify({ type: 'backup', dev: G.dev, nick: G.nick, phoneTime: t, data: JSON.stringify(G) }), () => { G.lastBk = t; });
}

/* ===== 시작 ===== */
load(); hud(); home();
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => setTab(b.dataset.t));
$('sndBtn').textContent = G.set.snd ? '🔊' : '🔇';
$('sndBtn').onclick = () => { G.set.snd = !G.set.snd; save(); $('sndBtn').textContent = G.set.snd ? '🔊' : '🔇'; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.classList.contains('opt')) FX.tap(); }, true);
['pointerdown', 'keydown', 'input', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); }, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { lastTick = Date.now(); if (document.visibilityState === 'hidden') { save(); sync(true); } else checkPraise(); });
window.addEventListener('pagehide', () => { save(); sync(true); });
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
setInterval(tick, 1000); setInterval(() => { save(); sync(false); checkPraise(); }, 15000);
loadWords().then(() => { if (!inAct) home(); }).catch(() => { stage.innerHTML = '<div class="card"><p>โหลดคำศัพท์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วเปิดใหม่อีกครั้ง</p></div>'; });
if (CHECK) toast('โหมดตรวจสอบ: ไม่บันทึกข้อมูล'); else if (INAPP) inappDlg(); else if (!G.nick) welcome(); else { sync(true); checkPraise(); }
