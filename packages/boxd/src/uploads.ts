import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

/** A file name that is safe on its own: no folders, no control characters, not empty, not too long. */
export function safeName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const clean = base
    // biome-ignore lint/suspicious/noControlCharactersInRegex: strip control characters
    .replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "_")
    .replace(/^\.+/, "")
    .trim();
  const ext = extname(clean).slice(0, 16);
  const stem = clean.slice(0, clean.length - extname(clean).length).slice(0, 100);
  return `${stem || "file"}${ext}`;
}

/**
 * Stores an attachment under ~/uploads/YYYY-MM-DD/ without overwriting an earlier one
 * ("name-2.png"), and returns where it went so the chat can point the agent at it.
 */
export function saveUpload(
  home: string,
  name: string,
  data: string,
  now = new Date(),
): { path: string; size: number } {
  const day = now.toISOString().slice(0, 10);
  const dir = join(home, "uploads", day);
  mkdirSync(dir, { recursive: true });
  const file = safeName(name);
  const ext = extname(file);
  const stem = file.slice(0, file.length - ext.length);
  let path = join(dir, file);
  for (let n = 2; existsSync(path); n++) path = join(dir, `${stem}-${n}${ext}`);
  const bytes = Buffer.from(data, "base64");
  writeFileSync(path, bytes, { mode: 0o644 });
  return { path, size: bytes.length };
}
