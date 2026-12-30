import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { safeName, saveUpload } from "../src/uploads.ts";

describe("uploads", () => {
  test("names: no folders, no control or reserved characters, never empty", () => {
    expect(safeName("../../etc/passwd")).toBe("passwd");
    expect(safeName("C:\\Users\\Max\\Bild 1.png")).toBe("Bild 1.png");
    expect(safeName("a<b>:c?.txt")).toBe("a_b__c_.txt");
    expect(safeName(".hidden")).toBe("hidden");
    expect(safeName("")).toBe("file");
    expect(safeName(`${"x".repeat(300)}.png`)).toBe(`${"x".repeat(100)}.png`);
  });

  test("stored under ~/uploads/<day>/, never overwritten", () => {
    const home = mkdtempSync(join(tmpdir(), "uploads-"));
    const day = new Date("2026-12-30T12:00:00Z");
    const data = Buffer.from("hello").toString("base64");
    const a = saveUpload(home, "shot.png", data, day);
    const b = saveUpload(home, "shot.png", data, day);
    expect(a).toEqual({ path: join(home, "uploads", "2026-12-30", "shot.png"), size: 5 });
    expect(b.path).toBe(join(home, "uploads", "2026-12-30", "shot-2.png"));
    expect(readFileSync(a.path, "utf8")).toBe("hello");
    expect(statSync(a.path).mode & 0o777).toBe(0o644);
  });
});
