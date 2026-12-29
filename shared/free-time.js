// The time every floor is free to a visitor who has just made an account.
// The park writes it as hours or days, like 12h or 3d; 0 is none.
const WRITTEN = /^([1-9]\d{0,2})\s?([hd])$/;
export const FREE_TIME = /^(0|[1-9]\d{0,2}\s?[hd])$/;

export function freeHours(written) {
  const [, n, unit] = WRITTEN.exec(written) ?? [];
  return n ? Number(n) * (unit === "d" ? 24 : 1) : 0;
}
// In words: "1 day", "12 hours", "3 days".
export function freeTimeName(hours) {
  const [n, unit] =
    hours && hours % 24 === 0 ? [hours / 24, "day"] : [hours, "hour"];
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
}
// When it ends, as a visitor reads it: "12 Dec, 14:05".
export const freeUntilText = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
