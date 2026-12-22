/**
 * KM Trading Academy — student access backend (Google Apps Script)
 * ==================================================================
 * Zero-cost backend for courses.html. It keeps the student list in a
 * Google Sheet and hands out the lessons ONLY to students whose Status
 * is "Approved".
 *
 * The lessons live in a second Apps Script file, "Lessons" (Lessons.gs),
 * which is kept private and is NOT in the public GitHub repo. That is
 * what makes the lock real: courses.html contains no lesson text at all,
 * so there is nothing to read in the page source.
 *
 * SETUP (once, ~5 minutes)
 * 1. Create a Google Sheet (e.g. "KM Academy Students").
 * 2. Extensions → Apps Script. Replace the default code with this file (Code.gs).
 * 3. Click "+" → Script → name it "Lessons" and paste Lessons.gs into it.
 * 4. Choose the function "setup" in the toolbar and press Run once.
 *    Allow the permissions. This creates the "Students" tab with headers,
 *    a Status dropdown (Pending / Approved / Rejected) and colours.
 * 5. Deploy → New deployment → type "Web app"
 *      Execute as: Me
 *      Who has access: Anyone
 *    Copy the Web app URL (ends with /exec).
 * 6. Paste that URL into APPS_SCRIPT_URL at the top of courses.js.
 *
 * DAILY USE
 * - New requests appear in the "Students" tab with Status = Pending.
 * - Change Status to "Approved" → that Gmail can log in right away.
 * - Optional: type a PIN in the AccessCode column. If it is filled, the
 *   student must enter that PIN too (recommended: stops anyone who only
 *   knows the Gmail address). Leave it empty for Gmail-only login.
 * - Change Status to "Rejected" (or delete the row) to remove access.
 *   Every visit is re-checked, so removal takes effect on the next load.
 *
 * AFTER EDITING Code.gs OR Lessons.gs
 * Deploy → Manage deployments → ✏️ Edit → Version: "New version" → Deploy.
 * (The /exec URL stays the same.)
 *
 * OPTIONAL SETTINGS  (Project Settings ⚙️ → Script properties)
 *   NOTIFY_EMAIL : your email — get a mail for every new access request.
 *   ADMIN_EMAILS : comma-separated Gmail list for admin preview login.
 *   ADMIN_PIN    : PIN required for ADMIN_EMAILS (admin login is disabled
 *                  until this is set). Use this to preview the portal on
 *                  the live site without adding yourself to the sheet.
 */

var SHEET_NAME = 'Students';
var HEADERS = ['Timestamp', 'Name', 'Gmail', 'Phone', 'Experience', 'Status', 'AccessCode'];
var COL = { time: 0, name: 1, gmail: 2, phone: 3, exp: 4, status: 5, code: 6 };
var STATUSES = ['Pending', 'Approved', 'Rejected'];
var EXPERIENCE = ['Beginner', 'Intermediate', 'Advanced'];
var GMAIL_ONLY = true;          // set false to accept any email address
var MAX_LOGIN_TRIES = 8;        // wrong PIN attempts per email ...
var LOCK_MINUTES = 15;          // ... within this many minutes

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action === 'visit' || action === 'visits') return json_({ ok: true, count: visits_(action === 'visit') });
  return json_({ ok: true, service: 'km-trading-academy' });
}

/* website visit counter (header) — 'visit' adds one, 'visits' only reads */
function visits_(add) {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  var locked = add && lock.tryLock(5000);
  try {
    var n = Number(props.getProperty('VISITS') || 0);
    if (locked) props.setProperty('VISITS', String(++n));
    return n;
  } finally {
    if (locked) lock.releaseLock();
  }
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'bad_request' });
  }
  try {
    if (req.action === 'register') return json_(register_(req));
    if (req.action === 'login') return json_(login_(req));
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

/* ---------------- request access ---------------- */
function register_(req) {
  if (req.website) return { ok: true, status: 'Pending' };   // honeypot: bots fill hidden fields
  var name = clean_(req.name, 80);
  var gmail = normEmail_(req.gmail);
  var phone = clean_(req.phone, 60);
  var exp = EXPERIENCE.indexOf(req.experience) >= 0 ? req.experience : '';

  if (name.length < 2) return { ok: false, error: 'name' };
  if (!validEmail_(gmail)) return { ok: false, error: 'gmail' };
  if (phone.length < 5) return { ok: false, error: 'phone' };
  if (!exp) return { ok: false, error: 'experience' };

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = sheet_();
    var found = findStudent_(sheet, gmail);
    if (found) return { ok: true, duplicate: true, status: statusOf_(found.row) };
    sheet.appendRow([new Date(), safe_(name), gmail, safe_(phone), exp, 'Pending', '']);
  } finally {
    lock.releaseLock();
  }
  notify_(name, gmail, phone, exp);
  return { ok: true, status: 'Pending' };
}

/* ---------------- login / verify ---------------- */
function login_(req) {
  var gmail = normEmail_(req.gmail);
  var code = String(req.code || '').trim();
  if (!validEmail_(gmail)) return { ok: false, error: 'gmail' };

  var cache = CacheService.getScriptCache();
  var key = 'tries:' + gmail;
  var tries = Number(cache.get(key) || 0);
  if (tries >= MAX_LOGIN_TRIES) return { ok: true, approved: false, reason: 'locked' };

  // Admin preview: ADMIN_EMAILS + ADMIN_PIN script properties.
  var props = PropertiesService.getScriptProperties();
  var adminPin = String(props.getProperty('ADMIN_PIN') || '').trim();
  var admins = String(props.getProperty('ADMIN_EMAILS') || '').toLowerCase().split(',').map(function (s) { return s.trim(); });
  if (adminPin && admins.indexOf(gmail) >= 0) {
    if (code === adminPin) return { ok: true, approved: true, name: 'Admin', admin: true, course: getCourse_() };
    cache.put(key, String(tries + 1), LOCK_MINUTES * 60);
    return { ok: true, approved: false, reason: 'code' };
  }

  var found = findStudent_(sheet_(), gmail);
  if (!found) return { ok: true, approved: false, reason: 'notfound' };
  var status = statusOf_(found.row);
  if (status === 'Rejected') return { ok: true, approved: false, reason: 'rejected' };
  if (status !== 'Approved') return { ok: true, approved: false, reason: 'pending' };

  var need = String(found.row[COL.code] || '').trim();
  if (need && need !== code) {
    cache.put(key, String(tries + 1), LOCK_MINUTES * 60);
    return { ok: true, approved: false, reason: 'code' };
  }
  cache.remove(key);
  return { ok: true, approved: true, name: String(found.row[COL.name] || ''), course: getCourse_() };
}

/* ---------------- helpers ---------------- */
function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) { setup(); sh = ss.getSheetByName(SHEET_NAME); }
  return sh;
}

function findStudent_(sheet, gmail) {
  var values = sheet.getDataRange().getValues();
  for (var i = values.length - 1; i >= 1; i--) {           // newest row wins
    if (normEmail_(values[i][COL.gmail]) === gmail) return { index: i + 1, row: values[i] };
  }
  return null;
}

function statusOf_(row) {
  var s = String(row[COL.status] || '').trim().toLowerCase();
  if (s === 'approved') return 'Approved';
  if (s === 'rejected') return 'Rejected';
  return 'Pending';
}

function normEmail_(v) { return String(v || '').trim().toLowerCase(); }

function validEmail_(e) {
  if (e.length > 120) return false;
  return GMAIL_ONLY
    ? /^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/.test(e)
    : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

function clean_(v, max) { return String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); }

// Stop text that starts with = + - @ from being run as a spreadsheet formula.
function safe_(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }

function notify_(name, gmail, phone, exp) {
  var to = PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL');
  if (!to) return;
  try {
    MailApp.sendEmail(to, 'New Trading Academy request: ' + name,
      'Name: ' + name + '\nGmail: ' + gmail + '\nPhone/Telegram: ' + phone + '\nExperience: ' + exp +
      '\n\nOpen the sheet and set Status to Approved to give access:\n' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  } catch (err) { console.warn('notify failed', err); }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the Apps Script editor. Safe to run again. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#1c1208').setFontColor('#ecd69c');
  sh.setFrozenRows(1);
  sh.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm');
  sh.getRange('G:G').setNumberFormat('@');               // keep PINs like 0042 as text
  var status = sh.getRange(2, COL.status + 1, sh.getMaxRows() - 1, 1);
  status.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  var rules = [
    ['Approved', '#d9f7e3', '#11633a'],
    ['Pending', '#fff4d6', '#7a5600'],
    ['Rejected', '#fde0e0', '#8f1d1d']
  ].map(function (r) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(r[0]).setBackground(r[1]).setFontColor(r[2]).setRanges([status]).build();
  });
  sh.setConditionalFormatRules(rules);
  sh.setColumnWidths(1, HEADERS.length, 160);
}
