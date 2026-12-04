import { brandMarkSvg } from "@/design-system/brand/brand-mark";

// Favicon generated from the brand configuration (D-012), prerendered at build time.
export const dynamic = "force-static";

export function GET() {
  return new Response(brandMarkSvg(), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
