/**
 * Florigen の記録を受け取って、このスプレッドシートにためるスクリプト。
 *  ・生徒のアプリから届いた記録を「名簿」と「記録 2026-12」のような月ごとのシートに書く
 *  ・管理画面は、このスプレッドシートの持ち主（と、「設定」シートに書いた先生）だけが開ける
 *  ・貼り付けたら、はじめに1回だけ、上の「実行」で setup を動かす
 */
const SITE = 'https://makopi1026.github.io/Florigen/';                       // アプリを置いてある場所（管理画面の見た目もここから読む）
const GR = ['中1', '中2', '中3', '高1', '高2', '高3'], CL = ['松', '竹', '梅', '菊', '桜', '桃'], TE = '教員', NO = 42, TZ = 'Asia/Tokyo';
const ROSTER = ['キー', '年度', '学年', '組', '番号', '名前', 'はじめて届いた日時', '最後に使った日時', '植物の数', 'アプリの版'];
const LOG = ['キー', '日付', '学年', '組', '番号', '名前', '合計（分）', 'Set', '効率の平均', '教科ごとの時間（分）', 'やったこと', '更新', '効率の合計', '効率の数', 'くわしい記録'];
/* 列ごとの形（@=文字のまま） */
const FR = ['@', '0', '@', '@', '0', '@', '@', '@', '0', '@'], FL = ['@', '@', '@', '@', '0', '@', '0', '0', '0.0', '@', '@', '@', '0', '0', '@'];

/* ---------- はじめに1回だけ実行する ---------- */
function setup() {
  PropertiesService.getScriptProperties().setProperty('book', SpreadsheetApp.getActiveSpreadsheet().getId());
  roster_();
  console.log('準備ができました。次は、右上の「デプロイ」→「新しいデプロイ」です。');
}
/* 記録をためるスプレッドシート。Webアプリとして動くときは「開いているシート」が取れないことがあるので、setup で覚えた番号で開く */
function book_() { const id = PropertiesService.getScriptProperties().getProperty('book'); return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet(); }

/* ---------- 受け取る ---------- */
function doPost(e) {
  try {
    const t = e.postData.contents, d = t.length < 400000 && check_(JSON.parse(t));
    if (!d) return json_({ ok: 0, e: 'bad' });
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(25000)) return json_({ ok: 0, e: 'busy' });
    try { save_(d); } finally { lock.releaseLock(); }
    return json_({ ok: 1 });
  } catch (x) { return json_({ ok: 0, e: String(x).slice(0, 200) }); }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* 数式として動く文字で始まるものは、全角にして、ただの文字にする */
function text_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n).replace(/^\s*[=+\-@]/, function (c) { return { '=': '＝', '+': '＋', '-': '－', '@': '＠' }[c.trim()]; }); }
function num_(x, a, b) { x = Number(x); return isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : a; }
function check_(d) {
  /* 教員は、学年も番号もなし */
  const m = d && d.me, id = /^[0-9a-f]{32}$/, te = m && m.c === TE && m.g === '' && m.n === 0;
  if (!m || !id.test(d.uid) || !(te || (GR.indexOf(m.g) >= 0 && CL.indexOf(m.c) >= 0 && num_(m.n, 1, NO) === m.n)) || num_(m.y, 2020, 2100) !== m.y || !String(m.name || '').trim()) return null;
  const days = {}, ks = Object.keys(d.days || {});
  if (ks.length > 62) return null;
  ks.forEach(function (k) {
    if (!/^20\d\d-\d\d-\d\d$/.test(k) || !Array.isArray(d.days[k])) return;
    days[k] = d.days[k].slice(0, 80).filter(Array.isArray).map(function (r) { return [/^\d\d:\d\d$/.test(r[0]) ? r[0] : '', num_(r[1], 0, 86400), text_(r[2], 20).replace(/[\/／:：]/g, '・'), text_(r[3], 200), num_(r[4], 0, 5), num_(r[5], 0, 99), r[6] ? 1 : 0]; });
  });
  return { uid: d.uid, me: { g: m.g, c: m.c, n: te ? '' : m.n, y: m.y, name: text_(String(m.name).trim(), 20) }, app: text_(d.app, 20), pl: num_(d.pl, 0, 9999), days: days, drop: (Array.isArray(d.drop) ? d.drop : []).filter(function (x) { return id.test(x); }).slice(0, 5) };
}
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy/MM/dd HH:mm'); }
function sheet_(name, head, form, wide, hide) {
  const b = book_(); let s = b.getSheetByName(name);
  if (!s) {
    s = b.insertSheet(name); form.forEach(function (f, i) { s.getRange(1, i + 1, s.getMaxRows(), 1).setNumberFormat(f); });
    s.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#e7eaef'); s.setFrozenRows(1);
    Object.keys(wide).forEach(function (c) { s.setColumnWidth(Number(c), wide[c]); }); hide.forEach(function (c) { s.hideColumns(c); });
  }
  return s;
}
function roster_() { return sheet_('名簿', ROSTER, FR, { 6: 130, 7: 150, 8: 150 }, [1]); }
function month_(k) { return sheet_('記録 ' + k.slice(0, 7), LOG, FL, { 2: 95, 6: 120, 10: 240, 11: 380, 12: 130 }, [1, 13, 14, 15]); }
/* キー（1列目）が何行目にあるか */
function rows_(s) { const n = s.getLastRow() - 1, o = {}; if (n > 0) s.getRange(2, 1, n, 1).getValues().forEach(function (r, i) { o[r[0]] = i + 2; }); return o; }
/* 書きかえる行はその場で、新しい行は最後にまとめて足す。中身が null の行は消す */
function upsert_(s, set) {
  const at = rows_(s), add = [], del = [];
  Object.keys(set).forEach(function (k) { const v = set[k]; if (v === null) { if (at[k]) del.push(at[k]); } else if (at[k]) s.getRange(at[k], 1, 1, v.length).setValues([v]); else add.push(v); });
  if (add.length) { const r = s.getLastRow() + 1, w = add[0].length; if (s.getMaxRows() < r + add.length) s.insertRowsAfter(s.getMaxRows(), add.length + 200); s.getRange(r, 1, add.length, w).setNumberFormats(add.map(function () { return w === FR.length ? FR : FL; })).setValues(add); }
  del.sort(function (a, b) { return b - a; }).forEach(function (r) { s.deleteRow(r); });
}
function day_(d, k, E) {
  if (!E.length) return null;
  const sj = {}, wk = {}; let sec = 0, set = 0, es = 0, en = 0;
  E.forEach(function (r) { const j = r[2] || '教科なし'; sec += r[1]; sj[j] = (sj[j] || 0) + r[1]; if (r[5] > 0) set++; if (r[4] > 0) { es += r[4]; en++; } if (r[3]) (wk[j] = wk[j] || []).indexOf(r[3]) < 0 && wk[j].push(r[3]); });
  const by = Object.keys(sj).sort(function (a, b) { return sj[b] - sj[a]; });
  return [d.uid + '|' + k, k.replace(/-/g, '/'), d.me.g, d.me.c, d.me.n, d.me.name, Math.round(sec / 60), set, en ? Math.round(es / en * 10) / 10 : '', by.map(function (j) { return j + ' ' + Math.round(sj[j] / 60); }).join(' / '), Object.keys(wk).map(function (j) { return j + '：' + wk[j].join('、'); }).join(' / ').slice(0, 3000), now_(), es, en, JSON.stringify(E)];
}
function save_(d) {
  const ro = roster_(), key = d.uid + '|' + d.me.y, at = rows_(ro)[key], t = now_(), set = {};
  set[key] = [key, d.me.y, d.me.g, d.me.c, d.me.n, d.me.name, at ? String(ro.getRange(at, 7).getValue()) || t : t, t, d.pl, d.app];
  upsert_(ro, set);
  const mo = {}; Object.keys(d.days).forEach(function (k) { (mo[k.slice(0, 7)] = mo[k.slice(0, 7)] || {})[d.uid + '|' + k] = day_(d, k, d.days[k]); });
  Object.keys(mo).forEach(function (m) { upsert_(month_(m), mo[m]); });
  /* 端末の引き継ぎで、番号がかわった前の分を消す */
  if (d.drop.length) book_().getSheets().filter(function (s) { return s.getName() === '名簿' || /^記録 \d{4}-\d\d$/.test(s.getName()); }).forEach(function (s) { const x = {}; Object.keys(rows_(s)).forEach(function (k) { if (d.drop.indexOf(String(k).split('|')[0]) >= 0) x[k] = null; }); upsert_(s, x); });
}

/* ---------- 管理画面 ---------- */
function admin_() {
  const a = String(Session.getActiveUser().getEmail() || '').toLowerCase(); if (!a) return false;
  if (a === String(Session.getEffectiveUser().getEmail() || '').toLowerCase()) return true;
  const s = book_().getSheetByName('設定'); if (!s) return false;
  return s.getRange(2, 1, Math.max(1, s.getLastRow()), 1).getValues().some(function (r) { return String(r[0]).trim().toLowerCase() === a; });
}
function guard_() { if (!admin_()) throw new Error('管理者だけが見られます'); }
function page_() {
  const v = Utilities.formatDate(new Date(), TZ, 'yyyyMMddHH');
  return HtmlService.createHtmlOutput('<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><base target="_top"><link rel="stylesheet" href="' + SITE + 'fonts/ui.css"><link rel="stylesheet" href="' + SITE + 'admin/admin.css?' + v + '"></head><body><div id="app"><p style="padding:24px">読み込んでいます…</p></div><script src="' + SITE + 'admin/admin.js?' + v + '"></script></body></html>').setTitle('Florigen 管理');
}
function doGet() {
  if (admin_()) return page_().addMetaTag('viewport', 'width=device-width, initial-scale=1');
  return HtmlService.createHtmlOutput('<p style="font:17px/1.8 sans-serif;padding:24px">この画面は、管理者だけが見られます。<br>スプレッドシートの持ち主のGoogleアカウントでログインしてから、開き直してください。</p>').setTitle('Florigen 管理').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
/* スプレッドシートのメニューからも開ける（パソコンのとき） */
function onOpen() { SpreadsheetApp.getUi().createMenu('Florigen').addItem('管理画面を開く', 'openAdmin').addToUi(); }
function openAdmin() { SpreadsheetApp.getUi().showModalDialog(page_().setWidth(1180).setHeight(780), 'Florigen 管理'); }
/* 名簿。同じ年度・学年・組・番号の人は、管理画面で1人にまとめる */
function adminRoster() { guard_(); const s = roster_(), n = s.getLastRow() - 1; return { now: now_(), rows: n > 0 ? s.getRange(2, 1, n, ROSTER.length).getValues().map(function (r) { return r.map(String); }) : [] }; }
/* 期間の記録。q={from,to}（'2026-12-01' の形）。くわしい記録はふくめない */
function adminDays(q) {
  guard_(); const out = [];
  each_(q, function (s, n) { s.getRange(2, 1, n, 14).getValues().forEach(function (r) { const k = String(r[0]).split('|'); if (k[1] >= q.from && k[1] <= q.to) out.push([k[0], k[1], Number(r[6]) || 0, Number(r[7]) || 0, String(r[9]), Number(r[12]) || 0, Number(r[13]) || 0]); }); });
  return out;
}
/* 1人分のくわしい記録。q={from,to,uid:[…]} */
function adminOne(q) {
  guard_(); const out = [], id = {}; (q.uid || []).forEach(function (u) { id[u] = 1; });
  each_(q, function (s, n) {
    const hit = []; s.getRange(2, 1, n, 1).getValues().forEach(function (r, i) { const k = String(r[0]).split('|'); if (id[k[0]] && k[1] >= q.from && k[1] <= q.to) hit.push([i + 2, k[1]]); });
    if (!hit.length) return; const a = hit[0][0], z = hit[hit.length - 1][0];
    if (z - a < 4000) { const V = s.getRange(a, 15, z - a + 1, 1).getValues(); hit.forEach(function (h) { out.push([h[1], String(V[h[0] - a][0])]); }); }
    else hit.forEach(function (h) { out.push([h[1], String(s.getRange(h[0], 15).getValue())]); });
  });
  return out;
}
function each_(q, f) {
  if (!/^\d{4}-\d\d-\d\d$/.test(q.from) || !/^\d{4}-\d\d-\d\d$/.test(q.to)) throw new Error('期間が正しくありません');
  book_().getSheets().forEach(function (s) { const m = /^記録 (\d{4}-\d\d)$/.exec(s.getName()); if (m && m[1] >= q.from.slice(0, 7) && m[1] <= q.to.slice(0, 7) && s.getLastRow() > 1) f(s, s.getLastRow() - 1); });
}
