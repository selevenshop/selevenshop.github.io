import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("./google-sheets-order-receipt.gs", import.meta.url), "utf8");
const Utilities = {
  MacAlgorithm: { HMAC_SHA_1: "sha1" },
  computeHmacSignature(algorithm, value, key) {
    return [...createHmac(algorithm, Buffer.from(key)).update(Buffer.from(value)).digest()]
      .map(byte => byte > 127 ? byte - 256 : byte);
  },
};
const context = vm.createContext({ Utilities });
vm.runInContext(source, context);
const key = context.totpKeyBytes_("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
for (const [seconds, expected] of [[59, "287082"], [1111111109, "081804"], [1111111111, "050471"], [1234567890, "005924"], [2000000000, "279037"], [20000000000, "353130"]]) {
  assert.equal(context.totpCode_(key, Math.floor(seconds / 30)), expected);
}
console.log("TOTP RFC 6238 vectors passed.");

const properties = new Map([["SHOP_TOTP_SECRET", "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"]]);
let now = 1700000000000;
const props = {
  getProperty: key => properties.get(key) ?? null,
  setProperty: (key, value) => properties.set(key, value),
  deleteProperty: key => properties.delete(key),
};
context.PropertiesService = { getScriptProperties: () => props };
context.Date = class extends Date { static now() { return now; } };
const session = "a".repeat(32);
const correct = () => context.totpCode_(key, Math.floor(now / 30000));
const wrong = () => correct() === "000000" ? "111111" : "000000";
for (let i = 0; i < 3; i++) assert.equal(context.totpLogin_(wrong(), session).status, 401);
assert.equal(context.totpLogin_(correct(), session).status, 429);
now += 300000;
assert.equal(context.totpLogin_(correct(), session).ok, true);
assert.equal(properties.has("SHOP_TOTP_FAILURES"), false);
console.log("TOTP lockout checks passed.");
