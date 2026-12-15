// xnglo fonts from zawa8/xfont (xnglofonts/woff2/{mod}/asc/x{letter}{mod}asc.woff2)
// only the asc fonts are used. "mod" (38/52) is the font sub-family.
export const LETTERS = ["b", "e", "g", "h", "j", "k", "m", "o", "p", "s", "t"] as const;
export const SIZES = ["38", "52"] as const; // mods (api/db name: size)

export type Letter = (typeof LETTERS)[number];
export type Size = (typeof SIZES)[number];

export type FontChoice = { letter: Letter; size: Size };

export const DEFAULT_FONT: FontChoice = { letter: "b", size: "38" };

export const fontName = (f: FontChoice) => `x${f.letter}${f.size}asc`;
export const fontUrl = (f: FontChoice) => `/fonts/${f.size}/asc/${fontName(f)}.woff2`;

export const ALL_FONTS: FontChoice[] = SIZES.flatMap((size) => LETTERS.map((letter) => ({ letter, size })));

// @font-face rules for every font (files load lazily, only when used)
export const FONT_FACE_CSS = ALL_FONTS.map(
  (f) =>
    `@font-face{font-family:"${fontName(f)}";src:url("${fontUrl(f)}") format("woff2");font-display:swap;}`
).join("\n");

// accepts anything (old localStorage / server values with a script field), returns a valid choice
export function sanitizeFont(v: unknown): FontChoice {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const letter = (LETTERS as readonly string[]).includes(o.letter as string) ? (o.letter as Letter) : DEFAULT_FONT.letter;
  const size = (SIZES as readonly string[]).includes(o.size as string) ? (o.size as Size) : DEFAULT_FONT.size;
  return { letter, size };
}

export const STORAGE_KEY = "xks:font";
