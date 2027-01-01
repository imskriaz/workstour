import { drawOutdoor } from "./outdoor-forms.js";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Softbox reflections give stainless tanks and painted guards shape under the roof.
// The outdoor sky is a single equirectangular texture, generated once per visit.
export function daylight(scene, renderer) {
  const texture = drawOutdoor(scene, "sky", {});
  const generator = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const interior = generator.fromScene(room, 0.04);
  const exterior = generator.fromEquirectangular(texture);
  room.dispose();
  generator.dispose();
  scene.background = texture;
  let skyPhoto = null,
    closed = false;
  new T.TextureLoader().load(
    "/landscape/day-sky.jpg",
    (map) => {
      if (closed) {
        map.dispose();
        return;
      }
      skyPhoto = map;
      map.colorSpace = T.SRGBColorSpace;
      map.mapping = T.EquirectangularReflectionMapping;
      scene.background = map;
      scene.backgroundRotation.y = 0.74;
      scene.backgroundIntensity = 1.04;
    },
    undefined,
    () => {},
  );
  function indoors(inside) {
    scene.environment = inside ? interior.texture : exterior.texture;
    scene.environmentIntensity = inside ? 0.55 : 0.48;
  }
  indoors(false);
  return {
    indoors,
    dispose() {
      closed = true;
      skyPhoto?.dispose();
      scene.background = scene.environment = null;
      interior.dispose();
      exterior.dispose();
      texture.dispose();
    },
  };
}
