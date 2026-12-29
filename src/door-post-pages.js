// The ruled pages drawn on the floor entry register.
import { text } from "./render-kit.js";

function ruledPaper(c, w, h, { start = 0.26, step = 0.104, live } = {}) {
  c.fillStyle = live ? "#faf5e4" : "#f6f1dc";
  c.fillRect(0, 0, w, h);
  const seam = live ? w * 0.005 : 4;
  c.fillStyle = live ? "#d1c7a9" : "#c4bca3";
  c.fillRect((w - seam) / 2, 0, seam, h);
  c.strokeStyle = live ? "#87978e" : "#9caca0";
  c.lineWidth = live ? Math.max(1, h * 0.0035) : 1;
  for (let row = 0; row < 7; row++) {
    const y = h * (start + step * row);
    c.beginPath();
    c.moveTo(w * 0.04, y);
    c.lineTo(w * 0.96, y);
    c.stroke();
  }
}

export function samplePage(c, w, h) {
  ruledPaper(c, w, h);
  text(c, "SAMPLE · FLOOR ENTRY", w * 0.04, h * 0.15, h * 0.076, "#365249");
  for (const [i, heading] of ["Pass", "In", "Out", "Purpose"].entries())
    text(c, heading, w * (0.05 + i * 0.23), h * 0.24, h * 0.052, "#365249");
}

const clock = new Intl.DateTimeFormat("en-GB", { timeStyle: "short" });

export function entryPage(c, w, h, code, rows, pen) {
  const heading = pen ? 0.35 : 0.15,
    rowStart = pen ? 0.46 : 0.26,
    rowSpacing = pen ? 0.085 : 0.104,
    face = "'Segoe UI','Nirmala UI','Noto Sans Bengali',Arial,sans-serif";
  ruledPaper(c, w, h, { start: rowStart, step: rowSpacing, live: true });
  pen?.draw(c, w, h);
  c.fillStyle = "#233a34";
  c.font = `700 ${h * 0.064}px ${face}`;
  c.fillText(`FLOOR ENTRY · ${code}`, w * 0.04, h * heading, w * 0.44);
  c.fillText("TRAINING REGISTER", w * 0.52, h * heading, w * 0.44);
  const columns = [
    ["Pass", 0.05, 0.15],
    ["Visitor", 0.21, 0.27],
    ["In", 0.52, 0.1],
    ["Out", 0.63, 0.1],
    ["Status", 0.75, 0.2],
  ];
  c.font = `700 ${h * 0.058}px ${face}`;
  for (const [label, x, width] of columns)
    c.fillText(label, w * x, h * (rowStart - 0.022), w * width);
  c.fillStyle = "#203449";
  c.font = `600 ${h * 0.061}px ${face}`;
  rows.slice(-6).forEach(({ pass, visitor, entry, exit, status }, i) => {
    const fields = [
      pass,
      visitor,
      clock.format(new Date(entry)),
      exit ? clock.format(new Date(exit)) : "—",
      status,
    ];
    fields.forEach((value, col) => {
      const [, x, width] = columns[col];
      c.fillText(
        value,
        w * x,
        h * (rowStart + rowSpacing * (i + 0.74)),
        w * width,
      );
    });
  });
}
