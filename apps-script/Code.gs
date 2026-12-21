/** @OnlyCurrentDoc */
// Hangul Quest 기록용 웹 앱. 구글 시트에 묶인 스크립트로 배포한다.
// @OnlyCurrentDoc: 권한을 이 시트 하나로 좁힌다.
// 배포: 웹 앱, 실행 사용자 = 나, 액세스 = 모든 사용자. 배포한 주소를 app.js의 SHEET_LIVE에 넣는다.
//
// 앱이 text/plain 본문의 JSON을 no-cors POST로 보낸다.
//   {type:"day", dev, nick, phoneTime, rows:[{date, min, att, gold, nw, rv, ok, sp}], tot:{gold, learned, strong, hg, streak}}
//   {type:"backup", dev, nick, phoneTime, data}   data는 폰 기록 전체(JSON 문자열)
//   {type:"report", dev, nick, rows:[{id, k, t}]}  "뜻이 이상해요" 신고
// GET ?dev=<복구 코드>는 그 기기의 백업을 {ok, data}로 돌려준다. 폰 기록이 지워졌을 때 되살리는 데 쓴다.
//
// 칭찬 골드(어른용 praise.html이 보낸다. 이 둘은 답을 읽어야 해서 no-cors가 아니다):
//   {type:"who", pin}                         → {ok, list:[{dev, nick}]}   받는 사람 목록
//   {type:"praise", pin, dev, gold, msg, from} → {ok}                      '칭찬' 탭에 한 줄 추가
// 암호는 '설정' 탭 B2 칸에 있다. 탭이 없으면 처음 쓸 때 네 자리 숫자를 무작위로 만들어 넣는다. 시트에서 바꿔도 된다.
// 암호를 다섯 번 틀리면 10분 동안 아무도 칭찬을 보낼 수 없다.
// GET ?praise=1&dev=<기기 ID>는 그 기기가 받은 칭찬을 {ok, rows:[{id, g, m, f, t}]}로 돌려준다. 앱이 이것을 읽어 골드를 더한다.
// 줄은 (날짜, 기기 ID)로 찾는다. 다른 폰이 같은 날짜 줄을 덮어쓰지 않게 하려는 것이다.

var DAY_HEAD = ['날짜(폰)', '닉네임', '공부 시간(분)', '출석', '그날 골드', '새 단어', '복습 문제', '첫 시도 정답', '말한 횟수', '배운 단어 누적', '익힌 단어 누적', '한글 과', '연속 출석', '남은 골드', '폰 시각', '서버 수신 시각', '시각 차이(분)', '기기 ID'];
var BK_HEAD = ['기기 ID', '닉네임', '서버 수신 시각', '기록'];
var RP_HEAD = ['서버 수신 시각', '닉네임', '단어 ID', '단어', '태국어 뜻', '기기 ID'];
var PR_HEAD = ['칭찬 ID', '서버 수신 시각', '기기 ID', '닉네임', '골드', '한마디', '보낸 사람'];
var GOLD_OK = [50, 100, 200, 300];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var now = new Date();
    if (d.type === 'who' || d.type === 'praise') return json(praise(ss, d, now));
    if (d.type === 'day') {
      var sh = tab(ss, '일별', DAY_HEAD);
      var phone = new Date(d.phoneTime);
      var drift = Math.round((now - phone) / 60000);
      var keys = keysOf(sh, 1, 18);
      var t = d.tot || {};
      (d.rows || []).forEach(function (r) {
        var row = ["'" + r.date, d.nick, r.min, r.att ? 'O' : '', r.gold, r.nw, r.rv, r.ok, r.sp, t.learned, t.strong, t.hg, t.streak, t.gold, phone, now, drift, d.dev];
        var i = keys.indexOf(r.date + '|' + d.dev);
        if (i >= 0) {
          sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
        } else {
          sh.appendRow(row);
          keys.push(r.date + '|' + d.dev);
        }
      });
    } else if (d.type === 'backup') {
      var bs = tab(ss, '백업', BK_HEAD);
      var devs = bs.getLastRow() > 1 ? bs.getRange(2, 1, bs.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
      var brow = [d.dev, d.nick, now, d.data];
      var j = devs.indexOf(d.dev);
      if (j >= 0) bs.getRange(j + 2, 1, 1, 4).setValues([brow]); else bs.appendRow(brow);
    } else if (d.type === 'report') {
      var rs = tab(ss, '뜻 신고', RP_HEAD);
      (d.rows || []).forEach(function (r) { rs.appendRow([now, d.nick, r.id, r.k, r.t, d.dev]); });
    }
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

// 암호 확인. 맞으면 '', 틀리면 까닭을 돌려준다.
function pinError(ss, pin) {
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('pinfail') || 0);
  if (fails >= 5) return 'locked';
  var st = ss.getSheetByName('설정');
  if (!st) {
    st = ss.insertSheet('설정');
    st.getRange(1, 1, 2, 2).setValues([['항목', '값'], ['칭찬 암호', "'" + ('000' + Math.floor(Math.random() * 10000)).slice(-4)]]);
    st.getRange(1, 1, 1, 2).setFontWeight('bold');
  }
  var real = String(st.getRange(2, 2).getDisplayValue()).trim();
  if (real && String(pin || '').trim() === real) { cache.remove('pinfail'); return ''; }
  cache.put('pinfail', String(fails + 1), 600);
  return 'pin';
}

function praise(ss, d, now) {
  var err = pinError(ss, d.pin);
  if (err) return { ok: false, error: err };
  var bs = ss.getSheetByName('백업');
  var people = bs && bs.getLastRow() > 1 ? bs.getRange(2, 1, bs.getLastRow() - 1, 2).getDisplayValues() : [];
  if (d.type === 'who') return { ok: true, list: people.map(function (r) { return { dev: r[0], nick: r[1] }; }) };
  var who = people.filter(function (r) { return r[0] === String(d.dev); })[0];
  var msg = String(d.msg || '').trim().slice(0, 200);
  var from = String(d.from || '').trim().slice(0, 20);
  if (!who || GOLD_OK.indexOf(Number(d.gold)) < 0 || !msg || !from) return { ok: false, error: 'input' };
  // 글이 '='나 '+'로 시작해도 시트가 수식으로 읽지 않게 앞에 작은따옴표를 붙인다.
  tab(ss, '칭찬', PR_HEAD).appendRow([Utilities.getUuid(), now, who[0], who[1], Number(d.gold), "'" + msg, "'" + from]);
  return { ok: true };
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var out = { ok: false };
  var dev = e && e.parameter && e.parameter.dev;
  if (dev && e.parameter.praise) {
    var ps = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('칭찬');
    var prs = ps && ps.getLastRow() > 1 ? ps.getRange(2, 1, ps.getLastRow() - 1, 7).getValues() : [];
    return json({
      ok: true,
      rows: prs.filter(function (r) { return String(r[2]) === String(dev); }).map(function (r) {
        return { id: r[0], g: r[4], m: String(r[5]), f: String(r[6]), t: new Date(r[1]).getTime() };
      })
    });
  }
  var bs = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('백업');
  if (dev && bs && bs.getLastRow() > 1) {
    var rows = bs.getRange(2, 1, bs.getLastRow() - 1, 4).getValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === String(dev)) { out = { ok: true, data: rows[i][3] }; break; }
    }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// 줄 찾기용 열쇠: '날짜|기기 ID'. 날짜는 첫 칸, 기기 ID는 devCol번째 칸이다.
function keysOf(sh, dateCol, devCol) {
  var last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, devCol).getDisplayValues().map(function (r) { return r[dateCol - 1] + '|' + r[devCol - 1]; });
}

function tab(ss, name, head) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(head);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
