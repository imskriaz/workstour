import {
  BoxGeometry,
  AnimationMixer,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  LatheGeometry,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RGBAFormat,
  Sphere,
  Vector2,
  Vector3,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { AVATAR, ID_CARD } from "../core/identity.js";
import { ease } from "../core/math.js";
import { clamp } from "../shared/traversal.js";
import { fitEarDefenders } from "./ear-defenders.js";
import { guardRadioGrip } from "./guard-radio-pose.js";
import { guardSeatPose } from "./guard-seat-pose.js";
import { guardWardrobe } from "./guard-wardrobe.js";

const models = [
  { name: "visitor", helmet: "#ded8be", shadow: 1.0 },
  { name: "technician", helmet: "#d9a33d", shadow: 1.03 },
  { name: "operator", helmet: "#e3c36a", shadow: 0.94 },
];
const loader = new GLTFLoader();
const assets = new Map();
const turn = 2 * Math.PI;
const tuckedWrist = { halfWidth: 0.245, height: 0.88, depth: 0.025 };
const tuckedPalm = new Quaternion().setFromAxisAngle(
  new Vector3(1, 0, 0),
  Math.PI + 0.09,
);

function releaseAsset(name, asset) {
  if (asset.users > 0 || !asset.model) return;
  assets.delete(name);
  const geometries = new Set(asset.guardFits.values()),
    materials = new Set(asset.uniforms.values()),
    textures = new Set(),
    images = new Set();
  asset.model.scene.traverse((node) => {
    if (!node.isMesh) return;
    geometries.add(node.geometry);
    for (const g of asset.lods?.get(node.geometry) || []) geometries.add(g);
    materials.add(node.material);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) {
    for (const property of Object.values(material)) {
      if (property?.isTexture) textures.add(property);
    }
    material.dispose();
  }
  for (const texture of textures) {
    if (texture.image?.close) images.add(texture.image);
    texture.dispose();
  }
  for (const image of images) image.close();
  asset.model = null;
}

function acquireAsset(name) {
  let asset = assets.get(name);
  if (!asset) {
    asset = {
      users: 0,
      model: null,
      uniforms: new Map(),
      guardFits: new Map(),
    };
    asset.lods = new Map();
    asset.pending = Promise.all([
      loader.loadAsync(`/people/${name}.glb`),
      fetch(`/people/${name}.lod`)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null),
    ]).then(
      ([model, levels]) => {
        asset.model = model;
        const count =
          levels?.byteLength >= 12
            ? new DataView(levels).getUint32(0, true)
            : 0;
        const sizes =
          count > 0 && count <= 40 && 4 + count * 8 <= levels.byteLength
            ? new Uint32Array(levels, 4, count * 2)
            : null;
        if (
          sizes &&
          4 + sizes.byteLength + sizes.reduce((n, size) => n + 2 * size, 0) ===
            levels.byteLength
        ) {
          let offset = 4 + sizes.byteLength,
            index = 0;
          model.scene.traverse((m) => {
            if (!m.isSkinnedMesh || index >= sizes.length) return;
            const original = m.geometry,
              choices = [];
            for (let k = 0; k < 2; k++) {
              const size = sizes[index++],
                g = new BufferGeometry();
              for (const key of Object.keys(original.attributes))
                g.setAttribute(key, original.getAttribute(key));
              g.setIndex(
                new BufferAttribute(new Uint16Array(levels, offset, size), 1),
              );
              offset += size * 2;
              g.boundingBox = original.boundingBox;
              g.boundingSphere = original.boundingSphere;
              choices.push(g);
            }
            asset.lods.set(original, choices);
          });
        }
        releaseAsset(name, asset);
        return model;
      },
      (error) => {
        assets.delete(name);
        throw error;
      },
    );
    assets.set(name, asset);
  }
  asset.users++;
  return asset;
}

// A restrained contact shadow keeps feet grounded when the static sun map is between updates.
const shadowSize = 32;
const pixels = new Uint8Array(shadowSize * shadowSize * 4);
for (let y = 0; y < shadowSize; y++) {
  for (let x = 0; x < shadowSize; x++) {
    const r = Math.hypot(
      ((x + 0.5) / shadowSize) * 2 - 1,
      ((y + 0.5) / shadowSize) * 2 - 1,
    );
    pixels[(y * shadowSize + x) * 4 + 3] = Math.round(
      130 * Math.max(0, 1 - r) ** 2,
    );
  }
}
const shadowMap = new DataTexture(pixels, shadowSize, shadowSize, RGBAFormat);
shadowMap.magFilter = shadowMap.minFilter = LinearFilter;
shadowMap.needsUpdate = true;
const shadowGeometry = new PlaneGeometry(0.96, 0.8).rotateX(-Math.PI / 2);
const shadowMaterial = new MeshBasicMaterial({
  map: shadowMap,
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
  toneMapped: false,
});
const helmetGeometry = new LatheGeometry(
  [
    [0.092, -0.003],
    [0.123, -0.003],
    [0.127, 0],
    [0.126, 0.006],
    [0.1, 0.009],
    [0.097, 0.025],
    [0.09, 0.051],
    [0.072, 0.075],
    [0.044, 0.088],
    [0, 0.093],
  ].map(([r, y]) => new Vector2(r, y)),
  28,
);
const helmets = models.map(
  ({ helmet }) => new MeshStandardMaterial({ color: helmet, roughness: 0.48 }),
);
const clothGeometry = new LatheGeometry(
  [
    [0.87, 0],
    [1.0, 0.018],
    [1.07, 0.044],
    [1.0, 0.072],
    [0.82, 0.099],
    [0.54, 0.113],
    [0, 0.119],
  ].map(([r, y]) => new Vector2(r * 0.1, y)),
  24,
);
const clothColors = ["#b7c1b8", "#e1b458", "#8fa9ae", "#ded4b3"].map(
  (color) => new MeshStandardMaterial({ color, roughness: 0.97 }),
);
const headFit = [
  { top: 1.76, z: 0.043, w: 0.91, d: 1.14 },
  { top: 1.604, z: 0.041, w: 1.0, d: 1.12 },
  { top: 1.483, z: 0.05, w: 0.95, d: 1.04 },
];
const uniformTints = AVATAR.tints;
// The ID card everyone wears: upright in a holder, hung from a ribbon round
// the neck. The ribbon and the holder take the colour of what the person is.
// The ribbon is drawn in straight runs, over each shoulder to the chest and in
// to the clip; the card hangs from the clip. Where it lies on each body is a
// design value set by eye: neck and chest as [x, share of height, z], the clip
// as [share of height, z].
const lanyardFit = [
  {
    neck: [0.066, 0.866, 0.018],
    chest: [0.03, 0.768, 0.136],
    clip: [0.672, 0.138],
  },
  {
    neck: [0.064, 0.866, 0.018],
    chest: [0.03, 0.768, 0.136],
    clip: [0.672, 0.138],
  },
  {
    neck: [0.062, 0.866, 0.018],
    chest: [0.03, 0.768, 0.136],
    clip: [0.672, 0.138],
  },
];
const cardMaterial = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
  }),
  ribbonMaterials = new Map(),
  lanyards = new Map(),
  upright = new Vector3(0, 1, 0);
// One straight run of ribbon between two points.
function strap(a, b) {
  const run = new Vector3().subVectors(b, a),
    part = new BoxGeometry(
      ID_CARD.ribbon.width,
      run.length(),
      ID_CARD.ribbon.depth,
    );
  part.applyQuaternion(
    new Quaternion().setFromUnitVectors(upright, run.normalize()),
  );
  return part.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
function painted(part, hex) {
  const count = part.attributes.position.count,
    colours = new Float32Array(count * 3),
    colour = new Color(hex);
  for (let i = 0; i < count; i++) colour.toArray(colours, i * 3);
  part.setAttribute("color", new BufferAttribute(colours, 3));
  return part;
}
// Two shapes for each body: the ribbon with the holder, which take the code
// colour, and the clip with the card's face, which do not.
function lanyardFor(index) {
  if (!lanyards.has(index)) {
    const fit = lanyardFit[index],
      top = headFit[index].top,
      { holder, clip: hook } = ID_CARD,
      clip = new Vector3(0, fit.clip[0] * top, fit.clip[1]),
      cardY = clip.y - hook.height - holder.height / 2 + 0.006,
      face = clip.z + holder.depth / 2,
      runs = [];
    for (const side of [-1, 1]) {
      const neck = new Vector3(
          side * fit.neck[0],
          fit.neck[1] * top,
          fit.neck[2],
        ),
        chest = new Vector3(
          side * fit.chest[0],
          fit.chest[1] * top,
          fit.chest[2],
        );
      runs.push(strap(neck, chest), strap(chest, clip));
    }
    runs.push(
      new BoxGeometry(holder.width, holder.height, holder.depth).translate(
        0,
        cardY,
        clip.z,
      ),
    );
    lanyards.set(index, {
      ribbon: mergeGeometries(runs),
      card: mergeGeometries([
        painted(
          new BoxGeometry(hook.width, hook.height, hook.depth).translate(
            0,
            clip.y - hook.height / 2,
            clip.z,
          ),
          "#b9bdc1",
        ),
        painted(
          new BoxGeometry(
            ID_CARD.width,
            ID_CARD.height,
            ID_CARD.depth,
          ).translate(0, cardY, face),
          "#f4f1e4",
        ),
        // The printed head of the card and the photograph.
        painted(
          new BoxGeometry(ID_CARD.width, 0.02, ID_CARD.depth).translate(
            0,
            cardY + ID_CARD.height / 2 - 0.01,
            face + 0.001,
          ),
          "#23343a",
        ),
        painted(
          new BoxGeometry(0.024, 0.028, ID_CARD.depth).translate(
            0,
            cardY - 0.006,
            face + 0.001,
          ),
          "#9aa7a4",
        ),
      ]),
    });
  }
  return lanyards.get(index);
}
function fitCard(model, index, colour) {
  if (!ribbonMaterials.has(colour))
    ribbonMaterials.set(
      colour,
      new MeshStandardMaterial({ color: colour, roughness: 0.8 }),
    );
  const { ribbon, card } = lanyardFor(index),
    lanyard = new Mesh(ribbon, ribbonMaterials.get(colour)),
    badge = new Mesh(card, cardMaterial);
  lanyard.name = "ID card ribbon";
  badge.name = "ID card";
  lanyard.add(badge);
  model.add(lanyard);
  // Ride with the chest, so the card leans and turns with the person.
  (
    model.getObjectByName("Spine2") ??
    model.getObjectByName("Spine") ??
    model
  ).attach(lanyard);
}
function fitHeadwear(model, head, index, cover, uniform) {
  if (cover === "none") return;
  const hat = cover === "hardhat",
    fit = headFit[index];
  const mesh = new Mesh(
    hat ? helmetGeometry : clothGeometry,
    hat ? helmets[index] : clothColors[uniform % clothColors.length],
  );
  mesh.name = hat ? "Safety helmet" : "Fitted work cap";
  mesh.position.set(0, fit.top - (hat ? 0.076 : 0.093), fit.z);
  mesh.scale.set(fit.w, hat ? 1.1 : 1, fit.d);
  model.add(mesh);
  head.attach(mesh);
}

function workPose(group, model, task) {
  const names = [
    "Hips",
    "Spine",
    "Spine2",
    "Head",
    ...["Left", "Right"].flatMap((side) =>
      ["UpLeg", "Leg", "Foot", "Arm", "ForeArm", "Hand"].map(
        (part) => side + part,
      ),
    ),
  ];
  const bones = Object.fromEntries(
      names.map((n) => [n, model.getObjectByName(n)]),
    ),
    saved = new Map();
  const fingers = new Map();
  if (task === "guard-radio" || task === "reader")
    model.traverse((bone) => {
      if (
        /^(Left|Right)Hand(Index|Middle|Ring|Pinky|Thumb)[1-3]$/.test(bone.name)
      )
        fingers.set(bone, {
          rest: bone.quaternion.clone(),
          animated: new Quaternion(),
        });
    });
  const from = new Vector3(),
    to = new Vector3(),
    rot = new Quaternion(),
    parent = new Quaternion(),
    delta = new Quaternion();
  const hipAt = bones.Hips.position.clone();
  let applied = false,
    tuckedFingers = false;
  const origin = new Vector3(),
    goal = new Vector3(),
    workWrist = new Vector3(),
    workPole = new Vector3(),
    middleAt = new Vector3(),
    axis = new Vector3(),
    pole = new Vector3(),
    firstRay = new Vector3(),
    secondRay = new Vector3();
  function aim(name, x, y, z) {
    const bone = typeof name === "string" ? bones[name] : name,
      end =
        bone?.children.find((b) => b.name.endsWith("Middle1")) ||
        bone?.children.find((b) => b.isBone);
    if (!end) return;
    bone.parent.getWorldQuaternion(parent).invert();
    group.getWorldQuaternion(rot);
    to.set(x, y, z).normalize().applyQuaternion(rot).applyQuaternion(parent);
    from.copy(end.position).normalize().applyQuaternion(bone.quaternion);
    bone.quaternion.premultiply(delta.setFromUnitVectors(from, to));
    bone.updateWorldMatrix(false, false);
  }
  function reachJoint(firstName, middleName, endName, target, bend) {
    const first = bones[firstName],
      middle = bones[middleName],
      end = bones[endName];
    if (!first || !middle || !end) return;
    group.worldToLocal(first.getWorldPosition(origin));
    axis.copy(target).sub(origin);
    const a = middle.position.length(),
      b = end.position.length(),
      d = clamp(axis.length(), Math.abs(a - b) + 0.002, a + b - 0.002);
    axis.normalize();
    goal.copy(origin).addScaledVector(axis, d);
    pole.copy(bend);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const t = (a * a - b * b + d * d) / (2 * d);
    middleAt
      .copy(origin)
      .addScaledVector(axis, t)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - t * t)));
    firstRay.subVectors(middleAt, origin);
    secondRay.subVectors(goal, middleAt);
    aim(firstName, firstRay.x, firstRay.y, firstRay.z);
    aim(middleName, secondRay.x, secondRay.y, secondRay.z);
  }
  function reachWrist(side, wrist, bend) {
    reachJoint(side + "Arm", side + "ForeArm", side + "Hand", wrist, bend);
  }
  function reach(side, target, lift = 0) {
    // Place the wrist a palm length toward the shoulder from the contact point.
    workWrist.copy(target).y += 0.022 + lift;
    workWrist.z += 0.061;
    workPole.set(side === "Left" ? -0.66 : 0.66, -1, 0.3);
    reachWrist(side, workWrist, workPole);
    aim(side + "Hand", 0, -0.12, -1);
  }
  function tuckArms(weight) {
    const blend = 1 - ease(weight);
    for (const side of ["Left", "Right"]) {
      const sign = side === "Left" ? -1 : 1;
      workWrist.set(
        sign * tuckedWrist.halfWidth,
        tuckedWrist.height,
        tuckedWrist.depth,
      );
      workPole.set(sign * 0.4, -1, 0.3);
      reachWrist(side, workWrist, workPole);
      const hand = bones[side + "Hand"];
      if (hand) {
        hand.parent.getWorldQuaternion(parent).invert();
        group.getWorldQuaternion(rot).multiply(tuckedPalm).premultiply(parent);
        hand.quaternion.copy(rot);
      }
      for (const part of ["Arm", "ForeArm", "Hand"]) {
        const bone = bones[side + part];
        if (bone) bone.quaternion.slerp(saved.get(bone), blend);
      }
    }
    for (const [bone, { rest, animated }] of fingers) {
      animated.copy(bone.quaternion);
      bone.quaternion.copy(rest).slerp(animated, blend);
    }
    tuckedFingers = true;
  }
  const radio =
    task === "guard-radio"
      ? guardRadioGrip(group, model, aim, reachWrist)
      : null;
  const seat =
    task === "guard-radio" || task === "reader"
      ? guardSeatPose(group, model, bones, aim, reachJoint, reachWrist)
      : null;
  return {
    restore() {
      radio?.restore();
      seat?.restore();
      if (tuckedFingers) {
        for (const [bone, { animated }] of fingers)
          bone.quaternion.copy(animated);
        tuckedFingers = false;
      }
      if (!applied) return;
      for (const [bone, q] of saved) bone.quaternion.copy(q);
      bones.Hips.position.copy(hipAt);
      applied = false;
    },
    work(time, talking) {
      for (const bone of Object.values(bones))
        if (bone) {
          if (!saved.has(bone)) saved.set(bone, new Quaternion());
          saved.get(bone).copy(bone.quaternion);
        }
      hipAt.copy(bones.Hips.position);
      applied = true;
      const seated = task === "sewing" || task === "desk",
        targets = group.userData.workTargets;
      // Draw the arms close while turning in the narrow D01 desk aisle.
      if (group.userData.guardTurning > 0)
        tuckArms(group.userData.guardTurning);
      if (seated) {
        bones.Hips.position.y = 0.53;
        bones.Hips.position.z = hipAt.z + 0.11;
        bones.Hips.updateMatrixWorld(true);
        for (const side of ["Left", "Right"]) {
          const s = side === "Left" ? -0.1 : 0.1;
          aim(side + "UpLeg", s, -0.18, -1);
          aim(side + "Leg", s, -1, -0.2);
          aim(
            side + "Foot",
            0,
            side === "Right" && group.userData.pedalling ? -0.31 : -0.1,
            -1,
          );
        }
      }
      if (seat && targets?.seatWeight != null) {
        seat.apply(targets);
      } else if (targets) {
        const focusX = (targets.left.x + targets.right.x) * 0.5;
        const review = targets.reviewWeight;
        // The low register is beyond a standing arm's reach. Solve the
        // forward bend before the wrists and blend back to the idle pose.
        aim("Spine", 0, 1, -(review != null ? 1.75 : seated ? 0.38 : 0.16));
        bones.Spine2?.rotateY(-focusX * 0.26);
        bones.Head?.rotateX(-0.15);
        bones.Head?.rotateY(-focusX * 0.48);
        // Raise the palms over the detector on the way to and from the book.
        const lift = review == null ? 0 : 0.04 + 0.26 * (1 - review);
        reach("Left", targets.left, lift);
        reach("Right", targets.right, lift);
        if (review != null && review < 1) {
          for (const [bone, rest] of saved)
            bone.quaternion.slerp(rest, 1 - review);
        }
      }
      // A card being carried to a reader: the right hand goes with it.
      if (group.userData.presenting) reach("Right", group.userData.presenting);
      if (task)
        bones.Head?.rotateY(
          talking ? 0.13 * Math.sin(time * 1.7) : 0.028 * Math.sin(time * 0.66),
        );
      if (bones.Head && group.userData.passCheckPitch) {
        // Pitch around the figure's right axis, which remains horizontal as
        // the idle animation turns the head and bends the spine.
        group.getWorldQuaternion(rot);
        bones.Head.parent.getWorldQuaternion(parent).invert();
        axis.set(1, 0, 0).applyQuaternion(rot).applyQuaternion(parent);
        bones.Head.quaternion.premultiply(
          delta.setFromAxisAngle(axis, -group.userData.passCheckPitch),
        );
      }
      if (group.userData.radioPose) radio?.apply(group.userData.radioPose);
    },
  };
}

export function makeBody(
  scene,
  {
    variant = 0,
    helmet = true,
    cover = helmet ? "hardhat" : "none",
    task = null,
    offset = 0,
    uniform = 0,
    postUniforms = false,
    card = null,
    // True for a figure that presents its card to a reader with its own hand.
    presents = false,
    // Ear defenders: "none", "neck" or "on" (see ear-defenders.js).
    ears = "none",
  } = {},
) {
  let earState = ears,
    earDefenders = null;
  const modelIndex =
    ((variant % models.length) + models.length) % models.length;
  const profile = models[modelIndex];
  const group = new Group();
  group.name = profile.name;
  scene.add(group);
  let animation;
  let gaitPhase = 0;
  let idleTime = modelIndex * 0.74 + offset;
  let moveWeight = 0;
  let runWeight = 0;
  let asset;
  let wardrobe = postUniforms ? guardWardrobe() : null;
  const skins = [];
  let level = 0;
  function setDetail(distance) {
    const next = distance > 17 ? 2 : distance > 6.5 ? 1 : 0;
    if (next === level) return;
    level = next;
    for (const { mesh, geometries } of skins) mesh.geometry = geometries[level];
    wardrobe?.setDetail(level);
  }

  function setMotion(phase, speed = 0, running = false, dt = 1 / 60) {
    gaitPhase = phase;
    idleTime += dt;
    const decay = 1 - Math.exp(-12 * dt);
    moveWeight += (clamp((speed - 0.07) / 0.92, 0, 1) - moveWeight) * decay;
    runWeight += (Number(running) - runWeight) * decay;
    applyPose();
  }

  function applyPose() {
    if (!animation || !group.visible) return;
    const { mixer, idle, walk, run, pose } = animation;
    pose?.restore();
    const cycles = (((gaitPhase / turn) % 1) + 1) % 1;
    idle.time = idleTime % idle.getClip().duration;
    walk.time = cycles * walk.getClip().duration;
    run.time = cycles * run.getClip().duration;
    idle.setEffectiveWeight(1 - moveWeight);
    walk.setEffectiveWeight(moveWeight * (1 - runWeight));
    run.setEffectiveWeight(moveWeight * runWeight);
    mixer.update(0);
    pose?.work(idleTime, group.userData.talking);
  }

  if (typeof document !== "undefined") {
    asset = acquireAsset(profile.name);
    asset.pending
      .then(({ scene: template, animations }) => {
        if (!group.parent) return;
        const model = clone(template);
        model.rotation.y = Math.PI;
        model.updateMatrixWorld(true);
        model.traverse((node) => {
          if (!node.isSkinnedMesh) return;
          if (cover !== "none" && node.material.name === "Hair")
            node.visible = false;
          if (uniform && /Uniform shirt|Outfit/.test(node.material.name)) {
            const k = node.material.name + "/" + uniform;
            if (!asset.uniforms.has(k)) {
              const m = node.material.clone();
              m.color.multiplyScalar(0.97);
              m.color.multiply({
                r: ((uniformTints[uniform] >> 16) & 255) / 255,
                g: ((uniformTints[uniform] >> 8) & 255) / 255,
                b: (uniformTints[uniform] & 255) / 255,
              });
              asset.uniforms.set(k, m);
            }
            node.material = asset.uniforms.get(k);
          }
          const original = node.geometry,
            levels = asset.lods.get(original);
          if (levels) {
            const geometries = [original, ...levels];
            skins.push({ mesh: node, geometries });
            node.geometry = geometries[level];
          }
          node.receiveShadow = true;
          node.boundingSphere = new Sphere(new Vector3(0, 0.9, 0), 1.17);
        });
        wardrobe?.fit(model, asset, skins, level);

        const head = model.getObjectByName("Head");
        fitHeadwear(model, head, modelIndex, cover, uniform);
        if (card) fitCard(model, modelIndex, card);
        earDefenders = fitEarDefenders(model, {
          head: headFit[modelIndex],
          neck: lanyardFit[modelIndex].neck,
        });
        earDefenders.set(earState);
        group.add(model);

        const shade = new Mesh(shadowGeometry, shadowMaterial);
        shade.position.y = 0.016;
        shade.scale.setScalar(profile.shadow);
        shade.raycast = () => {};
        group.add(shade);

        const mixer = new AnimationMixer(model);
        const action = (name) =>
          mixer
            .clipAction(animations.find((clip) => clip.name === name))
            .play();
        animation = {
          mixer,
          idle: action("Idle"),
          walk: action("Walk"),
          run: action("Run"),
          pose: task || presents ? workPose(group, model, task) : null,
        };
        group.userData.modelReady = true;
        applyPose();
      })
      .catch((error) => {
        group.userData.modelFailed = true;
        console.warn(`Character model ${profile.name} is unavailable`, error);
      });
  }

  function dispose() {
    wardrobe = null;
    if (animation) {
      const { mixer } = animation;
      mixer.stopAllAction();
      mixer.uncacheRoot(mixer.getRoot());
      animation = undefined;
    }
    group.traverse((node) => {
      if (node.isSkinnedMesh) node.skeleton.dispose();
    });
    group.removeFromParent();
    group.clear();
    if (asset) {
      asset.users--;
      releaseAsset(profile.name, asset);
      asset = undefined;
    }
  }

  // Ear defenders can be issued, worn and taken off without a new body.
  function setEars(state) {
    earState = state;
    earDefenders?.set(state);
  }

  return {
    group,
    setMotion,
    setDetail,
    setEars,
    setPostUniform(uniform) {
      wardrobe?.set(uniform);
    },
    get ears() {
      return earState;
    },
    dispose,
  };
}
