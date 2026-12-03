"use client";

import { LETTERS, SIZES, VARIANTS, fontName, type FontChoice } from "@/lib/fonts";

type Props = { value: FontChoice; onChange: (f: FontChoice) => void };

export default function FontPicker({ value, onChange }: Props) {
  const set = <K extends keyof FontChoice>(k: K, v: FontChoice[K]) =>
    onChange({ ...value, [k]: v });

  return (
    <section className="picker" aria-label="font picker">
      <h2>font</h2>
      <label>
        family
        <select value={value.letter} onChange={(e) => set("letter", e.target.value as FontChoice["letter"])}>
          {LETTERS.map((l) => (
            <option key={l} value={l}>x{l}</option>
          ))}
        </select>
      </label>
      <label>
        size
        <select value={value.size} onChange={(e) => set("size", e.target.value as FontChoice["size"])}>
          {SIZES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        script
        <select value={value.variant} onChange={(e) => set("variant", e.target.value as FontChoice["variant"])}>
          {VARIANTS.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </label>
      <p className="picker-name" style={{ fontFamily: `"${fontName(value)}", sans-serif` }}>
        {fontName(value)}
      </p>
    </section>
  );
}
