import { randomBytes } from "node:crypto";
import { readFileSync, appendFileSync, chmodSync } from "node:fs";
const path = ".env.local";
const env = readFileSync(path, "utf8");
for (const name of [
  "SHOP_SESSION_SECRET",
  "ORDER_ACCESS_SECRET",

]) {
  if (!new RegExp("^" + name + "=", "m").test(env))
    appendFileSync(
      path,
      "\n" + name + "=" + randomBytes(32).toString("base64url") + "\n",
    );
}
chmodSync(path, 0o600);
