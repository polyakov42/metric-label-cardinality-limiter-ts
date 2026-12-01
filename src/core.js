/**
 * Metric Label Cardinality Limiter
 *
 * Caps the number of unique label-value groups a collector will record for a
 * metric. The first `limit` distinct groups are accepted; any group not seen
 * before after the cap is reached is rejected.
 *
 * WHY a plain Set of serialized labels: label values are arbitrary strings and
 * we only need membership testing, not ordering or counting per group. A Set
 * gives O(1) average lookup and keeps the implementation dependency-free.
 *
 * The serialization is order-sensitive by design. Two groups with the same
 * key/value pairs but listed in different orders are treated as distinct.
 * This is a deliberate trade-off: canonicalizing keys would require sorting
 * and escaping rules that would slow down the hot path, and callers that care
 * can pass a stable key order.
 */

export class CardinalityLimiter {
  /**
   * @param {number} limit Maximum number of distinct label groups to accept.
   *   Must be a non-negative integer. A limit of 0 rejects every group.
   */
  constructor(limit) {
    if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 0) {
      throw new TypeError('limit must be a non-negative integer');
    }
    this._limit = limit;
    this._seen = new Set();
  }

  /**
   * The configured maximum number of distinct groups.
   * @returns {number}
   */
  get limit() {
    return this._limit;
  }

  /**
   * The number of distinct groups currently tracked.
   * @returns {number}
   */
  get size() {
    return this._seen.size;
  }

  /**
   * Decide whether a group of labels may be recorded.
   *
   * A group already seen is always allowed, even after the cap is reached,
   * because recording it does not increase cardinality. Only genuinely new
   * groups count against the limit.
   *
   * @param {Record<string, string>} labels Key/value pairs describing the group.
   * @returns {boolean} True if the group is within the cap (or already known).
   */
  admit(labels) {
    if (labels === null || typeof labels !== 'object' || Array.isArray(labels)) {
      throw new TypeError('labels must be a plain object');
    }

    const key = serialize(labels);

    if (this._seen.has(key)) {
      return true;
    }

    if (this._seen.size >= this._limit) {
      return false;
    }

    this._seen.add(key);
    return true;
  }

  /**
   * Forget all tracked groups, resetting the limiter to its initial state.
   * The configured limit is preserved.
   */
  reset() {
    this._seen.clear();
  }
}

/**
 * Turn a label object into a stable string key.
 *
 * WHY JSON.stringify with a sorted key list: object property order is not
 * guaranteed to be stable across callers, so we sort keys before serializing.
 * Values are coerced with String() so numbers and booleans work without the
 * caller having to normalize them.
 *
 * @param {Record<string, string>} labels
 * @returns {string}
 */
function serialize(labels) {
  const keys = Object.keys(labels).sort();
  const parts = [];
  for (const key of keys) {
    parts.push(JSON.stringify(key));
    parts.push(JSON.stringify(String(labels[key])));
  }
  return parts.join(':');
}
