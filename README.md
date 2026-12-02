# metric-label-cardinality-limiter-ts

Caps how many unique label-value groups a collector records by discarding extras past a limit.

```js
import { CardinalityLimiter } from './src/index.js';

const limiter = new CardinalityLimiter(2);

limiter.admit({ path: '/home' }); // true
limiter.admit({ path: '/about' }); // true
limiter.admit({ path: '/pricing' }); // false, cap reached
limiter.admit({ path: '/home' }); // true, already known

limiter.size; // 2
limiter.limit; // 2
limiter.reset(); // forgets tracked groups, keeps the limit
```

## Why this exists

Metrics with unbounded label values — request paths, user IDs, error messages —
can explode the number of time series a collector stores. A common mitigation is
to cap cardinality: once a metric has seen a fixed number of distinct label
groups, new groups are dropped. The trade-off here is deliberate: dropped groups
are silently discarded rather than merged into an `other` bucket or evicted by
LRU. That keeps the limiter O(1) per check and dependency-free, but it means the
first groups to arrive win. If you need fairness or aggregation, this is not the
right tool.

## Edge cases

- Label key order is normalized, so `{ a: '1', b: '2' }` and `{ b: '2', a: '1' }`
  are the same group.
- Values are coerced with `String()`, so `{ status: 200 }` and `{ status: '200' }`
  collide.
- A group already seen is always admitted, even after the cap, because it does
  not increase cardinality.
- A limit of `0` rejects every group.
- Non-object labels and non-integer limits throw `TypeError`.
