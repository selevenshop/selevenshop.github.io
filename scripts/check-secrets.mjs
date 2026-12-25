import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const values = readFileSync(".env.local", "utf8")
  .split(/\r?\n/)
  .filter((line) => /^[A-Z_]+=/.test(line) && !line.startsWith("NEXT_PUBLIC_"))
  .map((line) =>
    line
      .slice(line.indexOf("=") + 1)
      .trim()
      .replace(/^["']|["']$/g, ""),
  )
  .filter((v) => v.length >= 16);
const git = (...args) =>
  execFileSync("git", args, { maxBuffer: 64 * 1024 * 1024 });
for (const file of git("ls-files", "-z")
  .toString()
  .split("\0")
  .filter(Boolean)) {
  const blob = git("show", ":" + file);
  if (
    /(^|\/)\.env($|\.)|\.pem$/.test(file) ||
    values.some((value) => blob.includes(value))
  ) {
    console.error("Kiểm tra thông tin bí mật trong", file);
    process.exitCode = 1;
  }
}
