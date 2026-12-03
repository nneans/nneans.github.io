
import { describe, expect, it } from "vitest";
import { CloudflareHitCounterStore, LocalHitCounterStore } from "./hitCounter";

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value)),
  };
}

describe("desktop hit counter", () => {
  it("records one local hit and restores it on the next visit", async () => {
    const storage = memoryStorage();
    const store = new LocalHitCounterStore(storage);

    await expect(store.read()).resolves.toEqual({ count: 0, hasHit: false });
    await expect(store.leaveHit()).resolves.toEqual({ count: 1, hasHit: true });
    await expect(store.leaveHit()).resolves.toEqual({ count: 1, hasHit: true });
    await expect(new LocalHitCounterStore(storage).read()).resolves.toEqual({ count: 1, hasHit: true });
  });

  it("reads and records a deduplicated hit through the Worker API", async () => {
    const storage = memoryStorage();
    const visitors = new Set<string>();
    const fetcher: typeof fetch = async (input, init) => {
      expect(String(input)).toBe("https://hits.example.com/api/hits");
      if (init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as { visitorId: string };
        visitors.add(body.visitorId);
      }
      return Response.json({ count: 40 + visitors.size });
    };
    const store = new CloudflareHitCounterStore("https://hits.example.com/", storage, fetcher);

    await expect(store.read()).resolves.toEqual({ count: 40, hasHit: false });
    await expect(store.leaveHit()).resolves.toEqual({ count: 41, hasHit: true });
    await expect(store.leaveHit()).resolves.toEqual({ count: 41, hasHit: true });
    expect(visitors.size).toBe(1);
  });

  it("fails instead of inventing a count when the API is down", async () => {
    const fetcher: typeof fetch = async () => new Response(null, { status: 503 });
    const store = new CloudflareHitCounterStore("https://hits.example.com", memoryStorage(), fetcher);

    await expect(store.read()).rejects.toThrow("503");
  });
});
