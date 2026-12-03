const countStorageKey = "mingyun-os:hit-count";
const recordedStorageKey = "mingyun-os:hit-recorded";
const remoteVisitorStorageKey = "mingyun-os:remote-hit-visitor";
const remoteRecordedStorageKey = "mingyun-os:remote-hit-recorded";
export const hitEvent = "mingyun-os:hit";

export interface HitCounterState {
  count: number;
  hasHit: boolean;
}

export interface HitCounterStore {
  read(): Promise<HitCounterState>;
  leaveHit(): Promise<HitCounterState>;
}

export class LocalHitCounterStore implements HitCounterStore {
  constructor(private readonly storage: Storage = window.localStorage) {}

  async read(): Promise<HitCounterState> {
    try {
      const parsedCount = Number.parseInt(this.storage.getItem(countStorageKey) ?? "0", 10);
      const count = Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 0;
      return {
        count,
        hasHit: this.storage.getItem(recordedStorageKey) === "true",
      };
    } catch {
      return { count: 0, hasHit: false };
    }
  }

  async leaveHit(): Promise<HitCounterState> {
    const current = await this.read();
    if (current.hasHit) return current;

    const next = { count: current.count + 1, hasHit: true };
    try {
      this.storage.setItem(countStorageKey, String(next.count));
      this.storage.setItem(recordedStorageKey, "true");
    } catch {
    }
    return next;
  }
}

export class CloudflareHitCounterStore implements HitCounterStore {
  constructor(
    private readonly apiUrl: string,
    private readonly storage: Storage = window.localStorage,
    private readonly fetcher: typeof fetch = window.fetch.bind(window),
  ) {}

  async read(): Promise<HitCounterState> {
    const response = await this.fetcher(this.endpoint(), {
      headers: { Accept: "application/json" },
    });
    const data = await responseJson(response);

    return {
      count: normalisedCount(data.count),
      hasHit: this.readStorage(remoteRecordedStorageKey) === "true",
    };
  }

  async leaveHit(): Promise<HitCounterState> {
    if (this.readStorage(remoteRecordedStorageKey) === "true") return this.read();

    const response = await this.fetcher(this.endpoint(), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ visitorId: this.visitorId() }),
    });
    const data = await responseJson(response);

    this.writeStorage(remoteRecordedStorageKey, "true");
    return { count: normalisedCount(data.count), hasHit: true };
  }

  private endpoint(): string {
    return `${this.apiUrl.replace(/\/$/, "")}/api/hits`;
  }

  private visitorId(): string {
    const existing = this.readStorage(remoteVisitorStorageKey);
    if (existing) return existing;

    const visitorId = newVisitorId();
    this.writeStorage(remoteVisitorStorageKey, visitorId);
    return visitorId;
  }

  private readStorage(key: string): string | null {
    try {
      return this.storage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      this.storage.setItem(key, value);
    } catch {
    }
  }
}

export function newVisitorId(): string {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
        const random = Math.floor(Math.random() * 16);
        const value = character === "x" ? random : (random & 0x3) | 0x8;
        return value.toString(16);
      });
}

function normalisedCount(value: unknown): number {
  const count = Number(value);
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

async function responseJson(response: Response): Promise<{ count: unknown }> {
  if (!response.ok) throw new Error(`HIT API returned ${response.status}`);
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("count" in data)) {
    throw new Error("HIT API returned an invalid response");
  }
  return data as { count: unknown };
}

export function createDefaultHitCounterStore(storage: Storage = window.localStorage): HitCounterStore {
  const apiUrl = import.meta.env.VITE_HIT_COUNTER_API_URL?.trim();
  return apiUrl ? new CloudflareHitCounterStore(apiUrl, storage) : new LocalHitCounterStore(storage);
}
