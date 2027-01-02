// 貼到 https://script.google.com 的新專案，部署成「網頁應用程式」。
// 執行身分：我。誰可以存取：所有人。
// 第一次收到成績時，會在你的雲端硬碟自動建立「單字闖關成績」試算表。
var HEAD = ['玩家代號', '名字', '總分', '通過關數', '挑戰到第幾關', '答對', '答錯', '正確率%', '常錯的字', '更新時間', '完整資料（勿改）'];

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  var ss = SpreadsheetApp.create('單字闖關成績');
  props.setProperty('SHEET_ID', ss.getId());
  var sh = ss.getSheets()[0];
  sh.appendRow(HEAD);
  return sh;
}

// 開頭加單引號，避免別人傳來的文字被當成公式
function text_(v) { return "'" + String(v == null ? '' : v).slice(0, 200); }
function num_(v) { var n = Math.floor(Number(v)); return n > 0 ? Math.min(n, 10000000) : 0; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// 遊戲上傳成績：同一個玩家只保留一列
function doPost(e) {
  var raw = e && e.postData && e.postData.contents;
  if (!raw || raw.length > 4000) return json_({ ok: false });
  var d;
  try { d = JSON.parse(raw); } catch (err) { return json_({ ok: false }); }
  var id = String(d.id || '');
  if (!/^[a-z0-9_-]{4,40}$/i.test(id) || !d.name) return json_({ ok: false });
  var row = [text_(id), text_(d.name), num_(d.score), num_(d.cleared), num_(d.reached), num_(d.right), num_(d.wrong), num_(d.acc),
    text_([].concat(d.miss || []).join('、')), new Date(), "'" + raw];
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_();
    var ids = sh.getDataRange().getValues().map(function (r) { return String(r[0]); });
    var at = ids.indexOf(id);
    if (at > 0) sh.getRange(at + 1, 1, 1, row.length).setValues([row]);
    else if (ids.length <= 5000) sh.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

// 遊戲和統計表讀排名
function doGet() {
  var out = {};
  sheet_().getDataRange().getValues().slice(1).forEach(function (r) {
    try { var d = JSON.parse(r[10]); out[String(r[0])] = d; } catch (err) {}
  });
  return json_(out);
}
