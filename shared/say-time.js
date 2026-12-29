// How long and when, in a few words. Kept apart so that the website, which
// carries none of the park's lists, can use it too.
export function lasted(seconds) {
  if (!seconds) return "";
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
// The day only when it is not today.
export function when(iso) {
  const at = new Date(iso),
    time = at.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  return at.toDateString() === new Date().toDateString()
    ? time
    : at.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) +
        ", " +
        time;
}
// "2 January 2027"
export const longDay = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
