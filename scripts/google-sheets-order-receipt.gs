const RECEIPT_NOTE_PREFIX = "SELEVEN_RECEIPT_V1:";
const ORDER_VIEW_HEADERS = ["ID", "SẢN PHẨM", "THÔNG TIN KHÁCH HÀNG", "THANH TOÁN", "TRẠNG THÁI", "MÃ ĐƠN"];

// Legacy A:E, intermediate E:I, or final G:K. The displayed ID in A and
// manually entered code in F are separate from the canonical purchase snapshot.
function orderStorageColumn_(sheet) {
  const headers = sheet.getRange(1,1,1,7).getDisplayValues()[0];
  const key = value => String(value || "").trim().toUpperCase();
  if (["ID","MÃ ĐƠN","ID HỆ THỐNG"].includes(key(headers[6]))) return 7;
  if (["ID","MÃ ĐƠN"].includes(key(headers[5])) && !key(headers[0])) return 6;
  if (["ID","MÃ ĐƠN"].includes(key(headers[4]))) return 5;
  if (key(headers[0]) === "ID") return 1;
  throw Error("Order sheet header is not recognized");
}
function orderIdRange_(sheet) {
  const last = sheet.getLastRow();
  return last > 1 ? sheet.getRange(2,orderStorageColumn_(sheet),last-1,1) : null;
}
function orderRawRange_(sheet,row,count=1) {
  return sheet.getRange(row,orderStorageColumn_(sheet),count,5);
}
function parsedReceipt_(notes,id) {
  const json = (notes || []).filter(note => note.startsWith(RECEIPT_NOTE_PREFIX)).map(note => note.slice(RECEIPT_NOTE_PREFIX.length)).join("");
  if (!json) return null;
  const parsed = JSON.parse(json);
  return parsed.orderId === id ? parsed : null;
}

function saveReceiptSnapshot(sheet, rowNumber, receipt) {
  const json = JSON.stringify(receipt);
  if (json.length > 150000) return;
  const notes = Array.from({length: 5}, (_, i) => {
    const chunk = json.slice(i * 40000, (i + 1) * 40000);
    return chunk ? RECEIPT_NOTE_PREFIX + chunk : "";
  });
  orderRawRange_(sheet,rowNumber).setNotes([notes]);
}

function lookupOrderReceipt(ss, request) {
  const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if (!expected || request.secret !== expected || typeof request.orderId !== "string" || !/^([A-Z][0-9]){4}$/.test(request.orderId)) return jsonOutput({ok: false});
  const orders = ss.getSheetByName("Order");
  if (!orders || orders.getLastRow() < 2) return jsonOutput({ok: false});
  const cell = orderIdRange_(orders).createTextFinder(request.orderId).matchEntireCell(true).findNext();
  if (!cell) return jsonOutput({ok: false});
  const range = orderRawRange_(orders,cell.getRow());
  const row = range.getDisplayValues()[0];
  const phone = verifyOrderGrant_(request.grant, expected);
  const stored = (String(row[3]).split(/\r?\n/)[1] || "").replace(/[^0-9]/g, "");
  if (!phone || phone !== stored) return jsonOutput({ok: false});
  let receipt = null;
  try {
    const json = range.getNotes()[0].filter(note => note.startsWith(RECEIPT_NOTE_PREFIX)).map(note => note.slice(RECEIPT_NOTE_PREFIX.length)).join("");
    if (json) { const parsed = JSON.parse(json); if (parsed.orderId === request.orderId) receipt = parsed; }
  } catch (error) {}
  if(receipt && String(receipt.order?.phone || "").replace(/[^0-9]/g, "") !== stored) return jsonOutput({ok:false});
  if(receipt)delete receipt.admin;
  return jsonOutput({ok: true, row: row, receipt: receipt});
}


function orderGrantSignature_(payload, secret) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature("order-grant:v1:" + payload, secret)).replace(/=+$/, "");
}
function verifyOrderGrant_(grant, secret) {
  if (typeof grant !== "string" || !/^0[0-9]{9}\.[0-9]{10}\.[A-Za-z0-9_-]{43}$/.test(grant)) return "";
  const parts = grant.split(".");
  const expected = orderGrantSignature_(parts[0] + "." + parts[1], secret);
  let diff = 0;
  for (let i=0; i<expected.length; i++) diff |= expected.charCodeAt(i) ^ parts[2].charCodeAt(i);
  return !diff && Number(parts[1]) > Math.floor(Date.now()/1000) ? parts[0] : "";
}

// Phone lookup returns matching codes and a short-lived grant for their details.
function listOrderIdsByPhone(ss, request) {
  const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if (!expected || request.secret !== expected || !/^0[0-9]{9}$/.test(String(request.phone || ""))) return jsonOutput({ok:false});
  const orders = ss.getSheetByName("Order");
  if (!orders || orders.getLastRow() < 2) return jsonOutput({ok:true, orderIds:[]});
  const n = orders.getLastRow() - 1;
  const column = orderStorageColumn_(orders);
  const codes = orders.getRange(2, column, n, 1).getDisplayValues();
  const customers = orders.getRange(2, column + 3, n, 1).getDisplayValues();
  const ids = [];
  for (let i=0; i<n; i++) {
    const phone = (String(customers[i][0]).split(/\r?\n/)[1] || "").replace(/[^0-9]/g, "");
    const id = codes[i][0];
    if (phone === request.phone && /^([A-Z][0-9]){4}$/.test(id)) ids.push(id);
  }
  const payload = request.phone + "." + (Math.floor(Date.now()/1000) + 900);
  const grant = payload + "." + orderGrantSignature_(payload, expected);
  return jsonOutput({ok:true, orderIds: [...new Set(ids)].reverse(), grant});
}

function formatOrderHeader(ss, request) {
  const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if (!expected || request.secret !== expected) return jsonOutput({ok:false});
  const product = ss.getSheetByName("Product"), order = ss.getSheetByName("Order");
  if (!product || !order) return jsonOutput({ok:false});
  const storage=orderStorageColumn_(order),width=storage===7?6:5;
  const sourceColors = product.getRange(1,1,1,width).getBackgrounds();
  const header = order.getRange(1,1,1,width);
  header.setValues([storage===7?ORDER_VIEW_HEADERS:storage===5?ORDER_VIEW_HEADERS.slice(1):["ID","SẢN PHẨM","HÌNH THỨC THANH TOÁN","THÔNG TIN KHÁCH HÀNG","GHI CHÚ"]]);
  header.setBackgrounds(sourceColors);
  header.setFontWeight("bold");
  SpreadsheetApp.flush();
  return jsonOutput({ok:true, titles:header.getDisplayValues()[0], match:JSON.stringify(header.getBackgrounds())===JSON.stringify(sourceColors)});
}


// Private shop management: exact rows with receipt snapshots, after server-secret check.
function listShopOrders(ss, request) {
  const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if (!expected || request.secret !== expected) return jsonOutput({ok:false});
  const sheet = ss.getSheetByName("Order");
  const pageSize = 25;
  const page = Math.max(1, Math.min(10000, Math.floor(Number(request.page) || 1)));
  const lastRow = sheet ? sheet.getLastRow() : 0;
  if (lastRow < 2) return jsonOutput({ok:true, orders:[], total:0, page:page, pageSize:pageSize});
  const column = orderStorageColumn_(sheet);
  const range = sheet.getRange(2,column,lastRow-1,5);
  const rows = range.getDisplayValues();
  const codes=column===7?sheet.getRange(2,6,lastRow-1,1).getDisplayValues():[];
  const query = String(request.query || "").trim().toLowerCase().slice(0,100);
  const ids = [];
  for (let i=rows.length-1; i>=0; i--) {
    const row=rows[i];
    if (!/^([A-Z][0-9]){4}$/.test(row[0])) continue;
    const stage = String(row[2]).split("\nTrạng thái: ")[1] || "Đang Xử Lí";
    if (request.stage && stage !== request.stage) continue;
    if (query && ![row[0],row[1],row[3],row[4]].some(value=>String(value).toLowerCase().includes(query))) continue;
    ids.push(i);
  }
  const selected = ids.slice((page-1)*pageSize,page*pageSize);
  // Group nearby matches and bound memory even for sparse search results.
  const notesByRow = new Map();
  for (let start = 0; start < selected.length;) {
    const high = selected[start];
    let end = start + 1;
    while (end < selected.length && high - selected[end] < pageSize) end++;
    const low = selected[end - 1];
    const notes = sheet.getRange(low + 2, column, high - low + 1, 5).getNotes();
    for (let j = start; j < end; j++) notesByRow.set(selected[j], notes[selected[j] - low]);
    start = end;
  }
  const orders = selected.map(i=>{
    const row=rows[i];
    let receipt=null;
    try {
      const notes=notesByRow.get(i);
      const json=notes.filter(note=>note.startsWith(RECEIPT_NOTE_PREFIX)).map(note=>note.slice(RECEIPT_NOTE_PREFIX.length)).join("");
      if (json) { const parsed=JSON.parse(json); if (parsed.orderId===row[0]) receipt=parsed; }
    } catch (error) {}
    const version=receipt?.admin?.version || "";
    if(receipt)delete receipt.admin;
    return {row,receipt,version,...(column===7?{shippingCode:String(codes[i]?.[0]||"")}:{})};
  });
  return jsonOutput({ok:true, orders:orders, total:ids.length, page:page, pageSize:pageSize});
}

// Admin sessions are shared by the website and the Apps Script API.
function liveSessions(props) {
  const sessions = JSON.parse(props.getProperty("SHOP_TOTP_SESSIONS") || "{}");
  for (const id of Object.keys(sessions)) if (sessions[id] <= Date.now()) delete sessions[id];
  return sessions;
}
function dispatchShopSecurity(request) {
  if (!["logoutShop", "logoutAllShop", "checkShopSession"].includes(request.action)) return null;
  const props = PropertiesService.getScriptProperties();
  const secret = props.getProperty("ORDER_WEBHOOK_SECRET");
  if (!secret || request.secret !== secret) return jsonOutput({ok:false});
  const sessions = liveSessions(props), id = request.sessionId;
  if (!/^[a-f0-9]{32}$/.test(id) || !sessions[id]) return jsonOutput({ok:false});
  if (request.action !== "checkShopSession") {
    delete sessions[id];
    props.setProperty("SHOP_TOTP_SESSIONS", JSON.stringify(request.action === "logoutAllShop" ? {} : sessions));
  }
  return jsonOutput({ok:true, sessionId:id});
}
function totpKeyBytes_(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  if (typeof secret === "string") secret = secret.trim().toUpperCase();
  if (typeof secret !== "string" || !/^[A-Z2-7]{32,128}$/.test(secret)) return null;
  let bits = 0, value = 0;
  const bytes = [];
  for (const ch of secret) {
    value = (value << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) { bits -= 8; bytes.push((value >>> bits) & 255); }
  }
  return bytes.map(b => b > 127 ? b - 256 : b);
}
function totpCode_(key, step) {
  const counter = Array(8).fill(0);
  for (let i = 7; i >= 0; i--) { counter[i] = (step % 256) > 127 ? (step % 256) - 256 : step % 256; step = Math.floor(step / 256); }
  const mac = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, counter, key).map(b => b & 255);
  const offset = mac[mac.length - 1] & 15;
  const value = ((mac[offset] & 127) << 24) | (mac[offset+1] << 16) | (mac[offset+2] << 8) | mac[offset+3];
  return String(value % 1000000).padStart(6, "0");
}
// Called under the script lock by doPost. A code can be used only once.
function totpLogin_(code, sessionId) {
  const props = PropertiesService.getScriptProperties();
  const key = totpKeyBytes_(props.getProperty("SHOP_TOTP_SECRET"));
  if (!key) return {ok:false, status:503, message:"Chưa thiết lập Google Authenticator."};
  if (typeof sessionId !== "string" || !/^[a-f0-9]{32}$/.test(sessionId)) return {ok:false, status:400};
  const limitKey = "SHOP_TOTP_FAILURES", lockMs = 5 * 60 * 1000;
  const now = Date.now();
  let failures = JSON.parse(props.getProperty(limitKey) || "{}");
  if (!failures.until || failures.until <= now) failures = {count:0};
  if (failures.count >= 3) return {ok:false, status:429, message:"Đã khóa 5 phút. Vui lòng thử lại sau."};
  const recordFailure = () => {
    props.setProperty(limitKey, JSON.stringify({count:(failures.count || 0) + 1, until:now + lockMs}));
    return {ok:false, status:401, message:"Mã Không Chính Xác"};
  };
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return recordFailure();
  const current = Math.floor(Date.now() / 30000);
  const last = Number(props.getProperty("SHOP_TOTP_LAST_STEP") || 0);
  let matched = -1;
  for (const step of [current, current - 1, current + 1]) {
    const expected = totpCode_(key, step);
    let diff = 0;
    for (let i = 0; i < 6; i++) diff |= expected.charCodeAt(i) ^ code.charCodeAt(i);
    if (!diff && step > last) matched = step;
  }
  if (matched < 0) return recordFailure();
  props.setProperty("SHOP_TOTP_LAST_STEP", String(matched));
  const sessions = liveSessions(props);
  if (Object.keys(sessions).length >= 50) delete sessions[Object.keys(sessions)[0]];
  sessions[sessionId] = Date.now() + 28800000;
  props.setProperty("SHOP_TOTP_SESSIONS", JSON.stringify(sessions));
  props.deleteProperty(limitKey);
  return {ok:true, authorized:true, sessionId};
}
