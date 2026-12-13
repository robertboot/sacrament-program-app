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
  return puppeteer.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
    headless: true,
    defaultViewport: { width: 1280, height: 1024 },
  });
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
