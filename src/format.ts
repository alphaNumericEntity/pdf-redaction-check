import type { RedactionReport } from "./check.js";

const VERDICT_LABEL = {
  leak: "LEAK: redacted content can still be recovered",
  warn: "WARN: no recoverable redacted text found, but check the notes",
  clean: "CLEAN: no recoverable redacted content found",
} as const;

function quoteList(items: string[]): string {
  return items.map((s) => `"${s}"`).join(", ");
}

export function formatReport(report: RedactionReport, file?: string): string {
  const lines: string[] = [];
  lines.push(`${file ? `${file}: ` : ""}${VERDICT_LABEL[report.verdict]}`);

  for (const page of report.pages) {
    if (page.textUnderRects.length > 0) {
      lines.push(`  page ${page.page}: text under a black box: ${quoteList(page.textUnderRects)}`);
    }
  }
  if (report.pendingRedactAnnotations > 0) {
    lines.push(
      `  ${report.pendingRedactAnnotations} Redact annotation(s) were marked but never applied; the text beneath them is intact`,
    );
  }
  for (const [term, pages] of Object.entries(report.termHitsByPage)) {
    lines.push(`  "${term}" is in the text layer on page(s) ${pages.join(", ")}`);
  }
  if (report.earlierVersions.removedText.length > 0) {
    lines.push(
      `  an earlier saved version of this file still contains removed text: ${quoteList(report.earlierVersions.removedText.slice(0, 10))}`,
    );
  }
  for (const term of report.termsInEarlierVersions) {
    lines.push(`  "${term}" is in an earlier saved version of this file`);
  }
  for (const term of report.termsInBytes) {
    lines.push(`  "${term}" appears in the raw file bytes (not in the text layer or an earlier version)`);
  }
  const ev = report.earlierVersions;
  if (ev.count > 0 && ev.removedText.length === 0) {
    const opened = ev.checked - ev.unreadable;
    const kept = `  the file keeps ${ev.count} earlier saved version(s)`;
    if (opened === ev.count) lines.push(`${kept}; none had extra text, but they can hold other edits`);
    else if (opened > 0) lines.push(`${kept}; the ${opened} opened had no extra text, but they can hold other edits`);
    else lines.push(kept);
  }
  if (ev.checked < ev.count) {
    lines.push(`  only ${ev.checked} of ${ev.count} earlier versions were opened: the first and the latest ${ev.checked - 1}`);
  }
  if (ev.unreadable > 0) {
    lines.push(`  ${ev.unreadable} earlier version(s) could not be opened`);
  }
  for (const m of report.metadata) {
    if (m.key === "Author" || m.key === "Keywords") lines.push(`  metadata ${m.key}: "${m.value}"`);
  }
  if (report.xmpPresent) lines.push("  the file has an XMP metadata packet; review it before sharing");
  if (!report.hasTextLayer) {
    lines.push("  no text layer: scanned pages can't be checked for hidden text");
  }
  return lines.join("\n");
}
