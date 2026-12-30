import "./build-images.mjs";
import { build } from "esbuild";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  cpSync,
  rmSync,
  existsSync,
} from "node:fs";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { resolve } from "node:path";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const base = (process.env.PAGES_BASE || "").replace(/\/$/, "");
if (!/^(\/[\w.-]+)?$/.test(base)) throw Error("Invalid Pages base path");
const api = process.env.PAGES_API || process.env.GOOGLE_SHEET_WEBHOOK_URL;
if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(api || ""))
  throw Error("Set PAGES_API to the public Google Apps Script /exec URL");
// Remove pages retired from the storefront on previous builds.
for (const folder of ["checkout", "shop/feedback", "shop/gop-y", "ho-tro/gop-y"]) {
  rmSync(resolve("out", folder), { recursive: true, force: true });
}
// Prevent stale chunks and original PNGs from being uploaded on repeated builds.
for (const folder of ["chunks", "images/products", "catalog"]) {
  rmSync(resolve("out", folder), {recursive: true, force: true});
}
mkdirSync("out", { recursive: true });
const nav = resolve("scripts/pages/navigation.jsx");
await build({
  entryPoints: ["scripts/pages/main.jsx"],
  outdir: "out",
  entryNames: "store",
  chunkNames: "chunks/[name]-[hash]",
  format: "esm",
  splitting: true,
  bundle: true,
  jsx: "automatic",
  target: "es2020",
  minify: true,
  legalComments: "none",
  alias: { "next/link": nav, "next/navigation": nav, "@": resolve("src") },
  define: {
    "process.env.NODE_ENV": '"production"',
    PAGES_API: JSON.stringify(api),
    PAGES_BASE: JSON.stringify(base),
  },
  plugins: [
    {
      name: "static-api",
      setup(builder) {
        builder.onLoad({ filter: /\/src\/.*\.tsx?$/ }, ({ path }) => {
          let source = readFileSync(path, "utf8");
          if (path.endsWith(".tsx"))
            source = source.replaceAll('"/images/', '"' + base + "/images/");
          if (
            source.includes('fetch("/api/') ||
            path.endsWith("/useProducts.ts")
          ) {
            source =
              "import {apiFetch} from " +
              JSON.stringify(resolve("scripts/pages/api.js")) +
              ";\n" +
              source.replace(/\bfetch\((?="\/api\/|url,)/g, "apiFetch(");
          }
          source = source.replaceAll(
            'window.history.replaceState(null, "", nextUrl)',
            'window.history.replaceState(null, "", PAGES_BASE+nextUrl)',
          );
          return {
            contents: source,
            loader: path.endsWith("tsx") ? "tsx" : "ts",
          };
        });
      },
    },
  ],
});
const cssPath = resolve("src/app/globals.css");
const css = await postcss([tailwind()]).process(readFileSync(cssPath, "utf8"), {
  from: cssPath,
});
let fonts = "";
for (const [name, ext] of [
  ["Notie", "otf"],
  ["InstrumentSans", "ttf"],
]) {
  for (const [style, weight] of [
    ["Medium", "100 500"],
    [name === "Notie" ? "Bold" : "SemiBold", "600"],
    [name === "Notie" ? "Black" : "Bold", "700 900"],
  ])
    fonts +=
      "@font-face{font-family:" +
      name +
      ";font-weight:" +
      weight +
      ';font-display:swap;src:url("' +
      base +
      "/fonts/" +
      name +
      "/" +
      name +
      "-" +
      style +
      "." +
      ext +
      '")}';
}
writeFileSync(
  "out/store.css",
  fonts +
    css.css +
    "\n:root{--font-notie:Notie;--font-instrument-sans:InstrumentSans}",
);
for (const name of ["images", "fonts", "catalog"])
  cpSync("public/" + name, "out/" + name, {
    recursive: true,
    filter: (f) => !f.includes(".DS_Store") && !f.startsWith("public/images/products"),
  });
const html =
  '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob: https:; form-action \'self\'; frame-src \'none\'; connect-src https://script.google.com https://script.googleusercontent.com https://diachiviet.com; object-src \'none\'; base-uri \'none\'"><title>Seleven</title><link rel="stylesheet" href="' +
  base +
  '/store.css"></head><body><div id="root"></div><script type="module" src="' +
  base +
  '/store.js" defer></script></body></html>';
for (const page of [
  "",
  "auth",
  "shop",
  "shop/don-hang",
  "shop/don-hang/dang-xu-li",
  "shop/don-hang/dang-van-chuyen",
  "shop/don-hang/da-giao",
  "shop/don-hang/da-tat-toan",
  "shop/san-pham",
  "shop/doanh-thu",
  "search",
  "search/order",
  "search/phone",
  "chuot/logitech-gaming",
  "chuot/logitech-van-phong",
  "chuot/razer-gaming",
  "seleven-shop",
  "pages/about-us",
  "pages/contact",
  "pages/faqs",
]) {
  mkdirSync("out/" + page, { recursive: true });
  writeFileSync("out/" + page + "/index.html", html);
}
writeFileSync("out/404.html", html);
writeFileSync("out/.nojekyll", "");
