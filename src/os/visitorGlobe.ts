import { newVisitorId } from "./hitCounter";
import { windowOpenedEvent } from "./windowManager";
import type { Globe, GlobeOptions } from "./visitorGlobeRenderer";

const sessionKey = "mingyun-os:visit-session";
const pollMs = 60_000;
const trailDelayMs = 3_000;
const minGapMs = 6_000;

export interface VisitorStats {
  online: number;
  today: number;
  monthly: number;
  total: number;
  countries: { code: string; count: number }[];
  recent: { code: string; trail: string[]; at: string }[];
}

export class VisitorStatsClient {
  constructor(
    private readonly apiUrl: string,
    private readonly storage: Storage = window.sessionStorage,
    private readonly fetcher: typeof fetch = window.fetch.bind(window),
  ) {}

  // Upserts this tab's visit (also its "online" heartbeat) and returns the current totals.
  async record(trail: string[]): Promise<VisitorStats> {
    const response = await this.fetcher(`${this.apiUrl.replace(/\/$/, "")}/api/visits`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: this.sessionId(), trail }),
    });
    if (!response.ok) throw new Error(`Visit API returned ${response.status}`);
    const data = (await response.json()) as Partial<VisitorStats>;
    return {
      online: Number(data.online) || 0,
      today: Number(data.today) || 0,
      monthly: Number(data.monthly) || 0,
      total: Number(data.total) || 0,
      countries: Array.isArray(data.countries) ? data.countries : [],
      recent: Array.isArray(data.recent) ? data.recent : [],
    };
  }

  private sessionId(): string {
    try {
      const existing = this.storage.getItem(sessionKey);
      if (existing) return existing;
      const id = newVisitorId();
      this.storage.setItem(sessionKey, id);
      return id;
    } catch {
      return newVisitorId();
    }
  }
}

/** One poller per page, shared by the home panel and the desktop widget. */
export class VisitorFeed {
  latest: VisitorStats | null = null;
  failed = false;
  private readonly trail: string[] = [];
  private readonly listeners = new Set<() => void>();
  private started = false;
  private lastSent = 0;
  private timer: number | undefined;

  constructor(private readonly client: VisitorStatsClient | null) {}

  get connected(): boolean {
    return this.client !== null;
  }

  subscribe(listener: () => void): void {
    this.listeners.add(listener);
    listener();
    if (this.started || !this.client) return;
    this.started = true;
    this.send();
    window.setInterval(() => this.send(), pollMs);
    document.addEventListener("visibilitychange", () => this.send());
  }

  note(label: string): void {
    if (this.trail.includes(label)) return;
    this.trail.push(label);
    if (!this.client || this.timer !== undefined) return;
    const wait = Math.max(trailDelayMs, this.lastSent + minGapMs - Date.now());
    this.timer = window.setTimeout(() => {
      this.timer = undefined;
      this.send();
    }, wait);
  }

  private send(): void {
    if (!this.client || document.hidden) return;
    this.lastSent = Date.now();
    this.client.record(this.trail.slice(0, 24)).then(
      (stats) => {
        this.latest = stats;
        this.failed = false;
        this.listeners.forEach((listener) => listener());
      },
      () => {
        this.failed = true;
        this.listeners.forEach((listener) => listener());
      },
    );
  }
}

let sharedFeed: VisitorFeed | undefined;

export function visitorFeed(): VisitorFeed {
  if (sharedFeed) return sharedFeed;
  const apiUrl = import.meta.env.VITE_HIT_COUNTER_API_URL?.trim();
  const feed = new VisitorFeed(apiUrl ? new VisitorStatsClient(apiUrl) : null);
  document.addEventListener(windowOpenedEvent, (event) => feed.note(String((event as CustomEvent<string>).detail)));
  sharedFeed = feed;
  return feed;
}

/** Adds a home section, "Desktop" or an app name to this visit's trail. */
export function noteVisit(label: string): void {
  visitorFeed().note(label);
}

const flagUrls = import.meta.glob<string>("/node_modules/flag-icons/flags/4x3/*.svg", {
  query: "?url",
  import: "default",
  eager: true,
});
const regionNames = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

export function countryName(code: string): string {
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

export function relativeTime(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (!Number.isFinite(minutes) || minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 60 / 24)}d`;
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function flag(code: string): HTMLElement {
  const url = flagUrls[`/node_modules/flag-icons/flags/4x3/${code.toLowerCase()}.svg`];
  if (!url) return node("span", "visitors__flag visitors__flag--code", code);
  const image = node("img", "visitors__flag");
  image.src = url;
  image.alt = "";
  image.loading = "lazy";
  return image;
}

type Variant = "home" | "desktop";

const periods = [
  ["Today", "today"],
  ["Month", "monthly"],
  ["Total", "total"],
] as const;

function createVisitors(variant: Variant, feed: VisitorFeed, globeOptions: GlobeOptions): HTMLElement {
  const panel = node("section", `visitors ${variant}-visitors`);
  panel.setAttribute("aria-label", "Visitors: globe, flag counter and live traffic");

  const title = node("div", variant === "home" ? "home-panel-title" : "visitors__header");
  if (variant === "home") title.append(Object.assign(node("img", "home-icon"), { src: "/icons/world.png", alt: "" }));
  title.append("Visitors");

  const screen = node("div", "visitors__screen");
  const canvas = node("canvas", "visitors__globe");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Globe of visitor countries. Drag to turn it.");
  const tooltip = node("div", "visitors__tip");
  tooltip.setAttribute("role", "status");
  tooltip.hidden = true;
  screen.append(canvas, tooltip);

  // The middle figure starts at Today; clicking it quietly cycles through Month and Total.
  let period = 0;
  const stats = node("div", variant === "home" ? "home-stats visitors__stats" : "visitors__stats");
  const values = (["Online", "Period", "Nations"] as const).map((label) => {
    const value = node("strong", variant === "home" ? "home-stat__screen" : "visitors__value", "—");
    const caption = node("span", "", label === "Period" ? periods[0][0] : label);
    if (label === "Online") caption.prepend(node("i", "visitors__led"));
    const statClass = variant === "home" ? "home-stat" : "visitors__stat";
    const stat = label === "Period" ? node("button", `${statClass} visitors__period`) : node("div", statClass);
    if (stat instanceof HTMLButtonElement) {
      stat.type = "button";
      stat.title = "Today · Month · Total";
      stat.addEventListener("click", () => {
        period = (period + 1) % periods.length;
        caption.textContent = periods[period][0];
        render();
      });
    }
    if (variant === "home") stat.append(caption, value);
    else stat.append(value, caption);
    stats.append(stat);
    return value;
  });

  const tabs = node("div", "visitors__tabs");
  tabs.setAttribute("role", "tablist");
  const list = node("ul", "visitors__list");
  list.setAttribute("role", "tabpanel");
  list.setAttribute("aria-live", "polite");

  let globe: Globe | null = null;
  let active: "flags" | "traffic" = "flags";
  const empty = (text: string) => list.replaceChildren(node("li", "visitors__empty", text));

  const tabButtons = (["flags", "traffic"] as const).map((id) => {
    const tab = node("button", "visitors__tab", id === "flags" ? "Flag Counter" : "Live Traffic");
    tab.type = "button";
    tab.setAttribute("role", "tab");
    tab.addEventListener("click", () => {
      active = id;
      renderList();
    });
    tabs.append(tab);
    return [id, tab] as const;
  });

  const renderList = (): void => {
    tabButtons.forEach(([id, tab]) => tab.setAttribute("aria-selected", String(id === active)));
    const latest = feed.latest;
    if (!latest) return empty(feed.connected && !feed.failed ? "Loading..." : "Visitor log is offline.");
    const rows: HTMLLIElement[] = [];
    if (active === "flags") {
      latest.countries.forEach((country) => {
        const button = node("button", "visitors__row");
        button.type = "button";
        button.title = `Show ${countryName(country.code)} on the globe`;
        button.append(
          flag(country.code),
          node("span", "visitors__name", countryName(country.code)),
          node("span", "visitors__count", country.count.toLocaleString("en-US")),
        );
        button.addEventListener("click", () => globe?.focusCountry(country.code));
        const item = node("li");
        item.append(button);
        rows.push(item);
      });
      if (!rows.length) return empty("Waiting for the first visitor.");
    } else {
      latest.recent.forEach((visit) => {
        const item = node("li", "visitors__row");
        const name = node("span", "visitors__name", countryName(visit.code));
        if (visit.trail.length) {
          const trail = node("small", "visitors__trail", visit.trail.join(" › "));
          trail.title = visit.trail.join(" › ");
          name.append(trail);
        }
        item.append(flag(visit.code), name, node("span", "visitors__count", relativeTime(visit.at)));
        rows.push(item);
      });
      if (!rows.length) return empty("No recent visits yet.");
    }
    list.replaceChildren(...rows);
    list.scrollTop = 0;
  };

  const pins = () =>
    (feed.latest?.countries ?? []).map((country) => ({ code: country.code, label: countryName(country.code), count: country.count }));

  const render = (): void => {
    const latest = feed.latest;
    if (latest) {
      values[0].textContent = String(latest.online);
      values[1].textContent = latest[periods[period][1]].toLocaleString("en-US");
      values[2].textContent = String(latest.countries.length);
    }
    globe?.setPins(pins());
    renderList();
  };

  // d3-geo and the land map are only fetched once the globe scrolls into view.
  const loadGlobe = (): void => {
    void import("./visitorGlobeRenderer").then(({ createGlobe }) => {
      globe = createGlobe(canvas, tooltip, globeOptions);
      globe.setPins(pins());
    }, () => undefined);
  };
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadGlobe();
    });
    observer.observe(canvas);
  } else {
    loadGlobe();
  }

  panel.append(title, screen, stats, tabs, list);
  feed.subscribe(render);
  return panel;
}

export function createVisitorPanel(feed: VisitorFeed = visitorFeed()): HTMLElement {
  return createVisitors("home", feed, { size: 96, stars: true });
}

export function createDesktopVisitors(feed: VisitorFeed = visitorFeed()): HTMLElement {
  return createVisitors("desktop", feed, { size: 80 });
}
