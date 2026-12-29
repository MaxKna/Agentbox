import { afterEach, expect, test } from "bun:test";
import { api } from "../src/api.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("allSessionEvents pages past the API limit", async () => {
  const total = 4321;
  const asked: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input), "http://x");
    asked.push(`${url.searchParams.get("after")}/${url.searchParams.get("limit")}`);
    const after = Number(url.searchParams.get("after"));
    const limit = Number(url.searchParams.get("limit"));
    const ids = [];
    for (let id = after + 1; id <= Math.min(total, after + limit); id++) ids.push(id);
    const body = ids.map((id) => ({ id, at: "", kind: "agent", data: { text: `${id}` } }));
    return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
  }) as typeof fetch;

  const all = await api.allSessionEvents("s1");
  expect(all.length).toBe(total);
  expect(all.at(-1)?.id).toBe(total);
  expect(asked).toEqual(["0/2000", "2000/2000", "4000/2000"]);
});

test("allSessionEvents stops when the view is gone", async () => {
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    const body = Array.from({ length: 2000 }, (_, i) => ({
      id: calls * 2000 + i,
      at: "",
      kind: "agent",
      data: {},
    }));
    return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  let stopped = false;
  const p = api.allSessionEvents("s1", () => {
    stopped = calls >= 2;
    return stopped;
  });
  await p;
  expect(calls).toBe(2);
});
