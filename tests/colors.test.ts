import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(file, "utf8");
const catalogue = read("src/colors.css");
const violation = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|color-mix|(?:linear|radial)-gradient)\(|var\(--palette-|(?:color|background|fill|stroke):\s*(?:red|blue|white|black|green|transparent)\b|\b(?:bg|text|border)-(?:red|blue|green|gray|emerald)-\d+/i;
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? files(path) : [path];
});

describe("Цветовая система", () => {
  it.each(["color: red", "var(--palette-neutral-0)", "var(--color-accent, #fff)", "bg-red-500"])("отклоняет %s", value => expect(violation.test(value)).toBe(true));
  it("разрешает семантический токен", () => expect(violation.test("color: var(--color-accent)")).toBe(false));
  it("проверяет исходники приложения", () => {
    expect(files("src").filter(file => file !== "src/colors.css" && violation.test(read(file)))).toEqual([]);
  });
  it("сверяет статические PWA-цвета с каталогом", () => {
    const primitive = (name: string) => catalogue.match(new RegExp(name + ": (#[A-F0-9]+)"))![1];
    const background = primitive("--palette-neutral-50");
    const manifest = JSON.parse(read("public/manifest.webmanifest"));
    expect([manifest.background_color, manifest.theme_color, read("index.html").match(/name="theme-color" content="([^"]+)"/)![1]]).toEqual(Array(3).fill(background));
    expect(new Set(read("public/buildlife-symbol.svg").match(/#[a-f0-9]{6}/gi))).toEqual(new Set([primitive("--palette-emerald-500")]));
  });
});

const luminance = (hex: string) => {
  const channels = hex.slice(1).match(/../g)!.map(value => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};

it.each(["light", "dark"])("контраст текста и контуров в теме %s", theme => {
  const blocks = catalogue.split(':root[data-theme="dark"]');
  const roles = blocks[theme === "light" ? 0 : 1];
  const brightness = (role: string) => {
    const primitive = roles.match(new RegExp("--color-" + role + ": var\\((--palette-[\\w-]+)\\)"))![1];
    return luminance(catalogue.match(new RegExp(primitive + ": (#[A-F0-9]+)"))![1]);
  };
  const check = (first: string, second: string, min: number) => {
    const a = brightness(first);
    const b = brightness(second);
    expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), first + " / " + second).toBeGreaterThanOrEqual(min);
  };
  for (const role of ["accent", "danger", "warning"]) {
    check(role, role + "-subtle", 4.5);
    for (const state of ["", "-hover", "-pressed"]) check(role + state, "text-on-" + role, 4.5);
  }
  check("text-secondary", "surface", 4.5);
  check("border-control", "surface", 3);
});
