// Fetches injuries, venues, lineups and standings from ESPN's public JSON feeds.
// No key needed. Runs server-side so browsers never hit cross-site limits.
const cache = new Map();
const TTL_MS = 300000; // 5 minutes
const ALLOWED = /^\/apis\/(site\/v2|v2)\/sports\/[a-z-]+\/[a-z0-9.\-]+\/(scoreboard|summary|injuries|standings)$/;
const PARAMS = ["dates", "event", "limit"];

export default async (req) => {
  const url = new URL(req.url);
  const path = url.searchParams.get("path") || "";
  const json = (body, status, extra = {}) =>
    new Response(body, { status, headers: { "content-type": "application/json", ...extra } });
  if (!ALLOWED.test(path)) return json(JSON.stringify({ message: "Unsupported path." }), 400);

  const upstream = new URL("https://site.api.espn.com" + path);
  for (const k of PARAMS) { const v = url.searchParams.get(k); if (v) upstream.searchParams.set(k, v); }
  const key = upstream.toString();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < TTL_MS) return json(hit.body, 200, { "x-cache": "hit" });

  const r = await fetch(upstream, { headers: { "user-agent": "Mozilla/5.0 SharpSlate" } });
  const body = await r.text();
  if (r.ok) cache.set(key, { t: Date.now(), body });
  return json(body, r.status, { "cache-control": "public, max-age=120" });
};

export const config = { path: "/api/espn" };
