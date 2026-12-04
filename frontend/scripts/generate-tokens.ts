/**
 * Writes src/styles/tokens.css from the typed token sources (D-019).
 * Usage: pnpm tokens:generate   (Node.js 22.18+ runs TypeScript directly)
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderTokenCss } from "../src/design-system/tokens/css.ts";

const target = fileURLToPath(new URL("../src/styles/tokens.css", import.meta.url));
writeFileSync(target, renderTokenCss());
process.stdout.write(`Wrote ${target}\n`);
