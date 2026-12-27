import type { jsPDF } from "jspdf";
import type { RGB, Theme } from "./pdf-theme";

/* SVG path data. Supports absolute M, L, C, Q and Z. */
const LEAF = "M0 0C9 -13 27 -13 36 0C27 13 9 13 0 0Z";
const PETAL = "M0 0C-14 -16 -12 -38 0 -54C12 -38 14 -16 0 0Z";
const PINE =
  "M0 -90L22 -52L10 -52L30 -22L15 -22L38 8L-38 8L-15 -22L-30 -22L-10 -52L-22 -52Z";
const FAR =
  "M0 190L90 80L170 165L260 95L350 185L450 60L540 165L600 120L600 300L0 300Z";
const NEAR =
  "M0 200C90 150 170 235 280 210C390 185 480 165 600 205L600 300L0 300Z";
const WATER = "M0 232Q150 218 300 232Q450 246 600 230L600 300L0 300Z";
const ROBE =
  "M-62 8Q-40 -18 -18 -14L-22 -48Q0 -68 22 -48L18 -14Q40 -18 62 8Q0 24 -62 8Z";
const HAIR = "M-17 -80Q-14 -104 0 -100Q14 -104 17 -80Q0 -93 -17 -80Z";
const ARMS = "M-20 -44Q-38 -12 -5 -6M20 -44Q38 -12 5 -6";
const BIRD = "M0 0Q8 -9 16 0Q24 -9 32 0";

type Draw = {
  x: number;
  y: number;
  sx?: number;
  sy?: number;
  turn?: number;
  color: RGB;
  line?: number;
};

const HILLS =
  "M0 0L0 -18C80 -55 140 -5 230 -26C330 -50 390 -8 470 -30C530 -46 570 -26 600 -20L600 0Z";
const PEAKS =
  "M0 0L80 -46L140 -14L230 -58L310 -12L400 -50L480 -16L540 -40L600 -10L600 0Z";
const RIPPLE =
  "M0 -12Q75 -26 150 -12Q225 2 300 -12Q375 -26 450 -12Q525 2 600 -12L600 0L0 0Z";
const STONE = "M-24 0C-24 -14 24 -14 24 0C24 10 -24 10 -24 0Z";

/** Draws SVG path data as real PDF vectors. */
export function path(
  doc: jsPDF,
  d: string,
  { x, y, sx = 1, sy = sx, turn = 0, color, line }: Draw,
) {
  const cos = Math.cos((turn * Math.PI) / 180),
    sin = Math.sin((turn * Math.PI) / 180);
  const at = (px: number, py: number): [number, number] => [
    x + (px * cos - py * sin) * sx,
    y + (px * sin + py * cos) * sy,
  ];
  if (line) {
    doc.setDrawColor(...color);
    doc.setLineWidth(line);
  } else doc.setFillColor(...color);

  let last: [number, number] = [x, y];
  for (const [, command, args] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const n = args
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (command === "Z") doc.close();
    else if (command === "M") doc.moveTo(...(last = at(n[0], n[1])));
    else if (command === "L") doc.lineTo(...(last = at(n[0], n[1])));
    else if (command === "C") {
      const end = at(n[4], n[5]);
      doc.curveTo(...at(n[0], n[1]), ...at(n[2], n[3]), ...end);
      last = end;
    } else {
      const c = at(n[0], n[1]),
        end = at(n[2], n[3]);
      const mix = (from: [number, number]): [number, number] => [
        from[0] + (2 / 3) * (c[0] - from[0]),
        from[1] + (2 / 3) * (c[1] - from[1]),
      ];
      doc.curveTo(...mix(last), ...mix(end), ...end);
      last = end;
    }
  }
  if (line) doc.stroke();
  else doc.fill();
}

export function lotus(
  doc: jsPDF,
  x: number,
  y: number,
  scale: number,
  color: RGB,
) {
  for (const turn of [-72, 72, -36, 36, 0])
    path(doc, PETAL, { x, y, sx: scale, turn, color });
}

/** Sunrise, mountains, pines, lake, birds, lotus and a meditating figure. */
export function coverScene(
  doc: jsPDF,
  width: number,
  height: number,
  t: Theme,
) {
  const sx = width / 600,
    sy = Math.min(sx, (height * 0.42) / 300),
    top = height - 300 * sy;
  const X = (v: number) => v * sx,
    Y = (v: number) => top + v * sy;
  const land = (d: string, color: RGB) =>
    path(doc, d, { x: 0, y: top, sx, sy, color });
  const dot = (x: number, y: number, r: number, color: RGB) => {
    doc.setFillColor(...color);
    doc.circle(X(x), Y(y), r * sy, "F");
  };

  dot(300, 110, 86, t.sunGlow);
  dot(300, 110, 48, t.sun);
  for (const [x, y] of [
    [90, 50],
    [130, 75],
    [470, 30],
  ])
    path(doc, BIRD, { x: X(x), y: Y(y), sx: sy, color: t.muted, line: 1.2 });
  land(FAR, t.accent);
  land(NEAR, t.primary);
  for (const [x, s] of [
    [30, 0.7],
    [70, 1],
    [115, 0.6],
    [485, 0.65],
    [530, 1],
    [575, 0.75],
  ])
    path(doc, PINE, { x: X(x), y: Y(228), sx: s * sy, color: t.green });
  land(WATER, t.water);
  doc.setDrawColor(...t.foam);
  doc.setLineWidth(1);
  for (const r of [70, 110, 150])
    doc.ellipse(X(300), Y(264), r * sy, (r / 8) * sy, "S");

  const figure = { x: X(300), y: Y(248), sx: sy };
  path(doc, ROBE, { ...figure, color: t.accent });
  dot(300, 170, 17, t.skin);
  path(doc, HAIR, { ...figure, color: t.trunk });
  path(doc, ARMS, { ...figure, color: t.skin, line: 6 * sy });
  lotus(doc, X(155), Y(274), 0.55 * sy, t.white);
  lotus(doc, X(450), Y(268), 0.65 * sy, t.white);
  for (const [x, y, turn] of [
    [190, 40, 30],
    [400, 85, -40],
    [545, 120, 65],
  ])
    path(doc, LEAF, {
      x: X(x),
      y: Y(y),
      sx: 0.45 * sy,
      turn,
      color: t.primary,
    });
}

type Kit = {
  doc: jsPDF;
  t: Theme;
  s: number;
  X: (v: number) => number;
  Y: (v: number) => number;
  land: (d: string, color: RGB) => void;
  dot: (x: number, y: number, r: number, color: RGB) => void;
};

/* One scene per page, drawn above the ground line (y = 0, up is negative). */
const SCENES: Array<(k: Kit) => void> = [
  // Mountain sunrise
  ({ t, land, dot }) => {
    dot(300, -40, 22, t.sun);
    land(PEAKS, t.accent);
    land(HILLS, t.primary);
  },
  // Lotus lake
  ({ doc, t, s, X, Y, land }) => {
    land(HILLS, t.tint);
    land(RIPPLE, t.water);
    for (const [x, size] of [
      [90, 0.45],
      [300, 0.7],
      [500, 0.5],
    ]) {
      path(doc, LEAF, {
        x: X(x) - 25 * s,
        y: Y(-8),
        sx: 1.4 * s,
        sy: 0.5 * s,
        color: t.green,
      });
      lotus(doc, X(x), Y(-10), size * s, t.accent);
    }
  },
  // Pine forest
  ({ doc, t, s, X, Y, land }) => {
    land(HILLS, t.accent);
    [30, 70, 105, 180, 420, 465, 530, 575].forEach((x, i) =>
      path(doc, PINE, {
        x: X(x),
        y: Y(-4),
        sx: (i % 3 ? 0.5 : 0.65) * s,
        color: i % 2 ? t.primary : t.green,
      }),
    );
  },
  // Meditation
  ({ doc, t, s, X, Y, land, dot }) => {
    land(HILLS, t.tint);
    for (const [r, color] of [
      [34, t.sunGlow],
      [20, t.sun],
    ] as Array<[number, RGB]>)
      dot(300, -36, r, color);
    const figure = { x: X(300), y: Y(-8), sx: 0.55 * s };
    path(doc, ROBE, { ...figure, color: t.green });
    path(doc, ARMS, { ...figure, color: t.skin, line: 3 * s });
    doc.setFillColor(...t.skin);
    doc.circle(X(300), Y(-8) - 43 * s, 9 * s, "F");
    path(doc, HAIR, { ...figure, color: t.trunk });
    lotus(doc, X(200), Y(-4), 0.4 * s, t.accent);
    lotus(doc, X(400), Y(-4), 0.4 * s, t.accent);
  },
  // Bamboo grove
  ({ doc, t, s, X, Y, land }) => {
    land(RIPPLE, t.tint);
    [20, 48, 75, 520, 550, 578].forEach((x, i) => {
      const tall = (i % 3 === 1 ? 66 : 48) * s;
      doc.setFillColor(...t.primary);
      for (let part = 0; part < 3; part++)
        doc.rect(
          X(x),
          Y(0) - ((part + 1) * tall) / 3,
          4 * s,
          tall / 3 - 2,
          "F",
        );
      path(doc, LEAF, {
        x: X(x) + 3,
        y: Y(0) - tall * 0.8,
        sx: 0.55 * s,
        turn: i < 3 ? -20 : 200,
        color: t.green,
      });
    });
  },
  // Zen stones
  ({ doc, t, s, X, Y, land }) => {
    land(RIPPLE, t.tint);
    for (const x of [120, 470])
      [1.2, 0.9, 0.65, 0.4].forEach((size, i) =>
        path(doc, STONE, {
          x: X(x),
          y: Y(-8 - i * 13),
          sx: size * s,
          sy: s,
          color: i % 2 ? t.accent : t.muted,
        }),
      );
    lotus(doc, X(300), Y(-6), 0.55 * s, t.primary);
  },
  // Bodhi trees and birds
  ({ doc, t, s, X, Y, land, dot }) => {
    land(HILLS, t.primary);
    for (const x of [90, 510]) {
      doc.setFillColor(...t.trunk);
      doc.rect(X(x) - 3 * s, Y(-40), 6 * s, 34 * s, "F");
      for (const [dx, dy, r] of [
        [0, -52, 18],
        [-14, -40, 13],
        [14, -40, 13],
      ])
        dot(x + dx, dy, r, t.green);
    }
    for (const [x, y] of [
      [250, -52],
      [290, -62],
      [345, -48],
    ])
      path(doc, BIRD, {
        x: X(x),
        y: Y(y),
        sx: 0.6 * s,
        color: t.muted,
        line: 1,
      });
  },
];

/** Content pages: top band, a different nature scene and a website-style footer. */
export function pageArt(
  doc: jsPDF,
  width: number,
  height: number,
  t: Theme,
  page: number,
) {
  const sx = width / 600,
    s = Math.min(sx, 1),
    ground = height - 30;
  const X = (v: number) => v * sx,
    Y = (v: number) => ground + v * s;
  SCENES[page % SCENES.length]({
    doc,
    t,
    s,
    X,
    Y,
    land: (d, color) => path(doc, d, { x: 0, y: ground, sx, sy: s, color }),
    dot: (x, y, r, color) => {
      doc.setFillColor(...color);
      doc.circle(X(x), Y(y), r * s, "F");
    },
  });
  doc.setFillColor(...t.green);
  doc.rect(0, 0, width, 6, "F");
  doc.rect(0, ground, width, 30, "F");
}
