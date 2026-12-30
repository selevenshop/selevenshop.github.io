import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { qrSvg } from "./totp-qr.mjs";

const email = process.argv[2];
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: node scripts/setup-totp.mjs your@email.com");
  process.exit(1);
}
const keyFile = ".totp-setup-key.local";
const qrFile = ".totp-setup.svg";
if (existsSync(keyFile) || existsSync(qrFile)) {
  console.error("Enrollment files already exist. Keep them until setup is complete.");
  process.exit(1);
}
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
let bits = 0, value = 0, secret = "";
for (const byte of randomBytes(20)) {
  value = (value << 8) | byte;
  bits += 8;
  while (bits >= 5) { bits -= 5; secret += alphabet[(value >>> bits) & 31]; }
}
const uri = "otpauth://totp/" + encodeURIComponent("Seleven:" + email) +
  "?secret=" + secret + "&issuer=Seleven";
const qr = qrSvg(uri);
writeFileSync(keyFile, secret + "\n", { mode: 0o600, flag: "wx" });
writeFileSync(qrFile, qr, { mode: 0o600, flag: "wx" });
console.log("Enrollment files created locally. Keep them private.");
