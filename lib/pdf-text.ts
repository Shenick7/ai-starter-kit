// Helvetica is a WinAnsi (Windows-1252) font. pdf-lib throws if a
// string contains anything outside that set, including emoji. This
// rewrites text before it is drawn so a category PDF cannot crash on
// a prompt.

const WIN_ANSI_EXTRA = new Set<number>([
  0x0152, 0x0153, 0x0160, 0x0161, 0x0178, 0x017d, 0x017e, 0x0192, 0x02c6, 0x02dc,
  0x2013, 0x2014, 0x2018, 0x2019, 0x201a, 0x201c, 0x201d, 0x201e, 0x2020, 0x2021,
  0x2022, 0x2026, 0x2030, 0x2039, 0x203a, 0x20ac, 0x2122,
]);

const TRANSLIT: Record<string, string> = {
  "\u20B9": "Rs ",
  "\u00D7": "x",
  "\u2212": "-",
  "\u2011": "-",
  "\u2044": "/",
  "\u00A0": " ",
  "\u2007": " ",
  "\u2009": " ",
  "\u200A": " ",
  "\u202F": " ",
  "\u3000": " ",
  "\u2028": "\n",
  "\u2029": "\n",
};

export function isWinAnsiCodePoint(cp: number): boolean {
  if (cp >= 0x20 && cp <= 0x7e) return true;
  if (cp >= 0xa0 && cp <= 0xff) return true;
  return WIN_ANSI_EXTRA.has(cp);
}

function isEmojiOrFormat(cp: number): boolean {
  if (cp >= 0x1f000) return true;
  if (cp >= 0x2600 && cp <= 0x27bf) return true;
  if (cp >= 0xfe00 && cp <= 0xfe0f) return true;
  if (cp >= 0xe0100 && cp <= 0xe01ef) return true;
  if (cp === 0x200d || cp === 0x200c || cp === 0x200b || cp === 0xfeff) return true;
  if (cp >= 0x1f1e6 && cp <= 0x1f1ff) return true;
  if (cp >= 0x2300 && cp <= 0x23ff) return true;
  return false;
}

function appendFolded(out: string, ch: string): string | null {
  const folded = ch.normalize("NFKD").replace(/\p{M}/gu, "");
  if (!folded || folded === ch) return null;
  if ([...folded].every((part) => isWinAnsiCodePoint(part.codePointAt(0)!))) return out + folded;
  return null;
}

/** WinAnsi-safe text. Newlines are kept so the PDF wrapper can break paragraphs. */
export function toPdfText(input: string): string {
  const source = input.normalize("NFKC").replace(/\r\n?/g, "\n");
  let out = "";
  let markedUnknown = false;
  for (const ch of source) {
    const cp = ch.codePointAt(0)!;
    if (cp === 0x0a || cp === 0x09) {
      out += ch === "\t" ? " " : "\n";
      markedUnknown = false;
      continue;
    }
    const mapped = TRANSLIT[ch];
    if (mapped != null) {
      out += mapped;
      markedUnknown = false;
      continue;
    }
    if (isWinAnsiCodePoint(cp)) {
      out += ch;
      markedUnknown = false;
      continue;
    }
    const folded = appendFolded(out, ch);
    if (folded != null) {
      out = folded;
      markedUnknown = false;
      continue;
    }
    if (isEmojiOrFormat(cp) || cp < 0x20 || (cp >= 0x7f && cp <= 0x9f)) continue;
    if (!markedUnknown) {
      out += "?";
      markedUnknown = true;
    }
  }
  return out.replace(/[^\S\n]{2,}/g, " ").replace(/[^\S\n]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
}
