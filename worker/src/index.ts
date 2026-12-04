interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
  HIT_LIMITER: RateLimit;
  VISIT_LIMITER: RateLimit;
}

interface HitCountRow {
  count: number;
}

interface CountryRow {
  country: string;
  count: number;
}

interface RecentRow {
  country: string;
  trail: string;
  last_seen: string;
}

const visitorIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const botPattern = /bot|crawl|spider|slurp|headless|preview|lighthouse/i;

function allowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  const origins = env.ALLOWED_ORIGINS.split(",").map((value) => value.trim());
  return origins.includes(origin) ? origin : null;
}

function responseHeaders(origin: string | null): Headers {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    Vary: "Origin",
  });
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "Content-Type");
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
  return headers;
}

function json(data: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: responseHeaders(origin),
  });
}

async function hitCount(database: D1Database): Promise<number> {
  const row = await database
    .prepare("SELECT COUNT(*) AS count FROM portfolio_hits")
    .first<HitCountRow>();
  return Number(row?.count ?? 0);
}

// Midnight Korea time (UTC+9): "today" and the live traffic list both start here.
const koreaMidnight = "datetime('now', '+9 hours', 'start of day', '-9 hours')";

async function visitStats(database: D1Database) {
  const [online, today, monthly, total, countries, recent] = await database.batch([
    database.prepare("SELECT COUNT(*) AS count FROM portfolio_visits WHERE last_seen >= datetime('now', '-3 minutes')"),
    database.prepare(`SELECT COUNT(*) AS count FROM portfolio_visits WHERE created_at >= ${koreaMidnight}`),
    database.prepare("SELECT COUNT(*) AS count FROM portfolio_visits WHERE created_at >= datetime('now', '-30 days')"),
    database.prepare("SELECT COUNT(*) AS count FROM portfolio_visits"),
    database.prepare(
      "SELECT country, COUNT(*) AS count FROM portfolio_visits WHERE country != 'XX' GROUP BY country ORDER BY count DESC LIMIT 60",
    ),
    database.prepare(
      `SELECT country, trail, last_seen FROM portfolio_visits WHERE last_seen >= ${koreaMidnight} ORDER BY last_seen DESC LIMIT 10`,
    ),
  ]);
  return {
    online: Number((online.results[0] as HitCountRow | undefined)?.count ?? 0),
    today: Number((today.results[0] as HitCountRow | undefined)?.count ?? 0),
    monthly: Number((monthly.results[0] as HitCountRow | undefined)?.count ?? 0),
    total: Number((total.results[0] as HitCountRow | undefined)?.count ?? 0),
    countries: (countries.results as unknown as CountryRow[]).map((row) => ({
      code: row.country,
      count: Number(row.count),
    })),
    recent: (recent.results as unknown as RecentRow[]).map((row) => ({
      code: row.country,
      trail: row.trail ? row.trail.split("|") : [],
      at: `${row.last_seen.replace(" ", "T")}Z`,
    })),
  };
}

// Home sections and desktop apps in the order they were opened, stored as "a|b|c".
function parseTrail(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value
    .filter((label): label is string => typeof label === "string" && /^[ -{}~]{1,32}$/.test(label))
    .slice(0, 24)
    .join("|");
}

async function recordVisit(request: Request, database: D1Database): Promise<boolean> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return false;
  }
  if (!body || typeof body !== "object") return false;
  const { sessionId, trail } = body as { sessionId?: unknown; trail?: unknown };
  if (typeof sessionId !== "string" || !visitorIdPattern.test(sessionId)) return false;
  if (botPattern.test(request.headers.get("User-Agent") ?? "")) return true;

  const cf = request.cf;
  const country = typeof cf?.country === "string" && /^[A-Z]{2}$/.test(cf.country) ? cf.country : "XX";
  await database
    .prepare(
      "INSERT INTO portfolio_visits (session_id, country, trail) VALUES (?1, ?2, ?3) " +
        "ON CONFLICT(session_id) DO UPDATE SET trail = excluded.trail, last_seen = CURRENT_TIMESTAMP",
    )
    .bind(sessionId, country, parseTrail(trail))
    .run();
  return true;
}

async function parseVisitorId(request: Request): Promise<string | null> {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || !("visitorId" in body)) return null;
    const visitorId = (body as { visitorId?: unknown }).visitorId;
    return typeof visitorId === "string" && visitorIdPattern.test(visitorId) ? visitorId : null;
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = allowedOrigin(request, env);
    const suppliedOrigin = request.headers.get("Origin");

    if (suppliedOrigin && !origin) return json({ error: "Origin not allowed" }, 403, null);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: responseHeaders(origin) });
    }
    if (url.pathname === "/api/visits") return visits(request, env, origin);
    if (url.pathname !== "/api/hits") return json({ error: "Not found" }, 404, origin);

    try {
      if (request.method === "GET") {
        return json({ count: await hitCount(env.DB) }, 200, origin);
      }

      if (request.method === "POST") {
        if (!origin) return json({ error: "Origin required" }, 403, null);
        const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
        const { success } = await env.HIT_LIMITER.limit({ key: ip });
        if (!success) return json({ error: "Too many hits" }, 429, origin);

        const visitorId = await parseVisitorId(request);
        if (!visitorId) return json({ error: "Invalid visitor ID" }, 400, origin);

        await env.DB
          .prepare("INSERT OR IGNORE INTO portfolio_hits (visitor_id) VALUES (?1)")
          .bind(visitorId)
          .run();
        return json({ count: await hitCount(env.DB) }, 200, origin);
      }

      return json({ error: "Method not allowed" }, 405, origin);
    } catch {
      return json({ error: "Database unavailable" }, 503, origin);
    }
  },
} satisfies ExportedHandler<Env>;

async function visits(request: Request, env: Env, origin: string | null): Promise<Response> {
  try {
    if (request.method === "GET") return json(await visitStats(env.DB), 200, origin);

    if (request.method === "POST") {
      if (!origin) return json({ error: "Origin required" }, 403, null);
      const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
      const { success } = await env.VISIT_LIMITER.limit({ key: ip });
      if (!success) return json({ error: "Too many visits" }, 429, origin);
      if (!(await recordVisit(request, env.DB))) return json({ error: "Invalid visit" }, 400, origin);
      return json(await visitStats(env.DB), 200, origin);
    }

    return json({ error: "Method not allowed" }, 405, origin);
  } catch {
    return json({ error: "Database unavailable" }, 503, origin);
  }
}
