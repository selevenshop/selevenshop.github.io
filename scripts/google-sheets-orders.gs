const ORDER_HEADERS = ["ID", "Sản phẩm", "Hình thức thanh toán", "Thông tin khách hàng", "Ghi chú"];

function getOrderSheet() {
  const properties = PropertiesService.getScriptProperties();
  const book = SpreadsheetApp.openById(properties.getProperty("ORDER_SPREADSHEET_ID"));
  let sheet = book.getSheetByName("Order");
  const product = book.getSheetByName("Product");

  if (!sheet) {
    sheet = product ? book.insertSheet("Order", product.getIndex() - 1) : book.insertSheet("Order", 0);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, ORDER_HEADERS.length).setValues([ORDER_HEADERS]).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(2, 4, 260);
  }
  const headers = sheet.getRange(1, 1, 1, ORDER_HEADERS.length).getValues()[0];
  if (headers.some((value, index) => value !== ORDER_HEADERS[index])) {
    throw new Error("Existing Order sheet has different headers");
  }
  if (product && sheet.getIndex() !== product.getIndex() - 1) {
    const position = product.getIndex() - (sheet.getIndex() < product.getIndex() ? 1 : 0);
    book.setActiveSheet(sheet);
    book.moveActiveSheet(position);
  }
  return sheet;
}

function setupOrderSheet() {
  getOrderSheet();
}

function doPost(event) {
  const reply = (value) => ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
  const lock = LockService.getScriptLock();
  try {
    const { row, secret } = JSON.parse(event.postData.contents);
    const expected = PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
    if (!expected || secret !== expected || !Array.isArray(row) ||
        row.length !== ORDER_HEADERS.length || row.some(value => typeof value !== "string")) {
      return reply({ ok: false });
    }
    lock.waitLock(10000);
    const sheet = getOrderSheet();
    const lastRow = sheet.getLastRow();
    if (lastRow > 1 && sheet.getRange(2, 1, lastRow - 1, 1)
        .createTextFinder(row[0]).matchEntireCell(true).findNext()) {
      return reply({ ok: false });
    }
    const cells = row.map(value => SpreadsheetApp.newRichTextValue().setText(value).build());
    sheet.getRange(lastRow + 1, 1, 1, cells.length)
      .setRichTextValues([cells]).setWrap(true).setVerticalAlignment("top");
    SpreadsheetApp.flush();
    return reply({ ok: true, orderId: row[0] });
  } catch {
    return reply({ ok: false });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}
