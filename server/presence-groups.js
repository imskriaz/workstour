// Groups of visitors, as a party in a multiplayer game: one visitor invites
// another, who accepts or declines; the inviter leads; a member can leave,
// the next member leads when the leader goes, and a group of one is no
// group. Held in memory with the rest of who is in the park.
import { PRESENCE } from "../shared/presence.js";
import { fail } from "./router.js";

export function createGroups({ now = Date.now } = {}) {
  const groups = new Map(),
    memberOf = new Map(),
    // Invitations waiting: to whom, from whom, and when.
    invited = new Map();
  let next = 1;

  const groupOf = (name) => groups.get(memberOf.get(name)) ?? null;
  const view = (group) =>
    group && {
      id: group.id,
      leader: group.leader,
      members: [...group.members],
    };

  function invite(from, to) {
    const mine = groupOf(from);
    if (mine && mine.leader !== from)
      throw fail(403, "Only the group's leader can invite.");
    if (mine && mine.members.size >= PRESENCE.groupMax)
      throw fail(409, "The group is full.");
    if (groupOf(to)) throw fail(409, `${to} is already in a group.`);
    const waiting = invited.get(to) ?? new Map();
    waiting.set(from, now());
    invited.set(to, waiting);
  }
  // `name` takes the invitation from `from`; returns the group joined.
  function accept(name, from) {
    const at = invited.get(name)?.get(from);
    if (!at || now() - at > PRESENCE.inviteSeconds * 1000)
      throw fail(404, "That invitation has gone.");
    invited.get(name).delete(from);
    if (groupOf(name)) throw fail(409, "You are already in a group.");
    let group = groupOf(from);
    if (!group) {
      group = { id: next++, leader: from, members: new Set([from]) };
      groups.set(group.id, group);
      memberOf.set(from, group.id);
    }
    if (group.members.size >= PRESENCE.groupMax)
      throw fail(409, "The group is full.");
    group.members.add(name);
    memberOf.set(name, group.id);
    return view(group);
  }
  function decline(name, from) {
    return Boolean(invited.get(name)?.delete(from));
  }
  // `name` leaves their group; returns the members left behind, to tell.
  function leave(name) {
    invited.delete(name);
    const group = groupOf(name);
    if (!group) return [];
    group.members.delete(name);
    memberOf.delete(name);
    const left = [...group.members];
    if (group.members.size < 2) {
      for (const member of group.members) memberOf.delete(member);
      groups.delete(group.id);
    } else if (group.leader === name) group.leader = left[0];
    return left;
  }
  return {
    invite,
    accept,
    decline,
    leave,
    of: (name) => view(groupOf(name)),
    members: (name) => [...(groupOf(name)?.members ?? [])],
    same: (a, b) =>
      Boolean(memberOf.get(a)) && memberOf.get(a) === memberOf.get(b),
    count: () => groups.size,
  };
}
