/**
 * ICE servers for the meeting room.
 *
 * STUN (free) lets browsers find each other, but on mobile data and many campus/office networks a
 * direct connection is blocked. Those calls need a TURN relay. Set ONE of these in the environment:
 *
 *   Cloudflare (recommended: first 1,000 GB a month free)
 *     CLOUDFLARE_TURN_KEY_ID, CLOUDFLARE_TURN_API_TOKEN
 *   Metered
 *     METERED_TURN_APP (e.g. "choply" for choply.metered.live), METERED_TURN_API_KEY
 *   Any TURN server
 *     TURN_URLS (comma-separated), TURN_USERNAME, TURN_CREDENTIAL
 *
 * Provider credentials are short-lived; they're fetched on the server (keys never reach the browser)
 * and cached until close to expiry.
 */
export interface Ice { urls: string | string[]; username?: string; credential?: string }

const STUN: Ice = { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] };
const TTL_SEC = 24 * 3600;

let cache: { at: number; servers: Ice[] } | null = null;
let lastError = "";

export function relayProvider(): "cloudflare" | "metered" | "static" | null {
  if (process.env.CLOUDFLARE_TURN_KEY_ID && process.env.CLOUDFLARE_TURN_API_TOKEN) return "cloudflare";
  if (process.env.METERED_TURN_APP && process.env.METERED_TURN_API_KEY) return "metered";
  if (process.env.TURN_URLS) return "static";
  return null;
}

// Browsers time out on TURN over port 53, so Cloudflare recommends dropping those URLs.
const dropPort53 = (s: Ice): Ice | null => {
  const urls = (Array.isArray(s.urls) ? s.urls : [s.urls]).filter(u => !/:53(\?|$)/.test(u));
  return urls.length ? { ...s, urls } : null;
};

async function fetchRelay(): Promise<Ice[]> {
  const p = relayProvider();
  if (p === "cloudflare") {
    const res = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(process.env.CLOUDFLARE_TURN_KEY_ID!)}/credentials/generate-ice-servers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_TURN_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: TTL_SEC }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Cloudflare TURN answered ${res.status}`);
    const data = (await res.json()) as { iceServers?: Ice | Ice[] };
    const list = Array.isArray(data.iceServers) ? data.iceServers : data.iceServers ? [data.iceServers] : [];
    return list.map(dropPort53).filter((x): x is Ice => !!x && !!x.username);
  }
  if (p === "metered") {
    const res = await fetch(`https://${encodeURIComponent(process.env.METERED_TURN_APP!)}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(process.env.METERED_TURN_API_KEY!)}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Metered TURN answered ${res.status}`);
    const list = (await res.json()) as Ice[];
    return list.filter(x => x.username);
  }
  if (p === "static") {
    const urls = process.env.TURN_URLS!.split(",").map(s => s.trim()).filter(Boolean);
    return [{ urls, username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL }];
  }
  return [];
}

/** STUN plus a TURN relay when one is configured. Never throws: falls back to STUN only. */
export async function getIceServers(): Promise<Ice[]> {
  const fresh = cache && Date.now() - cache.at < (TTL_SEC - 3600) * 1000;
  if (!fresh) {
    try {
      const relay = await fetchRelay();
      cache = { at: Date.now(), servers: relay };
      lastError = relay.length || !relayProvider() ? "" : "the provider returned no TURN servers";
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      console.error("TURN relay unavailable:", lastError);
      if (!cache) return [STUN];
    }
  }
  return [STUN, ...(cache?.servers ?? [])];
}

/** For GET /api/meet/ice-status: whether a relay works, without revealing any credentials. */
export async function relayStatus() {
  const servers = await getIceServers();
  const relay = servers.some(s => s.username);
  return { relay, provider: relayProvider(), ...(lastError ? { error: lastError } : {}) };
}
