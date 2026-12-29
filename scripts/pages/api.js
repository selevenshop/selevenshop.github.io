const sessionKey = "seleven:pages:session";
const pending = "seleven:pages:otp";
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
  const challenge = JSON.parse(sessionStorage.getItem(pending) || "{}");
  const perform = async (action, fields = {}) =>
    call(action, fields, init.signal);
  let result;
  if (url === "/api/shop/session/otp") {
    if (method === "GET") result = await perform("captcha");
    else {
      result = await perform("send", {
        captchaId: body.captchaId,
        captcha: body.captcha,
        previous: challenge.challengeId,
      });
      if (result.ok) sessionStorage.setItem(pending, JSON.stringify(result));
    }
  } else if (url.startsWith("/api/shop/session")) {
    if (method === "GET") {
      if (!sessionId)
        return json({ authorized: false, expiresAt: challenge.expiresAt });
      result = await perform("session", { sessionId });
      if (result.status === 401) {
        sessionStorage.removeItem(sessionKey);
        return json({ authorized: false, expiresAt: challenge.expiresAt });
      }
    } else if (method === "DELETE") {
      result = await perform(url.endsWith("?all=1") ? "logoutAll" : "logout", {
        sessionId,
      });
      if (result.ok || result.status === 401) {
        sessionStorage.removeItem(sessionKey);
        sessionStorage.removeItem(pending);
        return json({ authorized: false });
      }
    } else {
      result = await perform("login", {
        challengeId: challenge.challengeId,
        code: body.code,
      });
      if (result.ok && result.sessionId) {
        sessionStorage.setItem(sessionKey, result.sessionId);
        sessionStorage.removeItem(pending);
      }
    }
  } else if (url === "/api/feedback")
    result = await perform(
      method === "POST"
        ? "createFeedback"
        : method === "PATCH"
          ? "editFeedback"
          : method === "DELETE"
            ? "deleteFeedback"
            : body.id
              ? "getFeedback"
              : "listFeedback",
      { ...body, sessionId },
    );
  else if (url === "/api/shop/orders" && method === "DELETE")
    result = await perform("deleteOrder", { ...body, sessionId });
  else if (url === "/api/shop/orders")
    result =
      method === "PATCH"
        ? await perform("saveOrder", {
            sessionId,
            draft: body.draft,
            originalId: body.originalId,
            version: body.version,
            bill: body.bill,
          })
        : await perform("orders", {
            stage: body.stage,
            sessionId,
            page: body.page,
            query: body.query,
          });
  else if (url.startsWith("/api/products")) {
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
  } else if (url === "/api/order")
    result = await perform("order", { order: body });
  else if (url === "/api/order/lookup") result = await perform("lookup", body);
  else if (url === "/api/order/by-phone")
    result = await perform("byPhone", { phone: body.phone });
  else throw Error("Unknown API");
  if (result.status === 401 && sessionId) {
    sessionStorage.removeItem(sessionKey);
    window.location.replace(PAGES_BASE + "/auth/");
  }
  return json(result, result.ok ? 200 : result.status || 400);
}
