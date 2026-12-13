import QRCode from "qrcode";

/**
 * Generate a QR code as an inline SVG string. Runs on both the server
 * (PDF generation via Puppeteer, server-rendered agenda pages) and the
 * client. The output is a <svg>…</svg> string you drop into JSX via
 * dangerouslySetInnerHTML so there's no React / canvas dependency at
 * render time.
 */
export async function qrSvg(text: string, pixelSize = 128): Promise<string> {
  return QRCode.toString(text, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    width: pixelSize,
  });
}
