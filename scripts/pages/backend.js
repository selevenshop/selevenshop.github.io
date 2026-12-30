// Called under the same script lock as the Google Sheet writes.
import { draftError, snapshotOrder } from "../../src/lib/shop-orders";
import { parseCatalog } from "../../src/lib/product-catalog";
import { legacyOrderReceipt, rawLegacyReceipt } from "../../src/lib/legacy-order-receipt";

const read = (output) => JSON.parse(output.getContent());
const fail = (message = "Không thể thực hiện yêu cầu.", status = 400) => ({
  ok: false,
  status,
  message,
});
const idPattern = /^[a-f0-9]{32}$/;
function nonce() { return Utilities.getUuid().replace(/-/g, "").toLowerCase(); }
function newOrderId_() {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid());
  let id = "";
  for (let i=0; i<8; i++) {
    const n = bytes[i] & 255;
    id += i % 2 ? String(n % 10) : String.fromCharCode(65 + n % 26);
  }
  return id;
}
function orderRecord(orderId, order) {
  const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " ₫";
  const lines = order.items
    .map((i) =>
      [
        i.title,
        [i.color, i.option, i.warranty].filter(Boolean).join(" · "),
        money(i.price) + " × " + i.quantity,
      ].join("\n"),
    )
    .join("\n\n");
  const paid =
    order.paidAmount ??
    (order.paymentMethod === "COD" ? order.shippingFee : order.totalAmount);
  const payment =
    order.paymentMethod === "Chuyển Khoản"
      ? "Chuyển khoản\nTổng tiền chuyển khoản: " + money(paid)
      : order.paymentMethod +
        "\nThu khi nhận hàng: " +
        money(order.totalAmount - paid) +
        "\nTiền cọc: " +
        money(paid);
  const row = [
    orderId,
    lines +
      "\nTiền ship: " +
      money(order.shippingFee) +
      "\nTổng thanh toán: " +
      money(order.totalAmount),
    order.stage ? payment + "\nTrạng thái: " + order.stage : payment,
    [order.customerName, order.phone, order.address].join("\n"),
    order.note || "",
  ];
  const receipt = {
    orderId,
    order,
    products: order.items.map(({ id, ...i }) => ({
      ...i,
      productId: id,
      currency: order.currency,
    })),
  };
  if (
    JSON.stringify(receipt).length > 150000 ||
    row.some((s) => s.length > 49000 || /^\s*=/.test(s))
  )
    return null;
  return { row, receipt };
}
function lookup(ss, b, secret, catalog) {
  const orderId = b.orderId;
  if (typeof orderId !== "string" || !/^([A-Z][0-9]){4}$/.test(orderId))
    return fail();
  const r = read(lookupOrderReceipt(ss, { secret, orderId, grant: b.grant }));
  if (!r.ok) return fail(undefined, 403);
  let receipt = r.receipt;
  if (!receipt) {
    try { receipt = legacyOrderReceipt(r.row, catalog()); } catch {}
    receipt = receipt || rawLegacyReceipt(r.row);
  }
  if (!receipt || receipt.orderId !== orderId) return fail();
  return { ok: true, receipt };

}
export function dispatch(ss, body, secret, write, csv) {
  if (!secret || !body || typeof body !== "object") return fail();
  const catalog = (hidden = false) => parseCatalog(csv(), hidden);
  const action = body.pagesAction;
  if (action === "authStatus") {
    return { ok: true, authVersion: "totp-v1", shippingSupportVersion: 1, configured: !!totpKeyBytes_(PropertiesService.getScriptProperties().getProperty("SHOP_TOTP_SECRET")) };
  }
  if (action === "login") {
    const sessionId = body.sessionId || nonce();
    return totpLogin_(body.code, sessionId);
  }
  if (action === "catalog") return { ok: true, products: catalog() };
  if (action === "lookup" || action === "byPhone") {
    // Shared throttle protects Sheet capacity without requiring a user login.
    const cache = CacheService.getScriptCache();
    const key = "pages-public-search:" + action;
    const count = Number(cache.get(key) || 0);
    if (count >= (action === "byPhone" ? 30 : 90))
      return fail("Vui lòng thử lại sau.", 429);
    cache.put(key, String(count + 1), 60);
    if (action === "lookup") return lookup(ss, body, secret, catalog);
    if (typeof body.phone !== "string" || !/^0[0-9]{9}$/.test(body.phone))
      return fail("Số điện thoại không hợp lệ.");
    const result = read(listOrderIdsByPhone(ss, { secret, phone: body.phone }));
    if (!result.ok || !Array.isArray(result.orderIds)) return fail();
    return {
      ok: true,
      grant: result.grant,
      orders: result.orderIds
        .filter((id) => /^([A-Z][0-9]){4}$/.test(id))
        .map((orderId) => ({ orderId })),
    };
  }
  const sessionId = body.sessionId;
  if (
    typeof sessionId !== "string" ||
    !idPattern.test(sessionId) ||
    !liveSessions(PropertiesService.getScriptProperties())[sessionId]
  )
    return fail("Vui lòng đăng nhập.", 401);
  if (action === "session") return { ok: true, authorized: true };
  if (action === "logout" || action === "logoutAll")
    return {
      ok: read(
        dispatchShopSecurity({
          secret,
          sessionId,
          action: action === "logout" ? "logoutShop" : "logoutAllShop",
        }),
      ).ok,
    };
  if (action === "inventory") return { ok: true, products: catalog(true) };
  if (action === "deleteOrder") {
    const id = body.originalId;
    if (typeof id !== "string" || !/^([A-Z][0-9]){4}$/.test(id)) return fail();
    const sheet = ss.getSheetByName("Order");
    const matches =
      sheet &&
      sheet.getLastRow() > 1 &&
      orderIdRange_(sheet)
        .createTextFinder(id)
        .matchEntireCell(true)
        .matchCase(true)
        .findAll();
    if (!matches || matches.length !== 1)
      return fail("Không xác định được đơn hàng.", 409);
    const row = matches[0].getRow();
    const saved = orderRawRange_(sheet,row)
      .getNotes()[0]
      .filter((s) => s.startsWith(RECEIPT_NOTE_PREFIX))
      .map((s) => s.slice(RECEIPT_NOTE_PREFIX.length))
      .join("");
    const old = saved ? JSON.parse(saved) : null;
    if (
      (old && old.orderId !== id) ||
      body.version !== (old?.admin?.version || "")
    )
      return fail("Đơn đã thay đổi. Hãy tải lại.", 409);
    PropertiesService.getScriptProperties().setProperty("retired:" + id, "1");
    sheet.deleteRow(row);
    return { ok: true, orderId: id };
  }
  if (action === "saveOrder") {
    const { originalId, version } = body;
    if (originalId != null && (typeof originalId !== "string" || !/^([A-Z][0-9]){4}$/.test(originalId)))
      return fail("Mã đơn gốc không hợp lệ.");
    // Generate on the server while the script lock is held. Retry collisions.
    for (let attempt = 0; attempt < 10; attempt++) {
      const id = originalId || newOrderId_();
      const draft = { ...body.draft, orderId: id };
      const invalid = draftError(draft);
      if (invalid) return fail(invalid);
      const record = orderRecord(id, snapshotOrder(draft, new Date().toISOString()));
      if (!record) return fail("Đơn hàng quá dài hoặc không hợp lệ.");
      const result = read(write({ ...record, secret, action: "saveOrder", originalId, version, shippingCode:draft.shippingCode, expectedShippingCode:draft.expectedShippingCode }));
      if (originalId || result.status !== 409 || result.message !== "Mã đơn đã sử dụng. Vui lòng chọn mã khác.") return result;
    }
    return fail("Không thể tạo mã đơn. Vui lòng thử lại.", 503);
  }
  if (action === "orders") {
    const page = read(
      listShopOrders(ss, {
        secret,
        page: body.page,
        query: body.query,
        stage: body.stage,
      }),
    );
    if (!page.ok) return fail();
    let products;
    for (const item of page.orders) {
      item.orderId = item.row[0];
      if (!item.receipt) {
        products = products || catalog(true);
        item.receipt = legacyOrderReceipt(item.row, products);
      }
    }
    return { ...page, loadedAt: Date.now() };
  }
  if (["add", "update", "toggleStatus"].includes(action)) {
    const result = read(
      write({
        secret,
        action,
        id: body.id,
        status: body.status,
        product: body.product,
      }),
    );
    return result.ok ? { ok: true } : fail();
  }
  return fail();
}
