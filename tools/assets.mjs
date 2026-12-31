/** Copies the PDF and photo readers from node_modules to public/reader, so that letters are read with files from our own address. Runs before dev and build. */
import { cpSync, existsSync, mkdirSync } from "node:fs";
const to = "public/reader", from = (f) => `node_modules/${f}`;
mkdirSync(to, { recursive: true });
for (const [a, b] of [
  ["pdfjs-dist/build/pdf.worker.min.mjs", "pdf.worker.min.mjs"], ["pdfjs-dist/LICENSE", "LICENSE-pdfjs.txt"],
  ["tesseract.js/dist/worker.min.js", "worker.min.js"], ["tesseract.js-core/LICENSE", "LICENSE-tesseract.txt"],
  ...["", "-simd", "-relaxedsimd"].map((k) => [`tesseract.js-core/tesseract-core${k}-lstm.wasm.js`, `tesseract-core${k}-lstm.wasm.js`]),
  ["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "eng.traineddata.gz"],
]) if (!existsSync(`${to}/${b}`)) cpSync(from(a), `${to}/${b}`);
