/**
 * Placeholder brand mark as SVG markup (D-012): the configured monogram on the
 * brand gradient. It is not a logo; it is replaced when a permanent identity is
 * approved. Used by the favicon route and the <Logo> component.
 */
import { brand } from "../../config/brand.ts";
import { resolveColor } from "../tokens/primitives.ts";

export function brandMarkSvg(size = 64): string {
  const [from, to] = brand.logo.gradient.map((ref) => resolveColor(ref));
  const label = brand.monogram.replace(/[^A-Za-z0-9]/g, "").slice(0, 2);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(size)}" height="${String(size)}" viewBox="0 0 64 64">`,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${String(from)}"/><stop offset="1" stop-color="${String(to)}"/></linearGradient></defs>`,
    `<rect width="64" height="64" rx="14" fill="url(#g)"/>`,
    `<text x="32" y="41" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="26" font-weight="700" fill="#ffffff">${label}</text>`,
    `</svg>`,
  ].join("");
}
