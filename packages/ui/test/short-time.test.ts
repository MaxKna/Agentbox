import { expect, test } from "bun:test";
import { shortTime } from "../src/components.tsx";

const now = new Date(2026, 11, 29, 23, 0);

test("today: clock time only", () => {
  const t = shortTime(new Date(2026, 11, 29, 9, 5).toISOString(), now);
  expect(t).toContain("09");
  expect(t).toContain("05");
  expect(t).not.toContain(",");
});

test("older: date and time, year only when it differs", () => {
  expect(shortTime(new Date(2026, 11, 28, 14, 3).toISOString(), now)).toContain(",");
  expect(shortTime(new Date(2026, 11, 28, 14, 3).toISOString(), now)).not.toContain("2026");
  expect(shortTime(new Date(2025, 0, 2, 14, 3).toISOString(), now)).toContain("2025");
});
