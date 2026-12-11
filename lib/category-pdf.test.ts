import { test } from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { buildCategoryPdf, pdfDownloadName, pdfResponseHeaders } from "./category-pdf";
import { isWinAnsiCodePoint, toPdfText } from "./pdf-text";

function decodeHexStrings(source: string): string {
  return source.replace(/<([0-9A-Fa-f\s]{8,})>/g, (_all, hex: string) => {
    const digits = hex.replace(/\s+/g, "");
    if (digits.length % 2 !== 0) return "";
    return Buffer.from(digits, "hex").toString("latin1");
  });
}

function pdfPlainText(bytes: Uint8Array): string {
  const raw = Buffer.from(bytes).toString("latin1");
  const parts = [raw];
  const re = /stream\r?\n/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    const start = match.index + match[0].length;
    const end = raw.indexOf("endstream", start);
    if (end < 0) break;
    const data = Buffer.from(raw.slice(start, end), "latin1");
    const candidates = [data, data.subarray(0, Math.max(0, data.length - 1)), data.subarray(0, Math.max(0, data.length - 2))];
    for (const candidate of candidates) {
      try {
        parts.push(inflateSync(candidate).toString("latin1"));
      } catch {
        // Not a Flate stream, or the slice included the trailing newline.
      }
    }
  }
  return decodeHexStrings(parts.join("\n"));
}

test("pdf text keeps WinAnsi letters and strips emoji", () => {
  assert.equal(toPdfText("Hello 😀 — café"), "Hello — café");
  assert.equal(toPdfText("naïve ā"), "naïve a");
  assert.equal(toPdfText("Price ₹100"), "Price Rs 100");
  assert.equal(toPdfText("नमस्ते"), "?");
  assert.equal(isWinAnsiCodePoint("—".codePointAt(0)!), true);
  assert.equal(isWinAnsiCodePoint("😀".codePointAt(0)!), false);
});

test("download headers name the file and cache it for a day", () => {
  assert.equal(pdfDownloadName("Yoga!"), "aikitstart-yoga-prompts.pdf");
  assert.equal(pdfDownloadName("../etc"), "aikitstart-etc-prompts.pdf");
  const headers = pdfResponseHeaders("cooking");
  assert.equal(headers["Content-Type"], "application/pdf");
  assert.equal(headers["Content-Disposition"], 'attachment; filename="aikitstart-cooking-prompts.pdf"');
  assert.equal(headers["Cache-Control"], "public, s-maxage=86400, stale-while-revalidate=604800");
});

test("category PDF watermarks every page and links back to the category", async () => {
  const prompts = Array.from({ length: 36 }, (_, i) => ({
    id: `yoga-${i + 1}`,
    title: i === 3 ? "Sun salutation 🧘" : `Pose ${i + 1}`,
    text: i === 3
      ? "Hello 😀 world — hold ₹100 and breathe.\nThen stand up."
      : `Describe pose ${i + 1} for a beginner in plain words. Replace [minutes] with how long you can practice today, and keep the steps short.`,
    useCase: i === 0 ? "Morning practice" : undefined,
  }));
  const bytes = await buildCategoryPdf({
    slug: "yoga",
    name: "Yoga",
    promptCount: 1025,
    prompts,
  });
  assert.equal(Buffer.from(bytes.subarray(0, 5)).toString("latin1"), "%PDF-");
  const pdf = await PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount() >= 2, `expected multiple pages, got ${pdf.getPageCount()}`);
  const text = pdfPlainText(bytes);
  const marks = text.split("aikitstart.com").length - 1;
  assert.ok(marks >= 40, `expected a tiled watermark, found ${marks}`);
  assert.ok(text.split("One of the World's Largest Free AI Prompt Libraries").length - 1 >= pdf.getPageCount());
  assert.match(text, /Page 1 of /);
  assert.match(text, /Page 2 of /);
  assert.match(text, /Yoga AI prompts/);
  assert.match(text, /CC BY 4\.0/);
  assert.match(text, /https:\/\/aikitstart\.com\/prompts\/yoga/);
  assert.match(text, /https:\/\/creativecommons\.org\/licenses\/by\/4\.0\//);
  assert.match(text, /Pose 1/);
  assert.match(text, /Hello/);
  assert.match(text, /world/);
  assert.match(text, /Rs 100/);
  assert.doesNotMatch(text, /😀/);
});

test("sanitized prompt text encodes in Helvetica", async () => {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const samples = [
    toPdfText("Hello 😀 — café ₹100 नमस्ते"),
    toPdfText("Quotes “smart” and dashes — – …"),
    toPdfText("Line one\nLine two\t• bullet"),
  ];
  for (const sample of samples) {
    assert.doesNotThrow(() => font.encodeText(sample.replace(/\n/g, " ")));
  }
});
