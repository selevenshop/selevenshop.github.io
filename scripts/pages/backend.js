// Called under the same script lock as the Google Sheet writes.
import { draftError, snapshotOrder } from "../../src/lib/shop-orders";
import { parseCatalog } from "../../src/lib/product-catalog";
import { validatedOrder } from "../../src/lib/validate-order";
import { legacyOrderReceipt } from "../../src/lib/legacy-order-receipt";

const read = (output) => JSON.parse(output.getContent());
const fail = (message = "Không thể thực hiện yêu cầu.", status = 400) => ({
  ok: false,
  status,
  message,
});
const idPattern = /^[a-f0-9]{32}$/;
function digest(label) {
  const key = PropertiesService.getScriptProperties().getProperty(
    "ORDER_WEBHOOK_SECRET",
  );
  if (!key) throw Error("Not configured");
  return Utilities.computeHmacSha256Signature("pages-v1:" + label, key).map(
    (n) => (n + 256) % 256,
  );
}
const hex = (label) =>
  digest(label)
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
const nonce = () => hex(Utilities.getUuid()).slice(0, 32);
function number(label, count) {
  return digest(label)
    .filter((n) => n < 250)
    .slice(0, count)
    .map((n) => n % 10)
    .join("");
}
function captcha() {
  const id = nonce(),
    answer = number("image:" + id, 5);
  const cache = CacheService.getScriptCache();
  cache.put("image:" + id, hex("answer:" + id + ":" + answer), 180);
  // Rasterize digit strokes into a single image without embedding the answer as text.
  const font = [
    "7555557",
    "2622227",
    "7117447",
    "7117117",
    "5557111",
    "7447117",
    "7447557",
    "7111111",
    "7575557",
    "7557117",
  ];
  const noise = digest("noise:" + id);
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="76"><rect width="100%" height="100%" fill="#f3efe8"/>';
  for (let i = 0; i < answer.length; i++) {
    const bits = font[Number(answer[i])];
    svg +=
      '<g fill="#163832" transform="translate(' +
      (16 + i * 44) +
      " " +
      (10 + (noise[i] % 10)) +
      ") rotate(" +
      ((noise[i + 5] % 25) - 12) +
      ' 12 21)">';
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 3; x++)
        if (Number(bits[y]) & (4 >> x))
          svg +=
            '<rect x="' +
            x * 8 +
            '" y="' +
            y * 6 +
            '" width="8.2" height="6.2" rx="1"/>';
    svg += "</g>";
  }
  for (let i = 0; i < 6; i++)
    svg +=
      '<path d="M0 ' +
      (noise[10 + i] % 76) +
      " Q120 " +
      (noise[16 + i] % 100) +
      " 240 " +
      (noise[22 + i] % 76) +
      '" fill="none" stroke="#548e82" stroke-width="1.4"/>';
  return {
    ok: true,
    id,
    image:
      "data:image/svg+xml;base64," + Utilities.base64Encode(svg + "</svg>"),
  };
}
function needsCaptcha() {
  const history = JSON.parse(
    PropertiesService.getScriptProperties().getProperty(
      "SHOP_OTP_SEND_HISTORY_V1",
    ) || "[]",
  );
  // Vietnam uses UTC+7 year-round. Keep the rolling abuse limits separate.
  const offset = 7 * 3600000;
  const midnight =
    Math.floor((Date.now() + offset) / 86400000) * 86400000 - offset;
  return history.filter((t) => t >= midnight).length >= 5;
}
function validateImage(body) {
  const cache = CacheService.getScriptCache();
  const id = body.captchaId;
  if (typeof id !== "string" || !idPattern.test(id))
    return fail("Hãy tải lại ảnh xác nhận.");
  const expected = cache.get("image:" + id);
  cache.remove("image:" + id);
  if (
    !expected ||
    typeof body.captcha !== "string" ||
    !/^\d{5}$/.test(body.captcha) ||
    expected !== hex("answer:" + id + ":" + body.captcha)
  )
    return fail("Mã trong ảnh sai hoặc đã hết hạn. Hãy thử ảnh mới.");
}
function send(body, secret) {
  if (needsCaptcha()) {
    const error = validateImage(body);
    if (error)
      return {
        ...error,
        message: body.captchaId
          ? error.message
          : "Đã gửi 5 mã hôm nay. Nhập mã trong ảnh để tiếp tục.",
        captchaRequired: true,
        challenge: captcha(),
      };
  }
  const challengeId = nonce();
  const result = read(
    requestShopOtp({
      secret,
      challengeId,
      code: number("mail:" + challengeId, 6),
      previous: body.previous,
    }),
  );
  if (!result.ok)
    return {
      ...fail(
        result.retryAfter
          ? "Vui lòng chờ trước khi gửi lại."
          : "Chưa gửi được mã.",
        result.retryAfter ? 429 : 503,
      ),
      retryAfter: result.retryAfter,
    };
  return {
    ok: true,
    challengeId,
    expiresAt: Date.now() + 300000,
    retryAfter: 60,
  };
}
function orderRequest(raw, catalog) {
  const order = validatedOrder(raw, catalog);
  if (!order) return null;
  const bytes = digest("order:" + nonce());
  let orderId = "";
  for (let i = 0; i < 8; i += 2)
    orderId +=
      String.fromCharCode(65 + (bytes[i] % 26)) + String(bytes[i + 1] % 10);
  return orderRecord(orderId, order);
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
    receiptSelected: order.receiptSelected,
  };
  if (
    JSON.stringify(receipt).length > 150000 ||
    row.some((s) => s.length > 49000 || /^\s*=/.test(s))
  )
    return null;
  return { row, receipt };
}
function grant(id) {
  return hex("receipt:" + id);
}
function lookup(ss, b, secret, catalog) {
  const orderId = b.orderId;
  if (typeof orderId !== "string" || !/^([A-Z][0-9]){4}$/.test(orderId))
    return fail();
  const authorized = b.forcePhone !== true && b.accessToken === grant(orderId);
  // Only the server-secret call reads the record. A public code match
  // receives the redacted projection below and never a private grant.
  const r = read(lookupOrderReceipt(ss, { secret, orderId, authorized: true }));
  if (!r.ok) return fail(undefined, 403);
  const receipt = r.receipt || legacyOrderReceipt(r.row, catalog());
  if (!receipt || receipt.orderId !== orderId) return fail();
  if (authorized) return { ok: true, receipt, accessToken: grant(orderId) };
  const { items, totalAmount, shippingFee, currency, paymentMethod } =
    receipt.order;
  return {
    ok: true,
    receipt: {
      orderId,
      redacted: true,
      products: receipt.products,
      receiptSelected: receipt.receiptSelected,
      order: {
        createdAt: "",
        customerName: "",
        phone: "",
        address: "",
        country: "",
        email: "",
        items,
        totalAmount,
        shippingFee,
        currency,
        paymentMethod,
        paidAmount: receipt.order.paidAmount,
        stage: receipt.order.stage,
      },
    },
  };
}
export function dispatch(ss, body, secret, write, csv) {
  if (!secret || !body || typeof body !== "object") return fail();
  const catalog = (hidden = false) => parseCatalog(csv(), hidden);
  const action = body.pagesAction;
  if (action === "captcha") return captcha();
  if (action === "send") return send(body, secret);
  if (action === "login") {
    if (
      typeof body.challengeId !== "string" ||
      !idPattern.test(body.challengeId) ||
      typeof body.code !== "string" ||
      !/^\d{6}$/.test(body.code)
    )
      return fail();
    const sessionId = nonce();
    const result = read(
      verifyShopOtp({
        secret,
        challengeId: body.challengeId,
        code: body.code,
        sessionId,
      }),
    );
    return result.ok && result.sessionId === sessionId
      ? { ok: true, authorized: true, sessionId }
      : fail("Mã không đúng hoặc đã hết hạn.", 401);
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
      orders: result.orderIds
        .filter((id) => /^([A-Z][0-9]){4}$/.test(id))
        .map((orderId) => ({ orderId })),
    };
  }
  if (action === "createFeedback") {
    const cache = CacheService.getScriptCache();
    const count = Number(cache.get("feedback-minute") || 0);
    if (count >= 12) return fail("Vui lòng thử lại sau.", 429);
    cache.put("feedback-minute", String(count + 1), 60);
    return feedback(ss, action, body);
  }
  if (action === "order") {
    const limiter = CacheService.getScriptCache();
    const count = Number(limiter.get("pages-orders-minute") || 0);
    if (count >= 12) return fail("Vui lòng thử lại sau.", 429);
    const o = orderRequest(body.order, catalog());
    if (!o) return fail("Kiểm tra lại giá và thông tin đơn hàng.");
    const cache = CacheService.getScriptCache(),
      k = "order-rate:" + hex(o.receipt.order.phone);
    if (cache.get(k)) return fail("Vui lòng chờ trước khi đặt lại.", 429);
    cache.put(k, "1", 30);
    limiter.put("pages-orders-minute", String(count + 1), 60);
    const r = read(write({ ...o, secret, bill: body.order.bill }));
    if (!r.ok && r.message) return fail(r.message, r.status);
    if (!r.ok || r.orderId !== o.row[0]) return fail();
    return {
      ok: true,
      mode: "google_sheet",
      orderId: r.orderId,
      accessToken: grant(r.orderId),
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
  if (
    ["listFeedback", "getFeedback", "editFeedback", "deleteFeedback"].includes(
      action,
    )
  )
    return feedback(ss, action, body);
  if (action === "deleteOrder") {
    const id = body.originalId;
    if (typeof id !== "string" || !/^([A-Z][0-9]){4}$/.test(id)) return fail();
    const sheet = ss.getSheetByName("Order");
    const matches =
      sheet &&
      sheet.getLastRow() > 1 &&
      sheet
        .getRange(2, 1, sheet.getLastRow() - 1, 1)
        .createTextFinder(id)
        .matchEntireCell(true)
        .matchCase(true)
        .findAll();
    if (!matches || matches.length !== 1)
      return fail("Không xác định được đơn hàng.", 409);
    const row = matches[0].getRow();
    const saved = sheet
      .getRange(row, 1, 1, 5)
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
    const { draft, originalId, version } = body;
    const invalid = draftError(draft);
    if (invalid) return fail(invalid);
    if (
      originalId != null &&
      (typeof originalId !== "string" || !/^([A-Z][0-9]){4}$/.test(originalId))
    )
      return fail("Mã đơn gốc không hợp lệ.");
    const record = orderRecord(
      draft.orderId,
      snapshotOrder(draft, new Date().toISOString()),
    );
    if (!record) return fail("Đơn hàng quá dài hoặc không hợp lệ.");
    return read(
      write({
        ...record,
        secret,
        action: "saveOrder",
        originalId,
        version,
        billUrl: draft.billUrl,
        bill: body.bill,
      }),
    );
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

// The dispatcher holds the script lock. Only createFeedback is public.
function feedback(ss, action, body) {
  const create = action === "createFeedback";
  let sheet = ss.getSheetByName("Feedback");
  if (!sheet) {
    sheet = ss.insertSheet("Feedback", ss.getSheetByName("Product").getIndex());
  }
  if (sheet.getLastRow() === 0) {
    sheet
      .getRange(1, 1, 1, 6)
      .setValues([["ID", "Ngày gửi", "Tên", "Nội dung", "Số ảnh", "Phiên bản"]])
      .setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(4, 420);
    sheet.hideColumns(6);
  }
  if (sheet.getRange(1, 1).getValue() !== "ID")
    return fail("Kiểm tra tiêu đề tab Feedback.");
  if (!sheet.getRange(1, 7).getValue()) {
    sheet.getRange(1, 7).setValue("Ảnh Google Drive");
    sheet.showColumns(7);
  }
  let previous = [];
  const last = sheet.getLastRow();
  const item = ([id, date, name, content, count, version]) => ({
    id,
    date,
    name,
    content,
    count,
    version,
  });
  if (action === "listFeedback") {
    const page = Math.max(
      1,
      Math.min(Math.ceil((last - 1) / 20), Number(body.page) | 0),
    );
    const end = last - (page - 1) * 20,
      n = Math.min(20, end - 1);
    const items = n
      ? sheet
          .getRange(end - n + 1, 1, n, 6)
          .getValues()
          .reverse()
          .map(item)
      : [];
    return { ok: true, items, total: last - 1, page };
  }
  let row = last + 1,
    old;
  if (!create) {
    if (!idPattern.test(body.id) || typeof body.id !== "string" || last < 2)
      return fail();
    const found = sheet
      .getRange(2, 1, last - 1, 1)
      .createTextFinder(body.id)
      .matchEntireCell(true)
      .findNext();
    if (!found) return fail("Góp ý không còn tồn tại.", 404);
    row = found.getRow();
    old = item(sheet.getRange(row, 1, 1, 6).getValues()[0]);
    const cell = String(sheet.getRange(row, 7).getValue());
    const legacy = cell.startsWith("_");
    if (!legacy && cell)
      previous = cell.split("\n").map((url) => {
        const match =
          /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)\/view$/.exec(url);
        if (!match) throw Error("Invalid image link");
        return match[1];
      });
    if (action === "getFeedback") {
      const images = legacy
        ? JSON.parse(
            sheet
              .getRange(row, 7, 1, 25)
              .getValues()[0]
              .map((s) => String(s).slice(1))
              .join(""),
          )
        : previous.map((file) => {
            const result = UrlFetchApp.fetch(
              "https://www.googleapis.com/drive/v3/files/" +
                file +
                "?alt=media",
              {
                headers: {
                  Authorization: "Bearer " + ScriptApp.getOAuthToken(),
                },
              },
            );
            return Utilities.base64Encode(result.getContent());
          });
      return { ok: true, item: { ...old, images } };
    }
    if (!old.version || old.version !== body.version)
      return fail("Góp ý đã thay đổi. Hãy tải lại.", 409);
    if (action === "deleteFeedback") {
      sheet.deleteRow(row);
      trashFeedback(previous, old.id);
      return { ok: true };
    }
  }
  const { name, content, images } = body;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 120 ||
    typeof content !== "string" ||
    !content.trim() ||
    content.length > 5000 ||
    !Array.isArray(images) ||
    images.length > 5 ||
    images.some(
      (s) =>
        typeof s !== "string" ||
        s.length > 220000 ||
        s.length < 100 ||
        !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(s),
    )
  )
    return fail("Kiểm tra lại tên, nội dung và ảnh.");
  const id = old?.id || nonce();
  const uploaded = [];
  const files = [];
  try {
    const folder = images.length ? shopFolders_().feedback : null;
    const existing = previous.map((file) =>
      Drive.Files.get(file, { fields: "id,name,parents,trashed" }),
    );
    for (const encoded of images) {
      const bytes = Utilities.base64Decode(encoded);
      if (
        (bytes[bytes.length - 2] & 255) !== 255 ||
        (bytes[bytes.length - 1] & 255) !== 217
      )
        throw Error("Invalid JPEG");
      const filename = id + "-" + hex(encoded) + ".jpg";
      const reuse = existing.find(
        (f) =>
          f.name === filename &&
          !f.trashed &&
          f.parents?.includes(folder) &&
          !files.includes(f.id),
      );
      if (reuse) {
        files.push(reuse.id);
        continue;
      }
      const file = Drive.Files.create(
        { name: filename, parents: [folder] },
        Utilities.newBlob(bytes, "image/jpeg", filename),
        { fields: "id" },
      );
      uploaded.push(file.id);
      files.push(file.id);
    }
    const links = files
      .map((file) => "https://drive.google.com/file/d/" + file + "/view")
      .join("\n");
    const values = [
      id,
      old?.date || new Date().toISOString(),
      name.trim(),
      content.trim(),
      String(images.length),
      nonce(),
      links,
    ];
    if (row > sheet.getMaxRows()) sheet.insertRowAfter(last);
    if (old && String(sheet.getRange(row, 7).getValue()).startsWith("_"))
      values.push(...Array(24).fill(""));
    sheet
      .getRange(row, 1, 1, values.length)
      .setRichTextValues([
        values.map((v) =>
          SpreadsheetApp.newRichTextValue().setText(String(v)).build(),
        ),
      ]);
  } catch (e) {
    trashFeedback(uploaded, id);
    return fail("Không thể lưu góp ý. Vui lòng thử lại.", 503);
  }
  trashFeedback(
    previous.filter((file) => !files.includes(file)),
    id,
  );
  return { ok: true };
}

function trashFeedback(files, id) {
  for (const file of files) {
    try {
      const info = Drive.Files.get(file, { fields: "name,parents" });
      const folder = PropertiesService.getScriptProperties().getProperty(
        "SELEVEN_FEEDBACK_FOLDER",
      );
      if (
        folder &&
        info.parents?.includes(folder) &&
        info.name.startsWith(id + "-")
      )
        Drive.Files.update({ trashed: true }, file, null, { fields: "id" });
    } catch {
      console.warn("Feedback image cleanup failed");
    }
  }
}
