const buckets = new Map();

function pruneBucket(bucket, windowMs) {
  const now = Date.now();
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);
}

export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 100, keyPrefix = "" } = {}) {
  return (req, res, next) => {
    const key = `${keyPrefix}:${req.ip ?? req.socket.remoteAddress ?? "unknown"}`;
    let bucket = buckets.get(key);

    if (!bucket) {
      bucket = { timestamps: [] };
      buckets.set(key, bucket);
    }

    pruneBucket(bucket, windowMs);

    if (bucket.timestamps.length >= max) {
      return res.status(429).json({
        detail: "Qua nhieu yeu cau. Vui long thu lai sau."
      });
    }

    bucket.timestamps.push(Date.now());
    return next();
  };
}
