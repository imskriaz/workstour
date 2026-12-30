# Progressive touch-pad controls

## 30 December 2026

The on-screen touch pad now carries its measured drag power into the walking controller. A short drag remains gentle, a larger drag increases pace continuously, and the run threshold is reachable before the thumb leaves the pad. A radial out–in–out motion while holding the pad boosts the current gesture into run or the Road range. Manual cart driving keeps the same collision, steering and brake interlocks while selecting Yard, Works and Road ranges at progressively larger drags.

Focused Chrome 159 unit coverage in `tests/touch.test.js` passed. The complete `npm run check` gate then passed on v1.2.41 with 556 tests, 546 passed, 10 PostgreSQL skips, 0 failures and a successful Vite production build. It checks neutral travel, half/full stick magnitude, walk/run hysteresis, the three drive ranges, steering and reverse, collision stopping, the new small-to-large pace ordering and the out–in–out boost result. This is software input evidence. Device-specific touch latency and physical vehicle acceptance remain open.

The UI stays compact because the existing single pad, ring and touch target are unchanged. No new control or overlay was added.
