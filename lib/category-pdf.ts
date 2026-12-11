import {
  PDFDocument,
  PDFName,
  PDFString,
  StandardFonts,
  degrees,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { BRAND_LINE, LICENSE_URL, PUBLIC_ORIGIN, categoryPageUrl } from "./open-license";
import { toPdfText } from "./pdf-text";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 48;
const CONTENT_TOP = PAGE_H - 64;
const CONTENT_BOTTOM = 50;
const HEADER_Y = PAGE_H - 34;
const FOOTER_Y = 28;
const MAX_PAGES = 400;

const BRAND = rgb(3 / 255, 70 / 255, 148 / 255);
const INK = rgb(0.09, 0.11, 0.16);
const MUTED = rgb(0.33, 0.37, 0.43);
const PANEL = rgb(0.945, 0.955, 0.975);
const RULE = rgb(0.75, 0.8, 0.86);

export type PdfPrompt = { id: string; title: string; text: string; useCase?: string };

export type CategoryPdfInput = {
  slug: string;
  name: string;
  promptCount: number;
  prompts: PdfPrompt[];
};

type LineFont = "regular" | "bold";
type LineColor = "ink" | "muted" | "brand";

type Line = {
  text: string;
  font: LineFont;
  size: number;
  color: LineColor;
  gap: number;
  link?: string;
  keepWithNext?: boolean;
};

export function pdfDownloadName(slug: string): string {
  const safe = slug.toLowerCase().replace(/[^a-z0-9-]+/g, "").slice(0, 80) || "category";
  return `aikitstart-${safe}-prompts.pdf`;
}

export function pdfResponseHeaders(slug: string): Record<string, string> {
  const cache = "public, s-maxage=86400, stale-while-revalidate=604800";
  return {
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${pdfDownloadName(slug)}"`,
    "Cache-Control": cache,
    "CDN-Cache-Control": cache,
    "Vercel-CDN-Cache-Control": cache,
    "X-Content-Type-Options": "nosniff",
  };
}

function formatCount(n: number): string {
  return Math.max(0, Math.floor(Number.isFinite(n) ? n : 0)).toLocaleString("en-US");
}

function contentWidth(): number {
  return PAGE_W - MARGIN_X * 2;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const lines: string[] = [];
  let line = "";
  const push = (value: string) => {
    if (value) lines.push(value);
  };
  for (const word of clean.split(" ")) {
    for (const part of splitWord(word, font, size, maxWidth)) {
      const candidate = line ? `${line} ${part}` : part;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) line = candidate;
      else {
        push(line);
        line = part;
      }
    }
  }
  push(line);
  return lines;
}

function splitWord(word: string, font: PDFFont, size: number, maxWidth: number): string[] {
  if (font.widthOfTextAtSize(word, size) <= maxWidth) return [word];
  const parts: string[] = [];
  let cur = "";
  for (const ch of word) {
    const next = cur + ch;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) cur = next;
    else {
      if (cur) parts.push(cur);
      cur = ch;
    }
  }
  if (cur) parts.push(cur);
  return parts;
}

function textLines(text: string, font: PDFFont, size: number, color: LineColor, gap: number, link?: string): Line[] {
  return wrap(toPdfText(text), font, size, contentWidth()).map((line) => ({
    text: line,
    font: "regular" as const,
    size,
    color,
    gap,
    link,
  }));
}

function lineStep(line: Line): number {
  return line.size + 3 + line.gap;
}

function addLink(page: PDFPage, x: number, y: number, w: number, h: number, url: string) {
  const ctx = page.doc.context;
  const annot = ctx.register(ctx.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [x, y, x + w, y + h],
    Border: [0, 0, 0],
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(url),
    },
  }));
  const existing = page.node.Annots();
  if (existing) existing.push(annot);
  else page.node.set(PDFName.of("Annots"), ctx.obj([annot]));
}

function drawWatermark(page: PDFPage, font: PDFFont) {
  // Drawn before the body text so the glyphs stay solid black. The mark
  // shows in the margins and between lines, light enough to read through.
  const text = "aikitstart.com";
  const size = 26;
  const textWidth = font.widthOfTextAtSize(text, size);
  const stepX = textWidth + 48;
  const stepY = 132;
  for (let y = -20; y < PAGE_H + 40; y += stepY) {
    for (let x = -30; x < PAGE_W + 10; x += stepX) {
      page.drawText(text, {
        x,
        y,
        size,
        font,
        color: rgb(0.16, 0.36, 0.6),
        opacity: 0.14,
        rotate: degrees(32),
      });
    }
  }
  const big = 44;
  const bigW = font.widthOfTextAtSize(text, big);
  const angle = (32 * Math.PI) / 180;
  page.drawText(text, {
    x: PAGE_W / 2 - (bigW / 2) * Math.cos(angle),
    y: PAGE_H / 2 - (bigW / 2) * Math.sin(angle),
    size: big,
    font,
    color: rgb(0.1, 0.3, 0.55),
    opacity: 0.16,
    rotate: degrees(32),
  });
}

function drawHeader(page: PDFPage, font: PDFFont) {
  page.drawText(BRAND_LINE, { x: MARGIN_X, y: HEADER_Y, size: 9, font, color: BRAND });
  page.drawLine({
    start: { x: MARGIN_X, y: HEADER_Y - 6 },
    end: { x: PAGE_W - MARGIN_X, y: HEADER_Y - 6 },
    thickness: 0.7,
    color: RULE,
  });
}

function drawFooter(page: PDFPage, font: PDFFont, url: string, label: string, pageNumber: number, pageCount: number) {
  const size = 8;
  const pageLabel = `Page ${pageNumber} of ${pageCount}`;
  const pageW = font.widthOfTextAtSize(pageLabel, size);
  const maxLink = contentWidth() - pageW - 16;
  let shown = label;
  const ellipsis = "…";
  while (shown.length > 1 && font.widthOfTextAtSize(shown, size) > maxLink) {
    shown = shown.slice(0, -1);
  }
  if (shown !== label) shown = `${shown.slice(0, Math.max(1, shown.length - 1))}${ellipsis}`;
  const linkW = font.widthOfTextAtSize(shown, size);
  page.drawLine({
    start: { x: MARGIN_X, y: FOOTER_Y + 14 },
    end: { x: PAGE_W - MARGIN_X, y: FOOTER_Y + 14 },
    thickness: 0.6,
    color: RULE,
  });
  page.drawText(shown, { x: MARGIN_X, y: FOOTER_Y, size, font, color: BRAND });
  page.drawLine({
    start: { x: MARGIN_X, y: FOOTER_Y - 1.5 },
    end: { x: MARGIN_X + linkW, y: FOOTER_Y - 1.5 },
    thickness: 0.4,
    color: BRAND,
  });
  addLink(page, MARGIN_X, FOOTER_Y - 2, linkW, size + 3, url);
  page.drawText(pageLabel, { x: PAGE_W - MARGIN_X - pageW, y: FOOTER_Y, size, font, color: MUTED });
}

function colorOf(name: LineColor) {
  if (name === "brand") return BRAND;
  if (name === "muted") return MUTED;
  return INK;
}

function drawLine(page: PDFPage, fonts: { regular: PDFFont; bold: PDFFont }, line: Line, baseline: number) {
  if (!line.text) return;
  const font = line.font === "bold" ? fonts.bold : fonts.regular;
  page.drawText(line.text, {
    x: MARGIN_X,
    y: baseline,
    size: line.size,
    font,
    color: colorOf(line.color),
  });
  if (line.link) {
    const w = font.widthOfTextAtSize(line.text, line.size);
    addLink(page, MARGIN_X, baseline - 2, w, line.size + 2, line.link);
    page.drawLine({
      start: { x: MARGIN_X, y: baseline - 1.5 },
      end: { x: MARGIN_X + w, y: baseline - 1.5 },
      thickness: 0.4,
      color: BRAND,
    });
  }
}

function buildCover(input: CategoryPdfInput, fonts: { regular: PDFFont; bold: PDFFont }): Line[] {
  const name = toPdfText(input.name).trim() || input.slug;
  const shown = input.prompts.length;
  const listed = formatCount(input.promptCount);
  const countLine = shown === input.promptCount
    ? `${listed} prompts. Every one is free to read and copy.`
    : `${formatCount(shown)} prompts in this file (${listed} in the category). Every one is free to read and copy.`;
  const pageUrl = categoryPageUrl(input.slug);
  const title = wrap(`${name} AI prompts`, fonts.bold, 22, contentWidth());
  const lines: Line[] = title.map((text, i) => ({
    text,
    font: "bold" as const,
    size: 22,
    color: "ink" as const,
    gap: i === title.length - 1 ? 6 : 1,
  }));
  lines.push(
    ...textLines(countLine, fonts.regular, 11, "ink", 3),
    { text: "One of the World's Largest Free AI Prompt Libraries", font: "regular", size: 11, color: "brand", gap: 8 },
    ...textLines(
      "Creative Commons Attribution 4.0 International (CC BY 4.0). You may share and adapt this collection, including commercially, if you credit AI Starter Kit and link to aikitstart.com.",
      fonts.regular,
      10,
      "ink",
      2,
    ),
    ...textLines(`License: ${LICENSE_URL}`, fonts.regular, 10, "brand", 2, LICENSE_URL),
    ...textLines(PUBLIC_ORIGIN, fonts.regular, 10, "brand", 2, PUBLIC_ORIGIN),
    ...textLines(pageUrl, fonts.regular, 10, "brand", 4, pageUrl),
  );
  return lines;
}

function buildPrompts(prompts: PdfPrompt[], fonts: { regular: PDFFont; bold: PDFFont }): Line[] {
  const lines: Line[] = [];
  if (prompts.length === 0) {
    lines.push({ text: "No prompts are in this file yet.", font: "regular", size: 11, color: "muted", gap: 4 });
    return lines;
  }
  prompts.forEach((prompt, index) => {
    const title = toPdfText(prompt.title).trim() || toPdfText(prompt.id).trim() || "Untitled";
    const titleLines = wrap(`${index + 1}. ${title}`, fonts.bold, 12, contentWidth());
    titleLines.forEach((text, i) => {
      lines.push({
        text,
        font: "bold",
        size: 12,
        color: "ink",
        gap: i === titleLines.length - 1 ? 2 : 1,
        keepWithNext: i === titleLines.length - 1,
      });
    });
    const useCase = prompt.useCase ? toPdfText(prompt.useCase).trim() : "";
    if (useCase) {
      for (const text of wrap(useCase, fonts.regular, 9, contentWidth())) {
        lines.push({ text, font: "regular", size: 9, color: "muted", gap: 1 });
      }
    }
    const body = toPdfText(prompt.text).trim();
    const paragraphs = body ? body.split(/\n+/) : [" "];
    for (const paragraph of paragraphs) {
      const wrapped = wrap(paragraph, fonts.regular, 10.5, contentWidth());
      if (wrapped.length === 0) continue;
      wrapped.forEach((text, i) => {
        lines.push({ text, font: "regular", size: 10.5, color: "ink", gap: i === wrapped.length - 1 ? 8 : 1 });
      });
    }
  });
  return lines;
}

export async function buildCategoryPdf(input: CategoryPdfInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fonts = { regular, bold };
  const name = toPdfText(input.name).trim() || input.slug;
  pdf.setTitle(`${name} AI prompts`);
  pdf.setAuthor("AI Starter Kit");
  pdf.setCreator("aikitstart.com");
  pdf.setProducer("aikitstart.com");
  pdf.setSubject(`CC BY 4.0. Attribute ${PUBLIC_ORIGIN}`);
  pdf.setKeywords(["aikitstart.com", "CC BY 4.0", toPdfText(input.slug)]);

  const cover = buildCover(input, fonts);
  const prompts = buildPrompts(input.prompts, fonts);
  const pages: PDFPage[] = [];

  const openPage = () => {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    drawWatermark(page, regular);
    drawHeader(page, bold);
    pages.push(page);
    return page;
  };

  let page = openPage();
  let baseline = CONTENT_TOP;
  const coverHeight = cover.reduce((sum, line) => sum + lineStep(line), 0);
  if (baseline - coverHeight >= CONTENT_BOTTOM) {
    page.drawRectangle({
      x: MARGIN_X - 12,
      y: baseline - coverHeight - 4,
      width: contentWidth() + 24,
      height: coverHeight + 14,
      color: PANEL,
      borderColor: RULE,
      borderWidth: 1,
      opacity: 0.96,
    });
  }
  const flow = (lines: Line[]) => {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const next = lines[i + 1];
      const needed = lineStep(line) + (line.keepWithNext && next ? lineStep(next) : 0);
      if (baseline - needed < CONTENT_BOTTOM && pages.length < MAX_PAGES) {
        page = openPage();
        baseline = CONTENT_TOP;
      }
      drawLine(page, fonts, line, baseline - line.size);
      baseline -= lineStep(line);
    }
  };
  flow(cover);
  baseline -= 12;
  flow(prompts);

  const pageUrl = categoryPageUrl(input.slug);
  const label = pageUrl;
  pages.forEach((item, index) => {
    drawFooter(item, regular, pageUrl, label, index + 1, pages.length);
  });

  return pdf.save({ useObjectStreams: false });
}
