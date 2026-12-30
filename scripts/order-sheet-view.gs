// Order tab's human-readable projection; never use it to replace the underlying
// purchase snapshot or canonical payment/phone values.
function orderViewLines_(row, receipt, column=7) {
  const order = receipt && receipt.order;
  const money = n => Number(n).toLocaleString("vi-VN") + "đ";
  const clean = v => String(v || "").trim();
  const line = (text, kind) => ({ text: clean(text), kind: kind || "normal" });
  const products = column===5?[line(row[0],"id"),line("")]:[];
  if (order && Array.isArray(order.items) && order.items.length) {
    order.items.forEach((item,i)=>{
      if(i)products.push(line(""));
      products.push(line(item.title+(item.quantity>1?" x "+item.quantity:""),"bold"));
      const details=[item.color,item.option,item.warranty].filter(Boolean).join(" · ");
      if(details)products.push(line(details,"detailBold"));
      products.push(line(money(item.price),"bold"));
    });
  } else {
    // Legacy cells contain the original unit price and quantity, with totals
    // appended below. Keep their text if the legacy pattern cannot be parsed.
    const blocks=String(row[1]||"").split(/\r?\n/);
    const cutoff=blocks.findIndex(v=>/^Tiền ship:/i.test(v));
    const body=(cutoff<0?blocks:blocks.slice(0,cutoff)).join("\n").trim().split(/\n\s*\n/);
    body.forEach((block,i)=>{
      if(i)products.push(line(""));
      const parts=block.split("\n").filter(Boolean);
      const price=parts.pop()||"";
      const match=price.match(/^(.*?)\s*×\s*(\d+)$/);
      if(match&&parts.length){
        products.push(line(parts.shift()+(Number(match[2])>1?" x "+match[2]:""),"bold"));
        parts.forEach(detail=>products.push(line(detail,"detailBold")));
        products.push(line(match[1].replace(/\s*₫$/,"đ"),"bold"));
      }else [ ...parts,price ].filter(Boolean).forEach(v=>products.push(line(v,"bold")));
    });
  }
  const [name,phone,...address]=String(row[3]||"").split(/\r?\n/);
  const customer=[
    line([order?.customerName||name,order?.phone||phone].filter(Boolean).join(" - "),"bold"),
    line(order?.address||address.join(", "),"muted")
  ];
  const note=clean(order?.note??row[4]);if(note)customer.push(line(note,"note"));
  const paymentLines=String(row[2]||"").split(/\r?\n/);
  const stage=paymentLines.find(v=>v.startsWith("Trạng thái: "))?.slice(12).trim()||order?.stage||"Đang Xử Lí";
  const method=order?.paymentMethod||paymentLines[0]||"";
  const payment=[line(/^chuyển khoản$/i.test(method)?"Chuyển Khoản":method,"bold")];
  if(order&&Number.isSafeInteger(order.totalAmount)){
    const paid=order.paidAmount??(method==="COD"?order.shippingFee:order.totalAmount);
    if(Number.isSafeInteger(paid)&&paid>=0&&paid<=order.totalAmount){
      payment.push(line(money(paid),"green"));
      if(method==="COD"||method==="Thanh Toán Một Phần")payment.push(line(money(order.totalAmount-paid),"red"));
    }
  }else{
    const paid=paymentLines.find(v=>/^(Tiền cọc|Tổng tiền chuyển khoản):/i.test(v));
    const due=paymentLines.find(v=>/^Thu khi nhận hàng:/i.test(v));
    if(paid)payment.push(line(paid.split(":").slice(1).join(":").replace(/\s*₫$/,"đ"),"green"));
    if(due)payment.push(line(due.split(":").slice(1).join(":").replace(/\s*₫$/,"đ"),"red"));
  }
  const cells=[products,customer,payment,[line(stage,"bold")]];
  return column===5?cells:[[line(row[0],"id")],...cells];
}
function orderViewRichRow_(row,receipt,column=7) {
  const styles = {
    normal: SpreadsheetApp.newTextStyle().setForegroundColor("#163832").build(),
    id: SpreadsheetApp.newTextStyle().setForegroundColor("#627873").setFontSize(10).build(),
    bold: SpreadsheetApp.newTextStyle().setBold(true).setForegroundColor("#163832").build(),
    detailBold: SpreadsheetApp.newTextStyle().setBold(true).setForegroundColor("#627873").build(),
    muted: SpreadsheetApp.newTextStyle().setForegroundColor("#627873").build(),
    note: SpreadsheetApp.newTextStyle().setItalic(true).setForegroundColor("#627873").build(),
    green: SpreadsheetApp.newTextStyle().setBold(true).setForegroundColor("#00805d").build(),
    red: SpreadsheetApp.newTextStyle().setBold(true).setForegroundColor("#dc2626").build(),
  };
  return orderViewLines_(row,receipt,column).map(lines=>{
    const value=lines.map(l=>l.text).join("\n");
    const builder=SpreadsheetApp.newRichTextValue().setText(value);
    let index=0;
    for(const l of lines){if(l.text.length)builder.setTextStyle(index,index+l.text.length,styles[l.kind]);index+=l.text.length+1;}
    return builder.build();
  });
}

// Explicit, owner-secret-protected migration under doPost's existing lock.
// Insert presentation cells before the original ID. No receipt, note or
// original value is deleted; canonical data G:K is hidden, manual F is untouched.
// Re-running refreshes the view and repairs an interrupted projection.
function migrateOrderLayout_(ss,request) {
  const secret=PropertiesService.getScriptProperties().getProperty("ORDER_WEBHOOK_SECRET");
  if(!secret||request.secret!==secret)return jsonOutput({ok:false,status:401});
  const sheet=ss.getSheetByName("Order"),product=ss.getSheetByName("Product");
  if(!sheet||!product)return jsonOutput({ok:false,status:404});
  const column=orderStorageColumn_(sheet),n=Math.max(0,sheet.getLastRow()-1);
  let rows=[],notes=[];
  if(n){
    const range=sheet.getRange(2,column,n,5);
    rows=range.getDisplayValues();notes=range.getNotes();
  }
  const views=rows.map((row,i)=>{
    if(!row.some(Boolean))return Array.from({length:5},()=>SpreadsheetApp.newRichTextValue().setText("").build());
    if(!/^([A-Z][0-9]){4}$/.test(row[0]))throw Error("Invalid Order ID; migration stopped");
    const receipt=parsedReceipt_(notes[i],row[0]);
    return orderViewRichRow_(row,receipt,7);
  });
  if(request.preview===true) return jsonOutput({ok:true,count:n,layout:column===7?"final":column===5||column===6?"intermediate":"legacy",headers:ORDER_VIEW_HEADERS});
  if(column===1)sheet.insertColumnsBefore(1,6);
  if(column===5){
    sheet.insertColumnsBefore(1,1);
    sheet.insertColumnsBefore(6,1);
  } else if(column===6)sheet.insertColumnsBefore(6,1);
  SpreadsheetApp.flush();
  const header=sheet.getRange(1,1,1,6);
  header.setValues([ORDER_VIEW_HEADERS]).setBackgrounds(product.getRange(1,1,1,6).getBackgrounds()).setFontWeight("bold");
  sheet.getRange(1,7).setValue("ID HỆ THỐNG");
  if(n)sheet.getRange(2,1,n,5).setRichTextValues(views).setWrap(true).setVerticalAlignment("top");
  sheet.setFrozenRows(1);
  [125,320,365,210,170,150].forEach((w,i)=>sheet.setColumnWidth(i+1,w));
  sheet.showColumns(1,6);
  sheet.getRange(2,6,sheet.getMaxRows()-1,1).setNumberFormat("@");
  sheet.hideColumns(7,5);
  if(n)sheet.autoResizeRows(2,n);
  SpreadsheetApp.flush();
  const after=n?sheet.getRange(2,7,n,5):null;
  const valuesAfter=n?after.getDisplayValues():[],notesAfter=n?after.getNotes():[];
  const mismatches=(a,b)=>a.flatMap((r,i)=>r.flatMap((v,j)=>v!==b[i]?.[j]?[i+2+":"+(j+1)]:[]));
  const valueDiff=mismatches(rows,valuesAfter),noteDiff=mismatches(notes,notesAfter);
  const unchanged=!valueDiff.length&&!noteDiff.length;
  return jsonOutput({ok:unchanged,count:n,layout:"final",headers:header.getDisplayValues()[0],preserved:unchanged,valueDiff,noteDiff});
}
