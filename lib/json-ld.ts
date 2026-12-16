// Serialises structured data for a <script type="application/ld+json"> tag.
// JSON.stringify alone leaves "<" as is, so a prompt title containing
// "</script>" (from an import or a submission) would end the script tag
// early and let the rest of the title run as page HTML. Escaping <, > and &
// as \u escapes keeps the JSON identical for parsers and safe inside HTML.
// U+2028/U+2029 are escaped too, as older parsers treat them as line ends.
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
