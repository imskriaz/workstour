import { pageTable } from "./practice-page.js";
import { PRACTICE_MARK, recordVariantFor } from "../core/record-pages.js";

// A compact, readable practice sheet for the desk that owns the book.
// Values are anonymised and never taken from the live visitor register.
export function visitorRegisterPage(c, w, h, variant) {
  const { title, page } = recordVariantFor("visitor-sign-in-book", variant);
  const [fields, values] = pageTable(page);
  const rect = (x, y, width, height, color) => {
    c.fillStyle = color;
    c.fillRect(x * w, y * h, width * w, height * h);
  };
  const print = (value, x, y, width, font, color) => {
    c.font = font;
    c.fillStyle = color;
    c.fillText(value, x * w, y * h, width * w);
  };
  const ink = "#143e3b";
  const rule = "#92a6a1";
  rect(0, 0, 1, 1, "#faf4df");
  rect(0.055, 0.042, 0.89, 0.006, ink);
  print(title, 0.06, 0.102, 0.88, "bold 42px Georgia, serif", ink);
  print(
    PRACTICE_MARK.toUpperCase(),
    0.06,
    0.143,
    0.8,
    "bold 20px Arial",
    "#a24232",
  );
  print("01", 0.88, 0.143, 0.07, "bold 24px Georgia, serif", ink);

  const rows = Math.ceil(fields.length / 2);
  const top = 0.19;
  const rowHeight = 0.66 / rows;
  rect(0.055, top, 0.89, rowHeight * rows, "#fdf9eb");
  for (let row = 0; row < rows; row++) {
    const y = top + row * rowHeight;
    rect(0.055, y, 0.89, 0.002, rule);
    for (let column = 0; column < 2; column++) {
      const index = row + column * rows;
      if (index >= fields.length) continue;
      const x = 0.075 + column * 0.445;
      print(
        fields[index],
        x,
        y + rowHeight * 0.31,
        0.39,
        "bold 28px Arial",
        ink,
      );
      const value = values[index] || "____";
      print(
        value,
        x,
        y + rowHeight * 0.68,
        0.39,
        "italic bold 28px Georgia, serif",
        "#204d8e",
      );
    }
  }
  rect(0.5, top, 0.002, rowHeight * rows, rule);
  rect(0.055, top + rowHeight * rows, 0.89, 0.003, ink);
  print(
    "Enter the departure time when the visitor leaves.",
    0.06,
    0.91,
    0.84,
    "italic 18px Arial",
    "#365249",
  );
}
