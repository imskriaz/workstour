// Gets the graphics card's programs ready without stopping the page. A
// program that is used before it is finished blocks everything else, which on
// a modest computer is seconds for a scene with many materials.

// Reading each program's messages waits for it to finish, so only builds that
// are being checked do it.
export function quietShaders(renderer) {
  renderer.debug.checkShaderErrors =
    import.meta.env?.MODE !== undefined &&
    import.meta.env.MODE !== "production";
  return renderer;
}

// A picture that waits longer is better shown late than never.
const LONGEST = 15000;

// Starts every program `scene` needs as it is now and resolves when they are
// all done. Other programs may be drawn with meanwhile.
export async function prepareScene(renderer, scene, camera) {
  renderer.compile(scene, camera);
  const waiting = new Set(renderer.info.programs ?? []);
  const until = performance.now() + LONGEST;
  while (waiting.size && performance.now() < until) {
    for (const program of waiting)
      if (!program.isReady || program.isReady()) waiting.delete(program);
    if (waiting.size) await new Promise((done) => setTimeout(done, 16));
  }
}
