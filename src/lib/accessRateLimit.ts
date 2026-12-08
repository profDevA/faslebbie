import "server-only";

/**
 * Wrong-password limit for `/api/access` (D3, Dec 7): 10 wrong tries per IP
 * in 15 minutes, then 429 until the window ends. In memory — it resets when
 * the server restarts and each instance (EC2 pm2, every Vercel function)
 * counts on its own. That's enough to stop scripted guessing on one host.
 */

const LIMIT = 10;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_TRACKED = 5000;

const wrong = new Map<string, { count: number; resetAt: number }>();

/**
 * Visitor IP. `x-real-ip` first (Vercel sets it; nginx when the site config
 * has `proxy_set_header X-Real-IP $remote_addr`), then the LAST
 * `x-forwarded-for` hop — the one the nearest proxy added. The first hop is
 * whatever the visitor sent (nginx's `$proxy_add_x_forwarded_for` appends to
 * it), so keying on it would let a script dodge the limit with fake headers.
 */
export function clientIp(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const hops = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  return hops[hops.length - 1] || "unknown";
}

/** Seconds until this IP may try again, or 0 when it isn't blocked. */
export function retryAfterSeconds(ip: string): number {
  const entry = wrong.get(ip);
  if (!entry) return 0;
  const now = Date.now();
  if (entry.resetAt <= now) {
    wrong.delete(ip);
    return 0;
  }
  return entry.count >= LIMIT ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}

/** Count one wrong password for this IP. */
export function recordWrongAttempt(ip: string): void {
  const now = Date.now();
  const entry = wrong.get(ip);
  if (entry && entry.resetAt > now) {
    entry.count += 1;
    return;
  }
  if (wrong.size >= MAX_TRACKED) {
    for (const [key, e] of wrong) if (e.resetAt <= now) wrong.delete(key);
    if (wrong.size >= MAX_TRACKED) wrong.delete(wrong.keys().next().value as string);
  }
  wrong.set(ip, { count: 1, resetAt: now + WINDOW_MS });
}
