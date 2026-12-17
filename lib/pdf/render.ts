import { existsSync } from "node:fs";
import type { Browser } from "playwright-core";

const LOCAL_CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean) as string[];

const USE_SERVERLESS_CHROMIUM =
  Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) ||
  process.env.USE_SPARTICUZ_CHROMIUM === "1";

async function launchBrowser(): Promise<Browser> {
  const { chromium } = await import("playwright-core");

  if (USE_SERVERLESS_CHROMIUM) {
    const sparticuz = (await import("@sparticuz/chromium")).default;
    sparticuz.setGraphicsMode = false;
    const executablePath = await sparticuz.executablePath();
    return chromium.launch({
      args: [...sparticuz.args, "--font-render-hinting=none"],
      executablePath,
      headless: true,
    });
  }

  for (const executablePath of LOCAL_CHROME_CANDIDATES) {
    if (!existsSync(executablePath)) continue;
    try {
      return await chromium.launch({
        executablePath,
        headless: true,
        args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"],
      });
    } catch (error) {
      console.warn(`[pdf] Could not launch browser at ${executablePath}:`, (error as Error).message);
    }
  }

  for (const channel of ["chrome", "msedge", "chromium"] as const) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch {
      // Try the next channel.
    }
  }

  throw new Error(
    "No Chromium browser was found for PDF export. Set CHROME_PATH to a Chrome or Edge executable."
  );
}

/**
 * Renders HTML to an A4 PDF with headless Chromium.
 * Fonts are embedded as base64 data inside the HTML, and we wait for document.fonts
 * and every image before printing so Tamil glyphs and figures are ready.
 */
export async function renderHtmlToPdf(html: string): Promise<Buffer> {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load", timeout: 45000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
              })
        )
      );
    });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: "<div></div>",
      footerTemplate:
        '<div style="width:100%;font-family:Arial,Helvetica,sans-serif;font-size:8px;color:#64748b;text-align:center;padding:0 14mm;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
      margin: { top: "15mm", bottom: "17mm", left: "15mm", right: "15mm" },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
