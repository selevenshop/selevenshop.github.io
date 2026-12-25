// Merge these helpers into SELEVEN_API (deployed as version 11).
// Inside existing doPost after parsing request AND acquiring the script lock:
// const securityResult = dispatchShopSecurity(request);
// if (securityResult) return securityResult;
// if (request.action === "getOrderReceipt") return lookupOrderReceipt(ss, request);
// if (request.action === "listOrderIdsByPhone") return listOrderIdsByPhone(ss, request);
// if (request.action === "requestShopOtp") return requestShopOtp(request);
// if (request.action === "verifyShopOtp") return verifyShopOtp(request);
// if (request.action === "listShopOrders") return listShopOrders(ss, request);
// if (request.action === "formatOrderHeader") return formatOrderHeader(ss, request);
// After writing the five order columns and before SpreadsheetApp.flush():
// if (request.receipt && request.receipt.orderId === row[0]) saveReceiptSnapshot(orders, last + 1, request.receipt);
// After SpreadsheetApp.flush() for a newly inserted order: sendShopOrderNotification(row);
// For product mutations, verify request.secret before writing.
// Keep the existing script lock and jsonOutput helper. Never expose Order via doGet.
const RECEIPT_NOTE_PREFIX = "SELEVEN_RECEIPT_V1:";
function saveReceiptSnapshot(sheet, rowNumber, receipt) {
  const json = JSON.stringify(receipt);
  if (json.length > 150000) return;
  const notes = Array.from({length: 5}, (_, i) => {
    const chunk = json.slice(i * 40000, (i + 1) * 40000);
    return chunk ? RECEIPT_NOTE_PREFIX + chunk : "";
  });
  sheet.getRange(rowNumber, 1, 1, 5).setNotes([notes]);
}

function lookupOrderReceipt(ss, request) {
  const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if (!expected || request.secret !== expected || typeof request.orderId !== "string" || !/^([A-Z][0-9]){4}$/.test(request.orderId)) return jsonOutput({ok: false});
  const orders = ss.getSheetByName("Order");
  if (!orders || orders.getLastRow() < 2) return jsonOutput({ok: false});
  const cell = orders.getRange(2, 1, orders.getLastRow() - 1, 1).createTextFinder(request.orderId).matchEntireCell(true).findNext();
  if (!cell) return jsonOutput({ok: false});
  const range = orders.getRange(cell.getRow(), 1, 1, 5);
  const row = range.getDisplayValues()[0];
  if (request.authorized !== true) {
    const cache = CacheService.getScriptCache();
    const key = "order-phone-attempts:" + request.orderId;
    const count = Number(cache.get(key) || 0);
    if (count >= 5) return jsonOutput({ok: false});
    const entered = String(request.phone || "").replace(/[^0-9]/g, "");
    const stored = (String(row[3]).split(/\r?\n/)[1] || "").replace(/[^0-9]/g, "");
    if (!stored || entered !== stored) {
      cache.put(key, String(count + 1), 600);
      return jsonOutput({ok: false});
    }
    cache.remove(key);
  }
  let receipt = null;
  try {
    const json = range.getNotes()[0].filter(note => note.startsWith(RECEIPT_NOTE_PREFIX)).map(note => note.slice(RECEIPT_NOTE_PREFIX.length)).join("");
    if (json) { const parsed = JSON.parse(json); if (parsed.orderId === request.orderId) receipt = parsed; }
  } catch (error) {}
  return jsonOutput({ok: true, row: row, receipt: receipt});
}


// Phone lookup returns only matching order codes, never access grants or customer info.
function listOrderIdsByPhone(ss, request) {
  const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if (!expected || request.secret !== expected || !/^0[0-9]{9}$/.test(String(request.phone || ""))) return jsonOutput({ok:false});
  const orders = ss.getSheetByName("Order");
  if (!orders || orders.getLastRow() < 2) return jsonOutput({ok:true, orderIds:[]});
  const n = orders.getLastRow() - 1;
  const codes = orders.getRange(2, 1, n, 1).getDisplayValues();
  const customers = orders.getRange(2, 4, n, 1).getDisplayValues();
  const ids = [];
  for (let i=0; i<n; i++) {
    const phone = (String(customers[i][0]).split(/\r?\n/)[1] || "").replace(/[^0-9]/g, "");
    const id = codes[i][0];
    if (phone === request.phone && /^([A-Z][0-9]){4}$/.test(id)) ids.push(id);
  }
  return jsonOutput({ok:true, orderIds: [...new Set(ids)].reverse()});
}

function formatOrderHeader(ss, request) {
  const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if (!expected || request.secret !== expected) return jsonOutput({ok:false});
  const product = ss.getSheetByName("Product"), order = ss.getSheetByName("Order");
  if (!product || !order) return jsonOutput({ok:false});
  const sourceColors = product.getRange(1,1,1,5).getBackgrounds();
  const header = order.getRange(1,1,1,5);
  header.setValues([["ID","SẢN PHẨM","HÌNH THỨC THANH TOÁN","THÔNG TIN KHÁCH HÀNG","GHI CHÚ"]]);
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
  if (!sheet || sheet.getLastRow() < 2) return jsonOutput({ok:true, orders:[], total:0, page:page, pageSize:pageSize});
  const range = sheet.getRange(2,1,sheet.getLastRow()-1,5);
  const rows = range.getDisplayValues();
  const query = String(request.query || "").trim().toLowerCase().slice(0,100);
  const ids = [];
  for (let i=rows.length-1; i>=0; i--) {
    const row=rows[i];
    if (!/^([A-Z][0-9]){4}$/.test(row[0])) continue;
    if (query && ![row[0],row[3]].some(value=>String(value).toLowerCase().includes(query))) continue;
    ids.push(i);
  }
  const orders = ids.slice((page-1)*pageSize,page*pageSize).map(i=>{
    const row=rows[i];
    let receipt=null;
    try {
      const notes=sheet.getRange(i+2,1,1,5).getNotes()[0];
      const json=notes.filter(note=>note.startsWith(RECEIPT_NOTE_PREFIX)).map(note=>note.slice(RECEIPT_NOTE_PREFIX.length)).join("");
      if (json) { const parsed=JSON.parse(json); if (parsed.orderId===row[0]) receipt=parsed; }
    } catch (error) {}
    return {row:row,receipt:receipt};
  });
  return jsonOutput({ok:true, orders:orders, total:ids.length, page:page, pageSize:pageSize});
}

// Shop authentication and new-order notifications, fixed to the owner's inbox.
// Deploy only after the script owner authorizes MailApp's send-only scope.
function shopEmail() {
  const email=PropertiesService.getScriptProperties().getProperty("SHOP_ADMIN_EMAIL");
  if(!email) throw Error("Missing SHOP_ADMIN_EMAIL");
  return email;
}

// Call inside the existing script lock. Unknown actions continue to product/order handling.
function dispatchShopSecurity(request) {
  const props=PropertiesService.getScriptProperties();
  const secret=props.getProperty("ORDER_WEBHOOK_SECRET");
  if(!secret || request.secret!==secret)return jsonOutput({ok:false});
  if(request.action==="requestShopOtp")return requestShopOtp(request);
  if(request.action==="verifyShopOtp")return verifyShopOtp(request);
  if(!["logoutShop","logoutAllShop","checkShopSession"].includes(request.action))return null;
  const sessions=liveSessions(props);
  const id=request.sessionId;
  if(!/^[a-f0-9]{32}$/.test(id)||!sessions[id])return jsonOutput({ok:false});
  if(request.action!=="checkShopSession"){
    delete sessions[id];
    props.setProperty("SHOP_SESSIONS",JSON.stringify(request.action==="logoutAllShop"?{}:sessions));
    console.info(request.action);
  }
  return jsonOutput({ok:true,sessionId:id});
}
function liveSessions(props){
  const sessions=JSON.parse(props.getProperty("SHOP_SESSIONS")||"{}");
  for(const id of Object.keys(sessions))if(sessions[id]<=Date.now())delete sessions[id];
  return sessions;
}
function shopOtpDigest(code, challengeId, secret) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(code + ":" + challengeId, secret));
}
function requestShopOtp(request) {
  const props=PropertiesService.getScriptProperties();
  const secret=props.getProperty("ORDER_WEBHOOK_SECRET");
  if (!secret || request.secret!==secret || !/^[a-f0-9]{32}$/.test(String(request.challengeId||"")) || !/^\d{6}$/.test(String(request.code||""))) return jsonOutput({ok:false});
  const now=Date.now();
  const history=JSON.parse(props.getProperty("SHOP_OTP_SEND_HISTORY_V1")||"[]").filter(t=>now-t<86400000);
  const last=history.length?history[history.length-1]:0;
  const hour=history.filter(t=>now-t<3600000);
  if(now-last<60000) return jsonOutput({ok:false,retryAfter:Math.ceil((60000-(now-last))/1000)});
  if(hour.length>=5) return jsonOutput({ok:false,retryAfter:Math.ceil((3600000-(now-hour[0]))/1000)});
  if(history.length>=20) return jsonOutput({ok:false,retryAfter:Math.ceil((86400000-(now-history[0]))/1000)});
  const cache=CacheService.getScriptCache();
  const key="shop-otp:"+request.challengeId;
  if(MailApp.getRemainingDailyQuota()<1) return jsonOutput({ok:false});
  cache.put(key,JSON.stringify({hash:shopOtpDigest(request.code,request.challengeId,secret),expires:now+300000,attempts:0,newDevice:request.newDevice===true}),300);
  try {
    MailApp.sendEmail(shopEmail(),"Seleven | Mã đăng nhập", "Mã Đăng Nhập Seleven : "+request.code+"\nThời Hạn : "+Utilities.formatDate(new Date(now+300000),"Asia/Ho_Chi_Minh","HH:mm:ss dd/MM/yyyy")+"\nSố Lần Nhận Mã & Thông Báo Đơn Hàng Còn Lại : "+Math.max(0,MailApp.getRemainingDailyQuota()-1)+"/100");
    if(/^[a-f0-9]{32}$/.test(request.previous||""))cache.remove("shop-otp:"+request.previous);
    props.setProperty("SHOP_OTP_SEND_HISTORY_V1",JSON.stringify([...history,now]));
  }catch(error){cache.remove(key);return jsonOutput({ok:false});}
  return jsonOutput({ok:true});
}

function verifyShopOtp(request) {
  const secret=PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if(!secret||request.secret!==secret||!/^[a-f0-9]{32}$/.test(String(request.challengeId||""))||!/^\d{6}$/.test(String(request.code||""))) return jsonOutput({ok:false});
  const cache=CacheService.getScriptCache(),key="shop-otp:"+request.challengeId;
  const raw=cache.get(key);
  if(!raw) return jsonOutput({ok:false});
  const item=JSON.parse(raw);
  const remaining=Math.ceil((item.expires-Date.now())/1000);
  if(remaining<=0||item.attempts>=5){cache.remove(key);return jsonOutput({ok:false});}
  if(shopOtpDigest(request.code,request.challengeId,secret)!==item.hash){
    item.attempts++;
    if(item.attempts>=5)cache.remove(key);else cache.put(key,JSON.stringify(item),remaining);
    return jsonOutput({ok:false});
  }
  cache.remove(key);
  const id=request.sessionId;
  if(!/^[a-f0-9]{32}$/.test(id))return jsonOutput({ok:false});
  const props=PropertiesService.getScriptProperties();
  const sessions=liveSessions(props);
  if(Object.keys(sessions).length>=50)delete sessions[Object.keys(sessions)[0]];
  sessions[id]=Date.now()+28800000;
  props.setProperty("SHOP_SESSIONS",JSON.stringify(sessions));
  console.info("shopLogin");
  if(item.newDevice){
    try{MailApp.sendEmail(shopEmail(),"Seleven | Thiết bị mới đăng nhập","Đăng nhập lúc "+new Date().toISOString()+". Nếu không phải bạn, hãy đăng xuất tất cả thiết bị và đổi khóa thiết bị.");}
    catch(error){console.warn("Login notification failed");}
  }
  return jsonOutput({ok:true,sessionId:id});
}

function formatShopOrderNotification(row) {
  const separator = "-----------------------";
  const productLines = String(row[1] || "").split(/\r?\n/);
  const totals = [];
  while (productLines.length && /^(Tiền ship|Tổng thanh toán):/.test(productLines[productLines.length - 1])) {
    totals.unshift(productLines.pop().replace(/^Tiền ship:\s*/, "Ship : ").replace(/^Tổng thanh toán:\s*/, "Tổng TT : "));
  }
  const products = productLines.join("\n").trim().split(/\n\s*\n/).map(block => {
    const lines = block.split("\n");
    if (lines.length !== 3 || !lines[1].trim() || !/₫\s*×\s*\d+$/.test(lines[2])) return block;
    const [color, ...details] = lines[1].split(" · ");
    return [lines[0] + " " + color, details.join(" · "), lines[2]].filter(Boolean).join("\n");
  }).join("\n\n");
  const customer = String(row[3] || "").split(/\r?\n/);
  const contact = [customer.slice(0, 2).filter(Boolean).join(" - "), ...customer.slice(2)].filter(Boolean).join("\n");
  const payment = String(row[2] || "").replace(/^Chuyển khoản(?=\r?\n|$)/, "Chuyển Khoản").replace(/(^|\n)Tổng tiền chuyển khoản:\s*/g, "$1");
  return [String(row[0]), [products, ...totals].filter(Boolean).join("\n"), contact, payment].join("\n\n" + separator + "\n\n") + "\n\n" + separator + "\nGHI CHÚ\n" + String(row[4] || "");
}
function sendShopOrderNotification(row) {
  try {
    if(MailApp.getRemainingDailyQuota()<=25) return false;
    MailApp.sendEmail(shopEmail(),"Seleven | Đơn hàng mới "+row[0],formatShopOrderNotification(row));
    return true;
  }catch(error){console.warn("Seleven order notification failed");return false;}
}
function authorizeSelevenMail() { return MailApp.getRemainingDailyQuota(); }
