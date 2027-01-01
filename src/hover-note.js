import * as T from "three";

// What a stack, rack or bay holds, told when the mouse rests on it and, on a
// click or tap, in the information panel. A factory hangs no explaining
// boards over its stock, so the scene has none (AGENTS.md, section 3).
// The volume is never drawn; only the pointer meets it.
const unseen = new T.MeshBasicMaterial({ visible: false });

export function hoverNote(
  parent,
  targets,
  { x, y, z, width, height, depth },
  subject,
) {
  const volume = new T.Mesh(new T.BoxGeometry(width, height, depth), unseen);
  volume.position.set(x, y, z);
  volume.userData.prompt = subject.holds
    ? `${subject.name}: ${subject.holds}`
    : subject.name;
  volume.userData.use = () => ({ subject });
  parent.add(volume);
  targets.push(volume);
  return volume;
}
