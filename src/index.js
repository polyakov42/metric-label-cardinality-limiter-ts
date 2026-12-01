/**
 * Public entry point for the metric-label-cardinality-limiter library.
 *
 * The limiter is intentionally tiny: a single class that tracks how many
 * distinct label-value groups have been seen for a metric and drops new
 * groups once a configured cap is reached. Keeping the surface small makes
 * the trade-off explicit: once the cap is hit, new groups are silently
 * discarded rather than merged or evicted.
 */

export { CardinalityLimiter } from './core.js';
