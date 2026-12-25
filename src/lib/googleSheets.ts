import { PRODUCTS, type Product } from "@/data/products";

/**
 * Parse CSV text into a 2D array of strings, handling quoted fields and escaped quotes.
 */
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        i++;
      } else if (ch === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function safeJsonParse<T>(value: string | undefined, fallback: T): T {
  if (!value || !value.trim()) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function normalizeImagePath(path: string, cateSlug?: string): string {
  const trimmed = path.trim();
  if (!trimmed) return trimmed;
  if (
    trimmed.startsWith("/images/products/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  const cleanPath = trimmed.replace(/^\/+/, "");
  const cleanCate = (cateSlug || "").trim().replace(/^\/+|\/+$/g, "");
  if (cleanCate && !cleanPath.startsWith(`${cleanCate}/`)) {
    return `/images/products/${cleanCate}/${cleanPath}`;
  }
  return `/images/products/${cleanPath}`;
}

function normalizeColors(
  colors: Product["colors"],
  cateSlug?: string,
): Product["colors"] {
  return colors.map((c) => {
    const gallery =
      c.gallery?.map((g) => normalizeImagePath(g, cateSlug)) ?? [];
    const image = c.image
      ? normalizeImagePath(c.image, cateSlug)
      : (gallery[0] ?? "");
    return {
      ...c,
      image,
      gallery,
    };
  });
}

/**
 * Fetch and parse products from Google Sheets (`Product` tab).
 * Falls back to static `PRODUCTS` if the network request fails.
 */
export async function getProductsFromSheet(options?: {
  includeHidden?: boolean;
}): Promise<Product[]> {
  const includeHidden = !!options?.includeHidden;
  try {
    // The original spreadsheet is private. Apps Script exposes only the
    // Product tab as CSV; the Order tab is never read by the catalog.
    const catalogUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
    if (!catalogUrl) return PRODUCTS;
    const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
    if (includeHidden && !secret) return PRODUCTS;
    const res = await fetch(catalogUrl, {
      ...(includeHidden
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "privateInventoryCsv", secret }),
          }
        : {}),
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch Google Sheet: ${res.status}`);
    }

    const csvText = await res.text();
    return parseCatalog(csvText, includeHidden);
  } catch (error) {
    console.error("[getProductsFromSheet] Error:", error);
    return PRODUCTS;
  }
}

export function parseCatalog(
  csvText: string,
  includeHidden = false,
): Product[] {
  const rows = parseCSV(csvText);
  if (rows.length < 2) return PRODUCTS;

  const headers = rows[0].map((h) => h.trim());
  const products: Product[] = [];

  for (let i = 1; i < rows.length; i++) {
    const values = rows[i];
    if (!values || values.every((v) => !v.trim())) continue;

    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = values[idx] ?? "";
    });

    const handle = (record.slug || record.handle || "").trim();
    if (!record.id || !handle) continue;
    const rawStatus = record.status?.trim().toLowerCase();
    const status = rawStatus === "outstock" ? "hidden" : rawStatus;
    if (!includeHidden && status === "hidden") continue;

    function getDefaultOptionDesc(
      label: string,
      custom?: string,
    ): string | undefined {
      const lowerLabel = label.toLowerCase();
      let base = "";
      if (lowerLabel.startsWith("cũ 90%")) {
        base = "Ngoại hình tạm, có vết xước hoặc bóng nhẹ";
      } else if (lowerLabel.startsWith("cũ 98%")) {
        base = "Ngoại hình đẹp, ít trầy xước, có dấu hiệu đã qua sử dụng";
      } else if (lowerLabel.startsWith("new no box")) {
        base = "Hàng mới 100%, không hộp đựng hoặc hộp giấy carton";
      } else if (lowerLabel.startsWith("new seal")) {
        base = "Hàng mới 100%, có hộp và seal hộp đầy đủ";
      } else if (lowerLabel.startsWith("new open box")) {
        base = "Hàng mới 100%, có hộp nhưng đã bóc seal hộp";
      }

      if (!base) return undefined;

      const lowerCustom = (custom || "").toLowerCase();
      if (lowerCustom.includes("usb-bolt")) {
        const hasBolt =
          lowerLabel.includes("đầu thu bolt") ||
          lowerCustom.includes("usb-bolt-free");
        return hasBolt
          ? `${base}, kèm đầu thu Logi Bolt để sử dụng thêm kết nối không dây.`
          : `${base}, chỉ có kết nối bluetooth, cần mua kèm đầu thu Logi Bolt để sử dụng thêm kết nối không dây.`;
      }

      return base;
    }

    const rawOptions = safeJsonParse<Product["options"]>(
      record.options,
      undefined,
    );
    const options = rawOptions?.map((o) => ({
      ...o,
      desc: o.desc?.trim() || getDefaultOptionDesc(o.label, record.custom),
    }));
    const parsedPrice = Number(record.price);
    const optionPrices = options
      ?.map((o) => o.price)
      .filter((p): p is number => typeof p === "number" && !Number.isNaN(p));

    const price =
      !Number.isNaN(parsedPrice) && parsedPrice > 0
        ? parsedPrice
        : optionPrices && optionPrices.length > 0
          ? Math.min(...optionPrices)
          : 0;

    products.push({
      id: record.id.trim(),
      handle,
      status: status || "",
      title: (record.name || record.title || "").trim(),
      model: (
        record.brand ||
        record.cateTab ||
        record.category ||
        record.model ||
        ""
      ).trim(),
      collectionHandle: (
        record.brandSlug ||
        record.cateTabSlug ||
        record.cateSlug ||
        record.categorySlug ||
        record.collectionHandle ||
        ""
      )
        .trim()
        .replace(/^\/+/, ""),
      price,
      currency: record.currency?.trim() || "VND",
      badge: (record.badget || record.badge || "").trim() || undefined,
      custom: record.custom?.trim() || undefined,
      warranty: record.warranty?.trim() || undefined,
      connection: (record.connection?.trim() ||
        "wired") as Product["connection"],
      description: record.description ?? "",
      features: safeJsonParse<string[]>(record.features, []),
      colors: normalizeColors(
        safeJsonParse<Product["colors"]>(record.colors, []),
        record.cateSlug,
      ),
      options,
    });
  }

  return products.length > 0 ? products : PRODUCTS;
}
