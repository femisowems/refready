import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
function tsx(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((n) => {
    const p = join(dir, n);
    return statSync(join(root, p)).isDirectory() ? tsx(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

describe("form placeholders", () => {
  it("every visible text-like input/textarea has an example placeholder", () => {
    const missing: string[] = [];
    for (const file of [...tsx("app"), ...tsx("components")]) {
      const src = readFileSync(join(root, file), "utf8");
      for (const m of src.matchAll(/<(input|textarea)\b/g)) {
        const tag = src.slice(m.index + 1, m.index + 600).split(/<(?:input|textarea)\b/)[0];
        if (/type="(hidden|checkbox|radio|date)"/.test(tag)) continue;
        if (!tag.includes("placeholder")) missing.push(`${file}: ${tag.slice(0, 90)}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("sample-looking placeholders are marked as examples", () => {
    const all = [...tsx("app"), ...tsx("components")]
      .map((f) => readFileSync(join(root, f), "utf8")).join("\n");
    for (const sample of ["Jordan Ellis", "Northwind Health", "Samira Patel", "BrightCart"])
      for (const m of all.matchAll(new RegExp(`placeholder[^\\n]*${sample}`, "g")))
        expect(m[0]).toContain("e.g.");
  });
});
