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
