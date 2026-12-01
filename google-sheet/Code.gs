/**
 * Ntombizodwa's 50th — RSVP receiver
 * Standalone Apps Script (script.new) that writes into the RSVP sheet below, deployed as a Web app.
 * If you ever use a different sheet, change SPREADSHEET_ID to the long ID in that sheet's URL.
 *
 * - Saves each RSVP as a row in the "RSVPs" tab.
 * - If the same person replies again (same phone number, or same name when no phone),
 *   their row is UPDATED instead of duplicated — their latest answer counts.
 * - A "Summary" tab shows live totals.
 */

const SPREADSHEET_ID = '1XEUj2lN2n5Antn0gEQXi0SyGiocH0W57gvillJzMxWs'; // "Ntombizodwa 50th - RSVPs"
const SHEET_NAME = 'RSVPs';
const SUMMARY_NAME = 'Summary';
const HEADERS = ['Last updated', 'Name', 'Phone', 'Attending', 'Message', 'Times replied', 'First replied'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // simple spam guard: hidden "website" field must be empty, name required
    if (data.website) return json({ ok: true });
    const name = clean(data.name, 80);
    if (!name) return json({ ok: false, error: 'name required' });
    const phone = clean(data.phone, 30);
    const phoneCell = phone ? (phone.startsWith("'") ? phone : "'" + phone) : '';
    const attending = data.attending === 'yes' ? 'Yes' : 'No';
    const message = clean(data.message, 1000);
    const now = new Date();

    const sh = setup_();
    const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.length).getValues() : [];
    const key = phone ? 'p:' + normPhone(phone) : 'n:' + name.toLowerCase();

    let found = -1;
    for (let i = 0; i < rows.length; i++) {
      const rk = rows[i][2] ? 'p:' + normPhone(String(rows[i][2])) : 'n:' + String(rows[i][1]).toLowerCase();
      if (rk === key) { found = i; break; }
    }

    if (found >= 0) {
      const r = found + 2;
      const times = (Number(rows[found][5]) || 1) + 1;
      sh.getRange(r, 1, 1, 6).setValues([[now, name, phoneCell || rows[found][2], attending, message || rows[found][4], times]]);
    } else {
      sh.appendRow([now, name, phoneCell, attending, message, 1, now]);
    }
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Visiting the web app URL in a browser shows this — handy to check it's live.
function doGet() {
  return json({ ok: true, message: 'RSVP receiver is running' });
}

// Run this once from the editor (select "setup" → Run) to create the tabs.
function setup() { setup_(); }

function setup_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME, 0);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#9e1620').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('dd mmm yyyy HH:mm');
    sh.getRange('G:G').setNumberFormat('dd mmm yyyy HH:mm');
    sh.setColumnWidths(1, 1, 150); sh.setColumnWidth(2, 200); sh.setColumnWidth(3, 140);
    sh.setColumnWidth(4, 90); sh.setColumnWidth(5, 320); sh.setColumnWidth(6, 100); sh.setColumnWidth(7, 150);
    const rule1 = SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Yes').setBackground('#d9f2e1').setRanges([sh.getRange('D2:D')]).build();
    const rule2 = SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('No').setBackground('#f8d7da').setRanges([sh.getRange('D2:D')]).build();
    sh.setConditionalFormatRules([rule1, rule2]);
  }
  let sum = ss.getSheetByName(SUMMARY_NAME);
  if (!sum) {
    sum = ss.insertSheet(SUMMARY_NAME, 1);
    sum.getRange('A1:B1').setValues([["Ntombizodwa's 50th — RSVP summary", '']]).setFontWeight('bold').setFontSize(14);
    sum.getRange('A3:B6').setValues([
      ['Coming', `=COUNTIF(${SHEET_NAME}!D2:D,"Yes")`],
      ['Not coming', `=COUNTIF(${SHEET_NAME}!D2:D,"No")`],
      ['Total replies', `=COUNTA(${SHEET_NAME}!B2:B)`],
      ['Last reply', `=IFERROR(TEXT(MAX(${SHEET_NAME}!A2:A),"dd mmm yyyy HH:mm"),"—")`]
    ]);
    sum.getRange('A3:A6').setFontWeight('bold');
    sum.getRange('B3:B5').setFontSize(16);
    sum.setColumnWidth(1, 160); sum.setColumnWidth(2, 180);
  }
  // remove the default empty "Sheet1" if present
  const s1 = ss.getSheetByName('Sheet1');
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(s1);
  return sh;
}

function clean(v, max) { return String(v || '').replace(/[\r\n]+/g, ' ').trim().replace(/^[=+\-@]/, "'$&").slice(0, max); }
function normPhone(p) { let d = String(p).replace(/\D/g, ''); if (d.startsWith('27')) d = '0' + d.slice(2); return d; }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
