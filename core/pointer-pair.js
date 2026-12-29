// Design tolerances for completed pointer gestures, in ms, CSS pixels and metres.
export const PAIR = {
  ms: 380,
  mousePx: 12,
  touchPx: 24,
  groundMetres: 1.25,
  heightMetres: 0.35,
};

export function isPointerPair(first, second) {
  if (!first || first.pointerType !== second.pointerType) return false;
  const dt = second.timeStamp - first.timeStamp;
  const pixels = Math.hypot(
    second.clientX - first.clientX,
    second.clientY - first.clientY,
  );
  return (
    dt >= 0 &&
    dt <= PAIR.ms &&
    pixels <= (second.pointerType === "touch" ? PAIR.touchPx : PAIR.mousePx)
  );
}
