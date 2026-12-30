const sessionKey = "seleven:pages:session";
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
async function call(pagesAction, fields, signal) {
  const res = await window.fetch(PAGES_API, {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify({ ...fields, pagesAction }),
    signal,
  });
  if (!res.ok) throw Error("Không thể kết nối Google.");
  const data = await res.json();
  function assets(value) {
    if (typeof value === "string" && value.startsWith("/images/"))
      return PAGES_BASE + value;
    if (Array.isArray(value)) return value.map(assets);
    if (value && typeof value === "object")
      for (const key of Object.keys(value)) {
        if (
          ["image", "gallery", "swatchImage"].includes(key) ||
          typeof value[key] === "object"
        )
          value[key] = assets(value[key]);
      }
    return value;
  }
  return assets(data);
}
export async function apiFetch(url, init = {}) {
  const method = init.method || "GET";
  const body = init.body ? JSON.parse(init.body) : {};
  const sessionId = sessionStorage.getItem(sessionKey);
  const perform = async (action, fields = {}) =>
    call(action, fields, init.signal);
  let result;
  if (url.startsWith("/api/shop/session")) {
    if (method === "GET") {
      if (!sessionId)
        return json({ authorized: false });
      result = await perform("session", { sessionId });
      if (result.status === 401) {
        sessionStorage.removeItem(sessionKey);
        return json({ authorized: false });
      }
    } else if (method === "DELETE") {
      result = await perform(url.endsWith("?all=1") ? "logoutAll" : "logout", {
        sessionId,
      });
      if (result.ok || result.status === 401) {
        sessionStorage.removeItem(sessionKey);
        return json({ authorized: false });
      }
    } else {
      result = await perform("login", { code: body.code });
      if (!result.ok && (!result.message || result.message === "Không thể thực hiện yêu cầu.")) {
        const status = await perform("authStatus");
        if (status.authVersion !== "totp-v1")
          result = { ok: false, status: 503, message: "Apps Script chưa được cập nhật sang Google Authenticator." };
        else if (!status.configured)
          result = { ok: false, status: 503, message: "Chưa thiết lập SHOP_TOTP_SECRET trong Apps Script." };
      }
      if (result.ok && result.sessionId) {
        sessionStorage.setItem(sessionKey, result.sessionId);
      }
    }
  } else if (url === "/api/shop/orders" && method === "DELETE")
    result = await perform("deleteOrder", { ...body, sessionId });
  else if (url === "/api/shop/orders") {
    if (method === "PATCH" && Number(body.draft?.shippingSupport) > 0) {
      const status = await perform("authStatus");
      if (status.shippingSupportVersion !== 1)
        return json({ ok: false, message: "Apps Script chưa hỗ trợ lưu Hỗ Trợ Ship. Vui lòng cập nhật script trước khi lưu." }, 409);
    }
    result =
      method === "PATCH"
        ? await perform("saveOrder", {
            sessionId,
            draft: body.draft,
            originalId: body.originalId,
            version: body.version,
          })
        : await perform("orders", {
            stage: body.stage,
            sessionId,
            page: body.page,
            query: body.query,
          });
  } else if (url.startsWith("/api/products")) {
    if (method === "GET") {
      result = url.includes("includeHidden=1")
        ? await perform("inventory", { sessionId })
        : await perform("catalog");
      if (result.ok) return json(result.products);
    } else {
      if (PAGES_BASE && body.product)
        body.product = JSON.parse(JSON.stringify(body.product), (_, v) =>
          typeof v === "string" && v.startsWith(PAGES_BASE + "/images/")
            ? v.slice(PAGES_BASE.length)
            : v,
        );
      result = await perform(
        method === "POST"
          ? "add"
          : body.action === "toggleStatus"
            ? "toggleStatus"
            : "update",
        { id: body.id, product: body.product, status: body.status, sessionId },
      );
    }
  } else if (url === "/api/order/lookup") result = await perform("lookup", { ...body, grant: sessionStorage.getItem("seleven:order:grant") });
  else if (url === "/api/order/by-phone")
    {
    result = await perform("byPhone", { phone: body.phone });
    if (result.ok && result.grant) sessionStorage.setItem("seleven:order:grant", result.grant);
  }
  else throw Error("Unknown API");
  if (result.status === 401 && sessionId) {
    sessionStorage.removeItem(sessionKey);
    window.location.replace(PAGES_BASE + "/auth/");
  }
  return json(result, result.ok ? 200 : result.status || 400);
}
