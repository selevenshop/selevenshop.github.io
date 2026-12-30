import assert from "node:assert/strict";
import {
  createShopSession,
  validShopSession,
  SHOP_ORDER_TTL,
} from "../src/lib/shop-order-auth.ts";

process.env.SHOP_SESSION_SECRET = "x".repeat(32);

const now = Date.now();
const token = createShopSession(now);
assert.equal(validShopSession(token, now), true);
assert.equal(validShopSession(token, now + (SHOP_ORDER_TTL + 1) * 1000), false);
assert.equal(
  validShopSession(token.slice(0, -1) + (token.endsWith("a") ? "b" : "a"), now),
  false,
);
