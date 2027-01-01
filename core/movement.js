// How fast a visitor and the campus cart move, on every campus.

// The owner's choice (1 January 2027): everything a visitor does on the move
// goes 1.2 times as fast as the figures below it. It puts the cart above its
// maker's rated 14 mph (6.2 m/s, Cushman Shuttle 4), so this is the pace of a
// visit and not a claim about the real vehicle.
export const TEMPO = 1.2;
const quick = (speed) => Math.round(speed * TEMPO * 1000) / 1000;

// Visitor movement design speeds in metres per second.
export const PACE = Object.freeze({ walk: quick(1.55), run: quick(3.65) });

// The cart's ranges, in metres per second: walking pace for a yard, the works
// roads, and the open road, which is also the most it does by itself.
export const CART_PACE = Object.freeze({
  yard: quick(1.4),
  works: quick(3.8),
  road: quick(6.2),
  reverse: quick(1.55),
});
// How quickly it gathers speed, in metres per second squared.
export const CART_PICKUP = Object.freeze({
  own: quick(1.48),
  byHand: quick(1.45),
});
