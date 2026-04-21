const DEFAULT_TTL_MS = 60 * 60 * 1000;
const MAX_ENTRIES = 10_000;

class ViewDedup {
  constructor({ ttlMs = DEFAULT_TTL_MS, maxEntries = MAX_ENTRIES } = {}) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.store = new Map();
  }

  shouldCount(key) {
    const now = Date.now();
    this.#sweepIfNeeded(now);

    const expiresAt = this.store.get(key);
    if (expiresAt && expiresAt > now) {
      return false;
    }

    this.store.delete(key);
    this.store.set(key, now + this.ttlMs);
    return true;
  }

  #sweepIfNeeded(now) {
    if (this.store.size < this.maxEntries) return;
    for (const [k, expiresAt] of this.store) {
      if (expiresAt <= now) this.store.delete(k);
      if (this.store.size < this.maxEntries) break;
    }
    if (this.store.size >= this.maxEntries) {
      const overflow = this.store.size - Math.floor(this.maxEntries * 0.9);
      let dropped = 0;
      for (const k of this.store.keys()) {
        if (dropped >= overflow) break;
        this.store.delete(k);
        dropped += 1;
      }
    }
  }
}

const postViewDedup = new ViewDedup();

module.exports = { ViewDedup, postViewDedup };
