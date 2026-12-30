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
    if(length>160000)return jsonOutput({ok:false});
    const request = JSON.parse(e.postData.contents || "{}");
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
    if (request.action === "formatOrderHeader") return formatOrderHeader(ss, request);
    if (request.action === "migrateOrderLayout") return migrateOrderLayout_(ss, request);
    if (request.action === "saveOrder" && Array.isArray(request.row)) {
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

// Called after authenticated admin dispatch, under the script lock.
function storeOrder_(sheet,request) {
  const {row,receipt}=request, id=row[0];
  const requestedCode=request.shippingCode;
  if(requestedCode!==undefined&&(typeof requestedCode!=="string"||requestedCode.length>120||Array.from(requestedCode).some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127)))return jsonOutput({ok:false,status:400,message:"Mã đơn không hợp lệ."});
  const admin=request.action==="saveOrder";
  const originalId=admin && request.originalId;
  const props=PropertiesService.getScriptProperties();
  const last=sheet.getLastRow();
  const column=orderStorageColumn_(sheet);
  const ids=last>1 ? sheet.getRange(2,column,last-1,1) : null;
  const find=key=>ids && ids.createTextFinder(key).matchEntireCell(true).findNext();
  const conflict=message=>jsonOutput({ok:false,status:409,message});
  if (!receipt || receipt.orderId!==id) return jsonOutput({ok:false,status:400});
  if (id!==originalId && (find(id)||props.getProperty("retired:"+id))) {
    return conflict("Mã đơn đã sử dụng. Vui lòng chọn mã khác.");
  }
  let index=last+1, previous=null, oldStage="Đang Xử Lí";
  if(originalId){
    const cell=find(originalId);
    if(!cell)return conflict("Không tìm thấy đơn gốc. Hãy tải lại danh sách.");
    index=cell.getRow();
    const range=column===7?orderRawRange_(sheet,index):sheet.getRange(index,1,1,column===5?9:5);
    const allNotes=range.getNotes()[0];
    const notes=column===5?allNotes.slice(4):allNotes;
    const saved=notes.filter(s=>s.startsWith(RECEIPT_NOTE_PREFIX)).map(s=>s.slice(RECEIPT_NOTE_PREFIX.length)).join("");
    const old=saved?JSON.parse(saved):null;
    oldStage=String(orderRawRange_(sheet,index).getDisplayValues()[0][2]).split("\nTrạng thái: ")[1]||old?.order?.stage||"Đang Xử Lí";
    if((old && old.orderId!==originalId)||(request.version||"")!==(old?.admin?.version||"")){
      return conflict("Đơn đã thay đổi. Hãy đóng và tải lại trước khi sửa.");
    }
    receipt.order.createdAt=old?.order?.createdAt || "";
    previous={values:range.getRichTextValues(),notes:[allNotes]};
    if(column===7)previous.view=sheet.getRange(index,1,1,5).getRichTextValues();
  }
  const codeCell=column===7?sheet.getRange(index,6):null;
  const currentCode=codeCell&&originalId?String(codeCell.getDisplayValue()||""):"";
  const nextCode=requestedCode===undefined?currentCode:requestedCode.trim();
  if(requestedCode!==undefined&&!codeCell)return jsonOutput({ok:false,status:503,message:"Chưa cập nhật cột Mã Đơn."});
  if(requestedCode!==undefined&&originalId&&request.expectedShippingCode!==undefined&&request.expectedShippingCode!==currentCode)return conflict("Mã đơn đã thay đổi. Hãy tải lại trước khi sửa.");
  if(column===7&&receipt.order.stage==="Đang Vận Chuyển"&&(oldStage!=="Đang Vận Chuyển"||requestedCode!==undefined)&&!nextCode)return jsonOutput({ok:false,status:400,message:"Vui lòng nhập mã đơn trước khi chuyển sang Đang Vận Chuyển."});
  const previousCode=codeCell&&requestedCode!==undefined&&originalId?{rich:codeCell.getRichTextValue(),value:codeCell.getValue(),formula:codeCell.getFormula()}:null;
  receipt.admin={version:Utilities.getUuid()};
  if(JSON.stringify(receipt).length>149800)return jsonOutput({ok:false,status:400,message:"Đơn hàng quá dài."});
  const target=column===7?orderRawRange_(sheet,index):sheet.getRange(index,1,1,column===5?9:5);
  const raw=row.map(value=>SpreadsheetApp.newRichTextValue().setText(value).build());
  const values=column===5?orderViewRichRow_(row,receipt,5).concat(raw):raw;
  const view=column===7?sheet.getRange(index,1,1,5):null;
  try{
    if(originalId && originalId!==id)props.setProperty("retired:"+originalId,"1");
    target.setRichTextValues([values]).setWrap(true).setVerticalAlignment("top");
    saveReceiptSnapshot(sheet,index,receipt);
    if(view)view.setRichTextValues([orderViewRichRow_(row,receipt,7)]).setWrap(true).setVerticalAlignment("top");
    if(codeCell&&requestedCode!==undefined)codeCell.setRichTextValue(SpreadsheetApp.newRichTextValue().setText(nextCode).build());
    if(column>=5)sheet.autoResizeRows(index,1);
    SpreadsheetApp.flush();
  }catch(error){
    if(previous){target.setRichTextValues(previous.values).setNotes(previous.notes);if(view&&previous.view)view.setRichTextValues(previous.view);}
    else {target.clearContent();target.clearNote();if(view)view.clearContent();}
    if(codeCell&&requestedCode!==undefined){if(previousCode?.formula)codeCell.setFormula(previousCode.formula);else if(previousCode?.rich)codeCell.setRichTextValue(previousCode.rich);else if(previousCode)codeCell.setValue(previousCode.value);else codeCell.clearContent();}
    SpreadsheetApp.flush();
    throw error;
  }
  return jsonOutput({ok:true,orderId:id});
}
