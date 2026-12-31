import { type Bit, rows } from "../engine/read.ts";

/** One page as the person sees it, and the words on it with their places. Sizes are in the units of `w` and `h`. */
export type Sheet = { image: string; w: number; h: number };
export type Opened = { sheets: Sheet[]; bits: Bit[]; photo: boolean };
const MOST = 8;

const png = (c: HTMLCanvasElement) => new Promise<string>((ok, no) => c.toBlob((b) => (b ? ok(URL.createObjectURL(b)) : no(new Error("This page could not be drawn."))), "image/png"));

/** Finds the words in a picture, on this device. */
async function lookAt(pages: HTMLCanvasElement[], say: (s: string) => void): Promise<Bit[]> {
  const { createWorker, OEM } = await import("tesseract.js"), out: Bit[] = [];
  say("Getting the photo reader ready. The first time takes a little longer.");
  const w = await createWorker("eng", OEM.LSTM_ONLY, { workerPath: "/reader/worker.min.js", corePath: "/reader", langPath: "/reader", workerBlobURL: false, gzip: true });
  try {
    await w.setParameters({ preserve_interword_spaces: "1" });
    for (const [i, c] of pages.entries()) {
      say(pages.length > 1 ? `Reading page ${i + 1} of ${pages.length}` : "Reading the photo");
      const { data } = await w.recognize(c, {}, { blocks: true });
      for (const line of (data.blocks ?? []).flatMap((b) => b.paragraphs).flatMap((p) => p.lines)) {
        const h = line.bbox.y1 - line.bbox.y0;
        for (const x of line.words) if (x.text.trim() && (x.confidence > 20 || /\d/.test(x.text))) out.push({ text: x.text, x: x.bbox.x0, y: line.bbox.y0, w: x.bbox.x1 - x.bbox.x0, h: h * 0.8, page: i + 1 });
      }
    }
  } finally { await w.terminate(); }
  return out;
}

type Area = [number, number, number, number];
/** Where the pictures on a PDF page are, in the units of the drawn page. Small ones, such as a logo, are left out. */
function pictures(pdf: typeof import("pdfjs-dist"), list: { fnArray: number[]; argsArray: unknown[] }, v: { transform: number[]; width: number; height: number }): Area[] {
  const { OPS, Util } = pdf, out: Area[] = [], stack: number[][] = [];
  let m = v.transform;
  for (const [i, op] of list.fnArray.entries()) {
    const a = list.argsArray[i] as unknown[] | null;
    if (op === OPS.save) stack.push(m);
    else if (op === OPS.restore) m = stack.pop() ?? m;
    else if (op === OPS.transform) m = Util.transform(m, a as number[]);
    else if (op === OPS.paintFormXObjectBegin) { stack.push(m); if (a?.[0]) m = Util.transform(m, Array.from(a[0] as number[])); }
    else if (op === OPS.paintFormXObjectEnd) m = stack.pop() ?? m;
    else if (op === OPS.paintImageXObject || op === OPS.paintInlineImageXObject || op === OPS.paintImageMaskXObject || op === OPS.paintImageXObjectRepeat) {
      const xs = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]], ys = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]];
      const box: Area = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      if ((box[2] - box[0]) * (box[3] - box[1]) > 0.01 * v.width * v.height) out.push(box);
    }
  }
  return out;
}

/** Opens a letter in the browser. Nothing is sent anywhere. */
export async function openLetter(files: File[], say: (s: string) => void): Promise<Opened> {
  const areas = new Map<number, Area[]>(), canvases: HTMLCanvasElement[] = [], sheets: Sheet[] = [], bits: Bit[] = [];
  for (const file of files) {
    if (file.size > 40e6) throw new Error("That file is over 40 MB. Try a smaller one.");
    const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (String.fromCharCode(...head.slice(0, 4)) === "%PDF") {
      say("Opening the letter");
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = "/reader/pdf.worker.min.mjs";
      let doc;
      try { doc = await pdf.getDocument({ data: await file.arrayBuffer() }).promise; }
      catch (e) { throw new Error((e as Error).name === "PasswordException" ? "This PDF has a password. Open it, print it to a new PDF, and try that one." : "This PDF can't be opened. Try a photo of the letter instead."); }
      if (doc.numPages + canvases.length > MOST) throw new Error(`A letter can have ${MOST} pages at most. Choose only the pages with amounts.`);
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n), v = page.getViewport({ scale: 2 }), c = document.createElement("canvas"), at = canvases.length + 1;
        c.width = v.width; c.height = v.height;
        await page.render({ canvas: c, viewport: v }).promise;
        for (const i of (await page.getTextContent()).items) if ("str" in i && i.str.trim()) {
          const h = (i.height || Math.hypot(i.transform[2], i.transform[3])) * 2, [x, y] = v.convertToViewportPoint(i.transform[4], i.transform[5]);
          bits.push({ text: i.str, x, y: y - h, w: i.width * 2, h, page: at });
        }
        canvases.push(c);
        const found = pictures(pdf, await page.getOperatorList(), v);
        if (found.length) areas.set(at, found);
      }
      await doc.loadingTask.destroy();
    } else {
      let img: ImageBitmap;
      try { img = await createImageBitmap(file, { imageOrientation: "from-image" }); }
      catch { throw new Error("That file isn't a PDF or a photo this browser can open. On an iPhone, take a screenshot of the letter, or save the photo as JPEG."); }
      if (canvases.length >= MOST) throw new Error(`A letter can have ${MOST} pages at most.`);
      const k = Math.min(1, 2400 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); img.close();
      canvases.push(c);
    }
  }
  // Pages without any text are pictures: photos and scans.
  const bare = canvases.map((_, i) => i + 1).filter((n) => !bits.some((b) => b.page === n));
  if (bare.length) for (const b of await lookAt(bare.map((n) => canvases[n - 1]), say)) bits.push({ ...b, page: bare[b.page - 1] });
  // A page of text can have a table inside a picture. Its words are read as a photo is, and then nothing on the letter counts as clear.
  let photo = bare.length > 0;
  const mixed = [...areas.keys()].filter((n) => !bare.includes(n));
  if (mixed.length) for (const b of await lookAt(mixed.map((n) => canvases[n - 1]), say)) {
    const page = mixed[b.page - 1], x = b.x + b.w / 2, y = b.y + b.h / 2, inside = (q: Area) => x > q[0] && x < q[2] && y > q[1] && y < q[3];
    if (!areas.get(page)!.some(inside) || bits.some((t) => t.page === page && inside([t.x, t.y, t.x + t.w, t.y + t.h]))) continue;
    bits.push({ ...b, page }); if (/\d/.test(b.text)) photo = true;
  }
  for (const c of canvases) sheets.push({ image: await png(c), w: c.width, h: c.height });
  return { sheets, bits, photo };
}
/** The college's name, if a short line on the first page looks like one. */
export function collegeIn(bits: Bit[]): string {
  const l = rows(bits.filter((b) => b.page === 1)).flat().filter((b) => b.text.length < 60 && /\b(College|University|Institute|State|Academy|School)\b/i.test(b.text) && !/[$.:]|financ|office|aid\b/i.test(b.text)).sort((a, b) => b.h - a.h || a.y - b.y)[0];
  return l ? l.text.trim().replace(/\s+/g, " ") : "";
}
