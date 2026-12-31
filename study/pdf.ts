import { readFileSync } from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { Bit } from "../src/engine/read.ts";
/** The text of a PDF with its places, as the browser reads it. */
export async function bitsOf(file: string): Promise<Bit[]> {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0 }).promise, out: Bit[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n), v = page.getViewport({ scale: 1 }), { items } = await page.getTextContent();
    for (const i of items) if ("str" in i && i.str.trim()) { const h = i.height || Math.hypot(i.transform[2], i.transform[3]); const [x, y] = v.convertToViewportPoint(i.transform[4], i.transform[5]); out.push({ text: i.str, x, y: y - h, w: i.width, h, page: n }); }
  }
  return out;
}
