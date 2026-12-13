import { NextResponse, type NextRequest } from "next/server";
import { renderPdfFromUrl } from "@/lib/pdf";

// Chromium cold start is a few seconds on Vercel; give the function
// enough headroom. 60s is the Hobby ceiling; Pro can go higher.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * GET /api/pdf?path=/programs/<id>/view
 *
 * Renders a path from the same deployment to PDF using Puppeteer +
 * Chromium, forwarding the caller's cookies so authenticated pages
 * load as the signed-in leader. Returns the PDF with a filename so
 * iOS Safari (including when launched from a PWA) opens it in the
 * native PDF viewer where Print works.
 *
 * Path is restricted to an explicit allowlist of print-view routes so
 * the endpoint can't be weaponized to render arbitrary pages of the
 * app.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const path = searchParams.get("path") ?? "";
  if (!isAllowedPrintPath(path)) {
    return new NextResponse("Bad path", { status: 400 });
  }

  const host = new URL(origin).hostname;
  const cookies = request.cookies
    .getAll()
    .map((c) => ({ name: c.name, value: c.value, domain: host }));

  const url = `${origin}${path}`;

  let pdf: Uint8Array;
  try {
    pdf = await renderPdfFromUrl(url, cookies);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new NextResponse(`PDF generation failed: ${msg}`, { status: 500 });
  }

  const filename = filenameFor(path);
  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      // `inline` so iOS Safari previews the PDF in its viewer (where
      // Print is one tap) instead of blindly downloading it.
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, max-age=0, no-store",
    },
  });
}

function isAllowedPrintPath(path: string): boolean {
  if (!path.startsWith("/")) return false;
  // Conductor view (/programs/<id>/view), public bulletin (/p/<token>
  // and /p/now), council editor (/councils/<id>), public council share
  // (/council/<token>). Explicit allowlist — no wildcards into the
  // rest of the app surface.
  return (
    /^\/programs\/[^/]+\/view$/.test(path) ||
    /^\/p\/[^/]+$/.test(path) ||
    /^\/councils\/[^/]+$/.test(path) ||
    /^\/council\/[^/]+$/.test(path)
  );
}

function filenameFor(path: string): string {
  const slug = path
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase();
  return `${slug || "rota"}.pdf`;
}
