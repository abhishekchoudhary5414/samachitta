/** The PDF "stylesheet". jsPDF cannot read CSS, so colors mirror global.css. */
export type RGB = [number, number, number];

const base = {
  primary: [100, 139, 87] as RGB, green: [53, 94, 59] as RGB, accent: [214, 199, 122] as RGB,
  ink: [36, 59, 45] as RGB, muted: [120, 134, 117] as RGB, lightBg: [247, 250, 243] as RGB,
  border: [225, 233, 220] as RGB, tint: [240, 245, 236] as RGB, trunk: [107, 74, 47] as RGB,
  white: [255, 255, 255] as RGB, sun: [255, 210, 31] as RGB, sunGlow: [255, 241, 184] as RGB,
  sky: [227, 241, 251] as RGB, water: [79, 179, 217] as RGB, foam: [234, 248, 253] as RGB,
  skin: [227, 176, 138] as RGB,
};
export type Theme = typeof base;

const themed = (overrides: Partial<Theme>): Theme => ({ ...base, ...overrides });

export const THEMES = {
  classic: base,
  nature: themed({
    primary: [99, 137, 91],
    green: [43, 78, 48],
    accent: [180, 204, 164],
    lightBg: [243, 248, 239],
    border: [216, 229, 209],
    tint: [231, 241, 225],
  }),
  workbook: themed({
    primary: [86, 133, 106],
    green: [43, 88, 66],
    accent: [174, 204, 185],
    lightBg: [241, 247, 243],
    border: [211, 228, 216],
    tint: [229, 240, 232],
  }),
  manifestation: themed({
    primary: [153, 126, 63],
    green: [77, 84, 49],
    accent: [211, 177, 91],
    ink: [61, 54, 39],
    lightBg: [250, 247, 237],
    border: [233, 222, 193],
    tint: [246, 239, 218],
  }),
  educational: themed({
    primary: [99, 119, 124],
    green: [49, 69, 74],
    accent: [171, 185, 185],
    ink: [44, 55, 58],
    lightBg: [247, 249, 248],
    border: [219, 226, 225],
    tint: [237, 243, 242],
  }),
} satisfies Record<string, Theme>;

export const TYPE = { brand: 8, caption: 9, cover: 32, subtitle: 15, contents: 20, closing: 22 };