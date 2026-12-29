// Public catalog endpoint: expose only Product, never Order or another sheet.
function doGet() { return catalogCsv_(false); }
function catalogCsv_(includeHidden, existingBook) {
  try {
    const book = existingBook || SpreadsheetApp.openById("__SPREADSHEET_ID__");
    const product = book.getSheetByName("Product");
    const rows = product.getDataRange().getDisplayValues();
    const status = rows[0].findIndex(v=>v.trim().toLowerCase()==='status');
    const csv = rows.filter((r,i)=>!i||includeHidden||!['hidden','outstock'].includes(String(r[status]||'').trim().toLowerCase())).map(row =>
      row.map(value => '"' + value.replace(/"/g, '""') + '"').join(',')
    ).join('\r\n');
    return ContentService.createTextOutput(csv).setMimeType(ContentService.MimeType.CSV);
  } catch (error) {
    return jsonOutput({ok: false});
  }
}

const SHEET_NAME = "Product";

function jsonOutput(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();


  try {
    const length=e.postData.contents.length;
    if(length>1360000)return jsonOutput({ok:false,message:"Ảnh bill quá lớn."});
    const request = JSON.parse(e.postData.contents || "{}");
    const bill=request.pagesAction==="order"?request.order?.bill:request.bill;
    if (request.pagesAction && !["createFeedback","editFeedback"].includes(request.pagesAction) && length>160000 && (!["order","saveOrder"].includes(request.pagesAction) || typeof bill!=="string" || length-bill.length>160000))return jsonOutput({ok:false});
    const postSecret = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
    if (!postSecret || (!request.pagesAction && request.secret !== postSecret)) return jsonOutput({ok:false});
    // Public catalog reads never mutate orders, sessions or rate counters.
    if (request.pagesAction !== "catalog") lock.waitLock(10000);
    const ss = SpreadsheetApp.openById("__SPREADSHEET_ID__");
    if (request.pagesAction) {
      return jsonOutput(SelevenPages.dispatch(ss,request,postSecret,
        safe=>handleShopRequest_(ss,safe,postSecret),()=>catalogCsv_(true, ss).getContent()));
    }
    return handleShopRequest_(ss,request,postSecret);
  } catch(error) {return jsonOutput({ok:false,status:503});}
  finally {if (lock.hasLock()) lock.releaseLock();}
}
function handleShopRequest_(ss,request,postSecret){
    if (!postSecret || request.secret !== postSecret) return jsonOutput({ok:false,error:"Unauthorized"});
    if (request.action === "privateInventoryCsv") return catalogCsv_(true, ss);
    const securityResult = dispatchShopSecurity(request);
    if (securityResult) return securityResult;
    if (request.action === "getOrderReceipt") return lookupOrderReceipt(ss, request);
    if (request.action === "listOrderIdsByPhone") return listOrderIdsByPhone(ss, request);
    if (request.action === "listShopOrders") return listShopOrders(ss, request);
    if (request.action === "requestShopOtp") return requestShopOtp(request);
    if (request.action === "verifyShopOtp") return verifyShopOtp(request);
    if (request.action === "formatOrderHeader") return formatOrderHeader(ss, request);
    if (Array.isArray(request.row)) {
      const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
      const row = request.row;
      if (!expected || expected !== request.secret || row.length !== 5 ||
          row.some(value => typeof value !== "string") || !/^([A-Z][0-9]){4}$/.test(row[0])) {
        return jsonOutput({ok: false});
      }
      const orders = ss.getSheetByName("Order");
      return storeOrder_(orders,request);
    }
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      return jsonOutput({ ok: false, error: `Không tìm thấy sheet "${SHEET_NAME}"` });
    }

    const lastRow = sheet.getLastRow();
    if (!lastRow) {
      return jsonOutput({ ok: false, error: "Sheet chưa có hàng tiêu đề" });
    }

    const headers = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0].map((h) => String(h).trim());
    const body = request;
    const col = (name) => headers.indexOf(name);
    const idCol = col("id");

    if (idCol < 0) {
      return jsonOutput({ ok: false, error: 'Không tìm thấy cột "id"' });
    }

    const ids = body.action !== "add" && lastRow > 1
      ? sheet.getRange(2, idCol + 1, lastRow - 1, 1).getValues() : [];
    const rowNumber = ids.findIndex(([id]) => String(id).trim() === String(body.id).trim()) + 2;

    if (body.action === "toggleStatus") {
      const statusCol = col("status");
      if (statusCol < 0) {
        return jsonOutput({ ok: false, error: 'Không tìm thấy cột "status"' });
      }

      if (rowNumber > 1) {
          sheet.getRange(rowNumber, statusCol + 1).setValue(body.status || "");
          return jsonOutput({ ok: true });
      }

      return jsonOutput({ ok: false, error: `Không tìm thấy sản phẩm id=${body.id}` });
    }

    const p = body.product;
    if (!p || typeof p !== "object") {
      return jsonOutput({ ok: false, error: "Thiếu thông tin product" });
    }

    const rowObj = {
      // Quan trọng: giữ ID sản phẩm. Handle chỉ dùng làm slug.
      id: p.id || p.handle || "",
      name: p.title || "",
      slug: p.handle || "",
      brand: p.model || "",
      brandSlug: p.collectionHandle ? `/${p.collectionHandle}` : "",
      colors: JSON.stringify(p.colors || []),
      options: JSON.stringify(p.options || []),
      warranty: p.warranty || "",
      badget: p.badge || "",
      connection: p.connection || "",
      custom: p.custom || "",
      features: JSON.stringify(p.features || []),
      description: p.description || "",
      status: p.status || "",
    };

    if (body.action === "add") {
      const newRow = headers.map((h) => (h in rowObj ? rowObj[h] : ""));
      sheet.appendRow(newRow);
      return jsonOutput({ ok: true, id: rowObj.id });
    }

    if (body.action === "update") {
      if (rowNumber > 1) {
        // Keep unknown columns and formulas intact.
        for (let c = 0; c < headers.length;) {
          if (!Object.prototype.hasOwnProperty.call(rowObj, headers[c])) { c++; continue; }
          const start = c, values = [];
          while (c < headers.length && Object.prototype.hasOwnProperty.call(rowObj, headers[c])) {
            values.push(rowObj[headers[c++]]);
          }
          sheet.getRange(rowNumber, start + 1, 1, values.length).setValues([values]);
        }
          return jsonOutput({ ok: true, id: rowObj.id });
      }

      return jsonOutput({ ok: false, error: `Không tìm thấy sản phẩm id=${body.id}` });
    }

    return jsonOutput({
      ok: false,
      error: `Action không hợp lệ: ${body.action || "(trống)"}`,
    });

}

// Called only after checkout validation or authenticated admin dispatch, under the script lock.
function storeOrder_(sheet,request) {
  const {row,receipt}=request, id=row[0];
  const admin=request.action==="saveOrder";
  const originalId=admin && request.originalId;
  const props=PropertiesService.getScriptProperties();
  const last=sheet.getLastRow();
  const ids=last>1 ? sheet.getRange(2,1,last-1,1) : null;
  const find=key=>ids && ids.createTextFinder(key).matchEntireCell(true).findNext();
  const conflict=message=>jsonOutput({ok:false,status:409,message});
  if (!receipt || receipt.orderId!==id) return jsonOutput({ok:false,status:400});
  if (id!==originalId && (find(id)||props.getProperty("retired:"+id))) {
    return conflict("Mã đơn đã sử dụng. Vui lòng chọn mã khác.");
  }
  let index=last+1, previous=null;
  if(originalId){
    const cell=find(originalId);
    if(!cell)return conflict("Không tìm thấy đơn gốc. Hãy tải lại danh sách.");
    index=cell.getRow();
    const range=sheet.getRange(index,1,1,5);
    const notes=range.getNotes()[0];
    const saved=notes.filter(s=>s.startsWith(RECEIPT_NOTE_PREFIX)).map(s=>s.slice(RECEIPT_NOTE_PREFIX.length)).join("");
    const old=saved?JSON.parse(saved):null;
    if((old && old.orderId!==originalId)||(request.version||"")!==(old?.admin?.version||"")){
      return conflict("Đơn đã thay đổi. Hãy đóng và tải lại trước khi sửa.");
    }
    receipt.order.createdAt=old?.order?.createdAt || "";
    receipt.receiptSelected=receipt.order.receiptSelected=!!(request.billUrl||old?.receiptSelected);
    previous={values:range.getRichTextValues(),notes:[notes]};
  }
  receipt.admin={version:Utilities.getUuid(),billUrl:admin ? request.billUrl || "" : ""};
  if(JSON.stringify(receipt).length>149800)return jsonOutput({ok:false,status:400,message:"Đơn hàng quá dài."});
  const target=sheet.getRange(index,1,1,5);
  const values=row.map(value=>SpreadsheetApp.newRichTextValue().setText(value).build());
  let upload;
  if(request.bill){
    try{
      upload=saveOrderBill_(id,request.bill);
      receipt.admin.billUrl="https://drive.google.com/file/d/"+upload.id+"/view";
      receipt.receiptSelected=receipt.order.receiptSelected=true;
    }catch(error){return jsonOutput({ok:false,status:422,message:"Không thể lưu bill lên Drive. Vui lòng thử lại."})}
  }
  try{
    if(originalId && originalId!==id)props.setProperty("retired:"+originalId,"1");
    target.setRichTextValues([values]).setWrap(true).setVerticalAlignment("top");
    saveReceiptSnapshot(sheet,index,receipt);
    SpreadsheetApp.flush();
  }catch(error){
    if(previous)target.setRichTextValues(previous.values).setNotes(previous.notes);
    else {target.clearContent();target.clearNote();}
    SpreadsheetApp.flush();
    if(upload)Drive.Files.update({trashed:true},upload.id,null,{fields:"id"});
    throw error;
  }
  if(!admin)sendShopOrderNotification(row);
  return jsonOutput({ok:true,orderId:id});
}

// Advanced Drive v3 uses drive.file. No public sharing permissions are added.
function saveOrderBill_(orderId, encoded) {
  if(typeof encoded!=="string" || encoded.length>1200000 || !encoded.startsWith("/9j/"))throw Error("Invalid bill");
  const bytes=Utilities.base64Decode(encoded);
  if(bytes.length<100 || (bytes[bytes.length-2]&255)!==255 || (bytes[bytes.length-1]&255)!==217)throw Error("Invalid JPEG");
  const folder=shopFolders_().bill;
  const name=orderId+"-"+Date.now()+".jpg";
  return Drive.Files.create({name,parents:[folder]},Utilities.newBlob(bytes,"image/jpeg",name),{fields:"id"});
}

// Run once from the editor, or let the first upload initialize both folders.
function setupShopFolders() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { shopFolders_(); } finally { lock.releaseLock(); }
}

function shopFolders_() {
  const props = PropertiesService.getScriptProperties();
  function folder(key, name, parent) {
    const existing = props.getProperty(key);
    if (existing) return existing;
    const meta = {name, mimeType:"application/vnd.google-apps.folder"};
    if (parent) meta.parents = [parent];
    const id = Drive.Files.create(meta,null,{fields:"id"}).id;
    props.setProperty(key,id);
    return id;
  }
  const root = folder("SELEVEN_SHOP_FOLDER","Seleven Shop");
  const legacy = props.getProperty("SELEVEN_BILL_FOLDER");
  if (legacy && !props.getProperty("SELEVEN_NESTED_BILL")) {
    const info = Drive.Files.get(legacy,{fields:"name,parents,trashed,mimeType"});
    if (info.trashed || info.mimeType !== "application/vnd.google-apps.folder" ||
        !["Seleven • Bill đơn hàng","Bill"].includes(info.name)) throw Error("Check bill folder");
    const options = {fields:"id"};
    if (!info.parents?.includes(root)) {
      options.addParents = root;
      if (info.parents?.length) options.removeParents = info.parents.join(",");
    }
    Drive.Files.update({name:"Bill"},legacy,null,options);
  }
  const bill = folder("SELEVEN_BILL_FOLDER","Bill",root);
  props.setProperty("SELEVEN_NESTED_BILL","1");
  const feedback = folder("SELEVEN_FEEDBACK_FOLDER","Feedback",root);
  return {bill,feedback};
}
