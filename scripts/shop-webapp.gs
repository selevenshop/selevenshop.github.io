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
    const request = JSON.parse(e.postData.contents || "{}");
    if (request.pagesAction && e.postData.contents.length > 160000) return jsonOutput({ok:false});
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
      const last = orders.getLastRow();
      if (last > 1 && orders.getRange(2, 1, last - 1, 1).createTextFinder(row[0]).matchEntireCell(true).findNext()) {
        return jsonOutput({ok: false});
      }
      const values = row.map(value => SpreadsheetApp.newRichTextValue().setText(value).build());
      orders.getRange(last + 1, 1, 1, 5).setRichTextValues([values]).setWrap(true).setVerticalAlignment("top");
      if (request.receipt && request.receipt.orderId === row[0]) saveReceiptSnapshot(orders, last + 1, request.receipt);
      SpreadsheetApp.flush();
            sendShopOrderNotification(row);
return jsonOutput({ok: true, orderId: row[0]});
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
