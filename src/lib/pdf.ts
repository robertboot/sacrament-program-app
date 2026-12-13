import "server-only";
import chromium from "@sparticuz/chromium";
import puppeteer, { type Browser } from "puppeteer-core";

/**
 * Serverless-friendly Puppeteer wrapper. We ask @sparticuz/chromium
 * for a Lambda/Vercel-compatible Chromium binary and launch
 * puppeteer-core against it. One browser per invocation — Vercel
 * recycles the process between calls, so there's nothing to reuse.
 */
async function launchBrowser(): Promise<Browser> {
  // @sparticuz/chromium inflates the compressed binary into /tmp on
  // first call. On cold starts the file handle sometimes isn't fully
  // closed by the time puppeteer tries to spawn the binary, which
  // surfaces as `spawn ETXTBSY`. Resolve the path, give the writer a
  // moment to settle, then retry on that specific error.
  const executablePath = await chromium.executablePath();

  async function tryLaunch(): Promise<Browser> {
    return puppeteer.launch({
      args: chromium.args,
      executablePath,
      headless: true,
      defaultViewport: { width: 1280, height: 1024 },
    });
  }

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await tryLaunch();
    } catch (e) {
      const code = (e as NodeJS.ErrnoException)?.code;
      const msg = e instanceof Error ? e.message : String(e);
      if (code === "ETXTBSY" || /ETXTBSY/.test(msg)) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      throw e;
    }
  }
  // Fell through all retries — one last attempt whose error surfaces.
  return tryLaunch();
}

/**
 * Render a URL inside the same Next.js deployment to PDF. The caller's
 * cookies are forwarded so authenticated pages (Conductor view, Council
 * editor) load exactly as the signed-in leader would see them.
 *
 * `preferCSSPageSize: true` makes Chromium honor each target page's
 * own `@page { size: ... }` rule, so a portrait Conductor view and a
 * landscape BYC booklet both come out at the right orientation with
 * no per-route branching here.
 */
export async function renderPdfFromUrl(
  url: string,
  cookies: Array<{ name: string; value: string; domain: string }>,
): Promise<Uint8Array> {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    if (cookies.length > 0) {
      await page.setCookie(
        ...cookies.map((c) => ({
          name: c.name,
          value: c.value,
          domain: c.domain,
          path: "/",
        })),
      );
    }
    await page.goto(url, { waitUntil: "networkidle0", timeout: 25_000 });
    // Force print media so our print CSS applies (hides .no-print chrome,
    // @page rules take effect, etc.).
    await page.emulateMediaType("print");
    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
    });
    return pdf;
  } finally {
    await browser.close();
  }
}
