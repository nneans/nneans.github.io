import { describe, expect, it } from "vitest";
import {
  countryName,
  createDesktopVisitors,
  createVisitorPanel,
  relativeTime,
  VisitorFeed,
  VisitorStatsClient,
} from "./visitorGlobe";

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

const stats = {
  online: 2,
  today: 5,
  monthly: 1234,
  total: 9876,
  countries: [
    { code: "KR", count: 40 },
    { code: "US", count: 3 },
  ],
  recent: [{ code: "JP", trail: ["About Me", "Desktop", "Time Travel"], at: new Date(Date.now() - 5 * 60_000).toISOString() }],
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function feedWith(fetcher: typeof fetch): VisitorFeed {
  return new VisitorFeed(new VisitorStatsClient("https://hits.example.com", memoryStorage(), fetcher));
}

describe("visitor globe", () => {
  it("keeps one session id and sends the trail of sections and apps", async () => {
    const bodies: { sessionId: string; trail: string[] }[] = [];
    const fetcher: typeof fetch = async (input, init) => {
      expect(String(input)).toBe("https://hits.example.com/api/visits");
      bodies.push(JSON.parse(String(init?.body)));
      return Response.json(stats);
    };
    const client = new VisitorStatsClient("https://hits.example.com/", memoryStorage(), fetcher);

    await expect(client.record(["About Me"])).resolves.toMatchObject({ online: 2, monthly: 1234 });
    await client.record(["About Me", "Desktop"]);
    expect(new Set(bodies.map((body) => body.sessionId)).size).toBe(1);
    expect(bodies[1].trail).toEqual(["About Me", "Desktop"]);
  });

  it("shows the totals, the flag counter and the visit trail on the home page", async () => {
    const panel = createVisitorPanel(feedWith(async () => Response.json(stats)));
    await settle();

    expect([...panel.querySelectorAll(".home-stat")].map((node) => node.textContent)).toEqual([
      "Online2",
      "Today5",
      "Nations2",
    ]);
    const period = panel.querySelector<HTMLButtonElement>(".visitors__period")!;
    period.click();
    expect(period.textContent).toBe("Month1,234");
    period.click();
    expect(period.textContent).toBe("Total9,876");
    period.click();
    expect(period.textContent).toBe("Today5");
    expect([...panel.querySelectorAll(".visitors__row")].map((row) => row.textContent)).toEqual([
      "South Korea40",
      "United States3",
    ]);

    panel.querySelectorAll<HTMLButtonElement>(".visitors__tab")[1].click();
    expect(panel.querySelector(".visitors__trail")?.textContent).toBe("About Me › Desktop › Time Travel");
    expect(panel.querySelector(".visitors__count")?.textContent).toBe("5m");
  });

  it("shares one feed between the home panel and the desktop widget", async () => {
    let requests = 0;
    const feed = feedWith(async () => {
      requests += 1;
      return Response.json(stats);
    });
    createVisitorPanel(feed);
    const desktop = createDesktopVisitors(feed);
    await settle();

    expect(requests).toBe(1);
    expect(desktop.querySelector(".visitors__value")?.textContent).toBe("2");
  });

  it("says the log is offline without an API", () => {
    expect(createVisitorPanel(new VisitorFeed(null)).querySelector(".visitors__list")?.textContent).toBe("Visitor log is offline.");
  });

  it("formats names and times", () => {
    expect(countryName("KR")).toBe("South Korea");
    const now = Date.parse("2026-12-04T12:00:00Z");
    expect(relativeTime("2026-12-04T11:59:40Z", now)).toBe("now");
    expect(relativeTime("2026-12-04T09:00:00Z", now)).toBe("3h");
    expect(relativeTime("2026-12-01T12:00:00Z", now)).toBe("3d");
  });
});
