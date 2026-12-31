import * as T from "three";
import { solid } from "./render-kit.js";

// Blank teaching forms use design dimensions. No signatures, personal
// information or completed checks are simulated.
export function drawPracticeForm(root, { title, fields }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 1086;
  const pen = canvas.getContext("2d");
  pen.fillStyle = "#fffdf5";
  pen.fillRect(0, 0, 1536, 1086);
  pen.fillStyle = "#164e55";
  pen.fillRect(68, 68, 1400, 155);
  pen.fillStyle = "#fff";
  pen.font = "bold 60px Arial";
  pen.fillText(title, 105, 165, 1320);
  pen.fillStyle = "#985027";
  pen.font = "bold 34px Arial";
  pen.fillText("PRACTICE FORM   /   SAMPLE ONLY", 74, 294);
  pen.fillStyle = "#dae7e3";
  pen.fillRect(68, 350, 1400, 94);
  pen.fillStyle = "#143e45";
  pen.font = "bold 39px Arial";
  const col = 1400 / fields.length;
  fields.forEach((field, i) =>
    pen.fillText(field, 88 + i * col, 410, col - 40),
  );
  pen.strokeStyle = "#75918d";
  pen.lineWidth = 3;
  for (let i = 0; i <= 6; i++) pen.strokeRect(68, 350 + i * 94, 1400, 94);
  for (let i = 1; i < fields.length; i++)
    pen.strokeRect(68 + i * col, 350, 1, 658);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Mesh(
    new T.PlaneGeometry(0.297, 0.21),
    new T.MeshStandardMaterial({ map, roughness: 0.92 }),
  );
  face.userData.owned = true;
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.0151;
  root.add(face);
  const box = (x, y, w, h, d, c) => solid(root, "box", x, y, 0, w, h, d, c);
  box(0, 0.002, 0.31, 0.004, 0.222, "#184349");
  for (let i = 0; i < 4; i++)
    box(
      i * 0.00015,
      0.0055 + i * 0.0027,
      0.297,
      0.00275,
      0.21,
      i % 2 ? "#f8f5e7" : "#e6e0cc",
    );
  box(-0.151, 0.01, 0.009, 0.018, 0.221, "#23606a");
  for (let i = -3; i <= 3; i++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(0.011, 0.0013, 10, 24),
      new T.MeshStandardMaterial({
        color: 0xa6b3bf,
        metalness: 0.65,
        roughness: 0.35,
      }),
    );
    ring.position.set(-0.148, 0.01, 0.027 * i);
    ring.userData.owned = true;
    root.add(ring);
  }
}
