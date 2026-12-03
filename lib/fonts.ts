// xnglo fonts from zawa8/xfont (xnglofonts/woff2/{size}/{variant}/x{letter}{size}{variant}.woff2)
export const LETTERS = ["b", "e", "g", "h", "j", "k", "m", "o", "p", "s", "t"] as const;
export const SIZES = ["38", "52"] as const;
export const VARIANTS = ["utf", "asc", "mono"] as const;

export type Letter = (typeof LETTERS)[number];
export type Size = (typeof SIZES)[number];
export type Variant = (typeof VARIANTS)[number];

export type FontChoice = { letter: Letter; size: Size; variant: Variant };

export const DEFAULT_FONT: FontChoice = { letter: "b", size: "38", variant: "utf" };

export const fontName = (f: FontChoice) => `x${f.letter}${f.size}${f.variant}`;
export const fontUrl = (f: FontChoice) =>
  `/fonts/${f.size}/${f.variant}/${fontName(f)}.woff2`;

export const ALL_FONTS: FontChoice[] = SIZES.flatMap((size) =>
  VARIANTS.flatMap((variant) => LETTERS.map((letter) => ({ letter, size, variant })))
);

// @font-face rules for every font (files load lazily, only when used)
export const FONT_FACE_CSS = ALL_FONTS.map(
  (f) =>
    `@font-face{font-family:"${fontName(f)}";src:url("${fontUrl(f)}") format("woff2");font-display:swap;}`
).join("\n");

export const STORAGE_KEY = "xks:font";
