import "server-only";
import { getDocumentProxy } from "unpdf";
import type { TextItem } from "./parse";

/** Pulls positioned text out of a PDF. Only the first few pages are read; a COR is one page. */
export async function extractItems(data: Uint8Array): Promise<TextItem[]> {
  const pdf = await getDocumentProxy(data);
  const out: TextItem[] = [];
  const pages = Math.min(pdf.numPages, 3);
  for (let p = 1; p <= pages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    for (const it of content.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      // Stack pages top to bottom so the parser sees one long page.
      out.push({ str: it.str, x: it.transform[4], y: it.transform[5] - (p - 1) * 5000, w: it.width });
    }
  }
  return out;
}
