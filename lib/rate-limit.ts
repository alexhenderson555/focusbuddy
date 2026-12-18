/**
 * In-memory fixed-window rate limit — fine for a single Next.js instance.
 * Pattern mirrors jobskout's Redis-backed RateLimit (apps/api/app/middleware/rate_limit.py):
 * same namespace+key+limit+window shape, so swapping to a shared Redis-backed
 * version later (once this runs behind more than one instance) is a drop-in.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(namespace: string, key: string, limit: number, windowSeconds: number): boolean {
  const bucketKey = `${namespace}:${key}`;
  const now = Date.now();
  const bucket = buckets.get(bucketKey);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowSeconds * 1000 });
    return true;
  }

  bucket.count += 1;
  return bucket.count <= limit;
}
