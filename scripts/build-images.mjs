import { mkdir, readdir, stat, rename } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";

const source = "public/images/products";
const files = (await readdir(source, { recursive: true })).filter((file) =>
  file.endsWith(".png"),
);
async function worker() {
  while (files.length) {
    const file = files.pop();
    const input = join(source, file);
    const modified = (await stat(input)).mtimeMs;
    for (const size of [480, 1440]) {
      const output = join(
        "public/catalog",
        String(size),
        file.replace(/\.png$/, ".webp"),
      );
      if ((await stat(output).catch(() => null))?.mtimeMs >= modified) continue;
      await mkdir(dirname(output), { recursive: true });
      const temp = output + "." + process.pid;
      await sharp(input)
        .resize(size, size, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: size === 480 ? 82 : 88 })
        .toFile(temp);
      await rename(temp, output);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
