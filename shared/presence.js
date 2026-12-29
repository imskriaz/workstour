// Visiting together: the rules the browser, the server and the tests share.
// Who sees whom, what a message between visitors may say, and what each kind
// of message does. Design values: no measured load from real visitors yet.
import { cleanAvatar } from "../core/identity.js";

export const PRESENCE = Object.freeze({
  // How often a browser reports where its visitor is, per second.
  sendHz: 4,
  // Seconds without a report before a visitor is taken as gone.
  staleSeconds: 8,
  // The longest message, and how many wait for one visitor at most.
  maxText: 240,
  maxWaiting: 40,
  // What one visitor can send another. "ride" offers a seat in the sender's
  // car, "ride-accept" takes it, "ride-leave" gets out again; "invite" asks
  // them into the sender's group, answered by "invite-accept" or
  // "invite-decline". The park itself sends "group-joined" and "group-left".
  kinds: Object.freeze([
    "text",
    "emote",
    "follow",
    "ride",
    "ride-accept",
    "ride-leave",
    "invite",
    "invite-accept",
    "invite-decline",
  ]),
  // Where words and emotes go: everyone near, the group, or one visitor
  // anywhere in the park.
  channels: Object.freeze(["nearby", "group", "direct"]),
  emotes: Object.freeze(["wave", "thumbs-up", "clap", "point"]),
  // Available; away (set by the park after a while without input); do not
  // disturb, which holds back messages and invitations from outside the
  // group.
  statuses: Object.freeze(["available", "away", "busy"]),
  // Whom a visitor takes messages and invitations from.
  accepts: Object.freeze(["everyone", "group", "nobody"]),
  // The largest group, how long an invitation stands (seconds), and how long
  // without input before a visitor shows as away (seconds).
  groupMax: 8,
  inviteSeconds: 60,
  awaySeconds: 180,
  // How often an open people list asks who is in the park (s).
  rosterSeconds: 3,
  // A visitor shows as typing for this long after their last keystroke (s),
  // and only while their reports keep coming, at most this old (s).
  typingSeconds: 4,
  typingFresh: 1.5,
});

// Words a message may not carry; each is replaced with stars. A short list
// the park can grow; it is a courtesy, not a moderator.
const BLOCKED = ["fuck", "shit", "bitch", "bastard", "cunt", "chod"];
const blocked = new RegExp(`\\b(${BLOCKED.join("|")})\\w*`, "gi");

export function cleanText(raw) {
  // Control characters become spaces; runs of space become one.
  const text = Array.from(String(raw ?? ""), (c) =>
    c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127 ? " " : c,
  )
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, PRESENCE.maxText);
  return text.replace(blocked, (word) => "*".repeat(word.length));
}

const finite = (value, limit) =>
  Number.isFinite(Number(value)) && Math.abs(Number(value)) <= limit;

// A report from a browser made safe, or null when it cannot be one. `floor`
// is 0 on the grounds and the floor's id inside one.
export function cleanReport(raw) {
  if (!raw || typeof raw.campus !== "string") return null;
  if (!/^[a-z0-9-]{1,40}$/.test(raw.campus)) return null;
  const floor = Number(raw.floor ?? 0);
  if (!Number.isInteger(floor) || floor < 0 || floor > 100000) return null;
  if (!["x", "y", "z"].every((k) => finite(raw[k], 100000))) return null;
  return {
    campus: raw.campus,
    floor,
    x: +Number(raw.x).toFixed(2),
    y: +Number(raw.y).toFixed(2),
    z: +Number(raw.z).toFixed(2),
    yaw: finite(raw.yaw, 1000) ? +Number(raw.yaw).toFixed(3) : 0,
    speed: finite(raw.speed, 50) ? +Math.abs(Number(raw.speed)).toFixed(2) : 0,
    seated: raw.seated === true,
    // Whose car this visitor rides in, by that visitor's name, if anyone's.
    riding:
      typeof raw.riding === "string" && /^[\w.-]{1,40}$/.test(raw.riding)
        ? raw.riding
        : null,
    driving: raw.driving === true,
    // The car this visitor drives, where it is and which way it faces.
    car:
      raw.driving === true &&
      raw.car &&
      ["x", "y", "z", "heading"].every((k) => finite(raw.car[k] ?? 0, 100000))
        ? {
            x: +Number(raw.car.x).toFixed(2),
            y: +Number(raw.car.y ?? 0).toFixed(2),
            z: +Number(raw.car.z).toFixed(2),
            heading: +Number(raw.car.heading).toFixed(3),
          }
        : null,
    // A trip on the road to another campus: where to, and how far along.
    trip:
      raw.trip &&
      /^[a-z0-9-]{1,40}$/.test(raw.trip.destination) &&
      finite(raw.trip.distance, 1e6) &&
      finite(raw.trip.total, 1e6)
        ? {
            destination: raw.trip.destination,
            distance: +Number(raw.trip.distance).toFixed(2),
            total: +Number(raw.trip.total).toFixed(2),
          }
        : null,
    avatar: cleanAvatar(raw.avatar),
    status: PRESENCE.statuses.includes(raw.status) ? raw.status : "available",
    // Where this visitor is typing: to those nearby, the group, or one
    // visitor by name. The server tells only those it is meant for.
    typing:
      raw.typing && PRESENCE.channels.includes(raw.typing.channel)
        ? {
            channel: raw.typing.channel,
            to:
              raw.typing.channel === "direct" &&
              typeof raw.typing.to === "string"
                ? raw.typing.to.slice(0, 40)
                : null,
          }
        : null,
    accept: PRESENCE.accepts.includes(raw.accept) ? raw.accept : "everyone",
  };
}

// Whether two visitors can see each other: the same campus, the same floor
// or both on the grounds, and within `radius` metres.
export function canSee(a, b, radius) {
  return (
    a.campus === b.campus &&
    a.floor === b.floor &&
    Math.hypot(a.x - b.x, a.z - b.z) <= radius
  );
}

// Where people sit in a car, in the car's own metres, and how far above the
// seat the eye of a seated visitor is. The visitor's own cart seats them on
// the right; a guest takes the left. Design values from the cart model.
export const TOGETHER = Object.freeze({
  seat: { host: [0.23, 0.22], guest: [-0.23, 0.22], lift: 0.36, hips: 0.2 },
  // How fast a figure catches up with its last report (per second), how
  // far a follower keeps from the leader, and the name tag's height.
  smoothing: 9,
  // How long a figure is carried on at its last speed before it waits for
  // the next report (seconds), and the fastest speed believed (m/s).
  ahead: 0.6,
  fastest: 30,
  followGap: 2.4,
  // How long words or an emote stay over a visitor's head (s).
  bubbleSeconds: 6,
  // Nearer than this to the view, another visitor's figure is not drawn (m).
  tooClose: 0.7,
  // How long a driver's car waits at the gate for a visitor offered a seat
  // to take it (seconds).
  offerWait: 30,
  // A guest whose driver leaves the road this close to its end (metres)
  // has arrived with them; further back, the driver has gone and the guest
  // is put down beside the car.
  arriveWithin: 15,
  tagHeight: 2.05,
});
