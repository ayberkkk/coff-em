/** Basit, süreç içi token bucket. Tek API örneği için yeterli. */
export interface BucketOptions {
  /** Kova kapasitesi (anlık patlama) */
  capacity: number;
  /** Saniyede eklenen jeton */
  refillPerSec: number;
}

export class RateLimiter {
  private buckets = new Map<string, { tokens: number; at: number }>();

  constructor(private opts: BucketOptions, private now: () => number = Date.now) {}

  /** Jeton varsa düşer ve true döner. */
  take(key: string): boolean {
    const t = this.now();
    const b = this.buckets.get(key) ?? { tokens: this.opts.capacity, at: t };
    b.tokens = Math.min(this.opts.capacity, b.tokens + ((t - b.at) / 1000) * this.opts.refillPerSec);
    b.at = t;
    const ok = b.tokens >= 1;
    if (ok) b.tokens -= 1;
    this.buckets.set(key, b);
    if (this.buckets.size > 10_000) this.sweep(t);
    return ok;
  }

  /** Tamamen dolmuş (artık takip gerektirmeyen) kovaları at. */
  private sweep(t: number) {
    for (const [k, b] of this.buckets) {
      if (b.tokens + ((t - b.at) / 1000) * this.opts.refillPerSec >= this.opts.capacity) this.buckets.delete(k);
    }
  }
}
