import { expect, test } from "bun:test";
import type { SessionEvent } from "@agentbox/shared";
import { currentActivity, elapsed, toolStatus } from "../src/pages/Sessions.tsx";

let id = 0;
const ev = (
  kind: SessionEvent["kind"],
  data: Record<string, unknown> = {},
  at = "2026-12-30T00:00:00Z",
) => ({ id: ++id, at, kind, data }) as SessionEvent;

test("a running tool names itself, timed from the turn's prompt", () => {
  const a = currentActivity([
    ev("user", { text: "go" }, "2026-12-30T00:00:00Z"),
    ev("thought", { text: "hm" }, "2026-12-30T00:01:00Z"),
    ev("tool", { title: "npm test", status: "in_progress" }, "2026-12-30T00:02:00Z"),
  ]);
  expect(a).toEqual({ label: "Running: npm test", since: "2026-12-30T00:00:00Z" });
});

test("other last events", () => {
  expect(currentActivity([ev("user"), ev("thought")]).label).toBe("Thinking");
  expect(currentActivity([ev("user"), ev("agent")]).label).toBe("Writing");
  expect(currentActivity([ev("user"), ev("question")]).label).toBe("Waiting for an answer");
  expect(currentActivity([ev("user")]).label).toBe("Waiting for the agent");
  expect(currentActivity([ev("user"), ev("tool", { status: "completed" })]).label).toBe("Working");
  expect(currentActivity([]).since).toBeNull();
});

test("elapsed", () => {
  expect(elapsed(0, 30_000)).toBe("<1 min");
  expect(elapsed(0, 25 * 60_000)).toBe("25 min");
  expect(elapsed(0, 65 * 60_000)).toBe("1 h 5 min");
  expect(elapsed(0, 120 * 60_000)).toBe("2 h");
});

test("open tools show no result once the turn is over", () => {
  expect(toolStatus("pending", true)).toBe("pending");
  expect(toolStatus("in_progress", true)).toBe("in_progress");
  expect(toolStatus("pending", false)).toBe("no_result");
  expect(toolStatus(undefined, false)).toBe("no_result");
  expect(toolStatus("completed", false)).toBe("completed");
  expect(toolStatus("failed", false)).toBe("failed");
});
