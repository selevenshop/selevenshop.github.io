import { build } from "esbuild";
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
mkdirSync("build", { recursive: true });
const result = await build({
  entryPoints: ["scripts/pages/backend.js"],
  bundle: true,
  write: false,
  format: "iife",
  globalName: "SelevenPages",
  target: "es2019",
  charset: "utf8",
  minifyIdentifiers: true,
  legalComments: "none",
});
writeFileSync("build/SelevenPages.txt", result.outputFiles[0].text);
const sheetId =
  process.env.SELEVEN_SHEET_ID ||
  (existsSync("build/SpreadsheetId.txt")
    ? readFileSync("build/SpreadsheetId.txt", "utf8").trim()
    : "");
const source = [
  readFileSync("scripts/google-sheets-order-receipt.gs", "utf8"),
  readFileSync("scripts/shop-webapp.gs", "utf8"),
  readFileSync("scripts/order-sheet-view.gs", "utf8"),
  result.outputFiles[0].text,
].join("\n");
writeFileSync("build/WebApp.template.txt", source);
if (/^[\w-]{20,}$/.test(sheetId)) {
  writeFileSync(
    "build/SELEVENSHOP_API.txt",
    source.replaceAll("__SPREADSHEET_ID__", sheetId),
  );
}
