import { build } from "esbuild";
import { writeFileSync, mkdirSync } from "node:fs";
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
