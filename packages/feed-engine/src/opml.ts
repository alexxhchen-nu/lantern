import { parseOpml as parseOpmlDocument, type Opml } from "feedsmith";

export interface OpmlFeedEntry {
  title: string;
  rawUrl: string;
  siteUrl: string | null;
  groupName: string | null;
}

export interface ParsedOpmlResult {
  groups: string[];
  feeds: OpmlFeedEntry[];
}

function collectOutlines(
  outlines: Array<Opml.Outline<string>> | undefined,
  currentGroup: string | null,
  groups: string[],
  groupSet: Set<string>,
  feeds: OpmlFeedEntry[],
  seenUrls: Set<string>
): void {
  if (!outlines) return;

  for (const outline of outlines) {
    const rawUrl = outline.xmlUrl?.trim();
    const label = outline.title?.trim() || outline.text?.trim() || "";

    if (rawUrl) {
      const key = rawUrl.toLowerCase();
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        feeds.push({
          title: label || rawUrl,
          rawUrl,
          siteUrl: outline.htmlUrl?.trim() || null,
          groupName: currentGroup
        });
      }
    }

    if (outline.outlines && outline.outlines.length > 0) {
      const nextGroup = label || currentGroup;
      if (nextGroup && !groupSet.has(nextGroup)) {
        groupSet.add(nextGroup);
        groups.push(nextGroup);
      }
      collectOutlines(outline.outlines, nextGroup, groups, groupSet, feeds, seenUrls);
    }
  }
}

/**
 * Pure DOM-free OPML 1.0/2.0 parser extracting groups and deduplicated feeds
 * while keeping rsshub:// URLs verbatim until fetch time.
 */
export function parseOpml(opmlXml: string): ParsedOpmlResult {
  const trimmed = opmlXml.trim();
  if (!trimmed) return { groups: [], feeds: [] };

  let doc: Opml.Document<string>;
  try {
    doc = parseOpmlDocument(trimmed);
  } catch {
    return { groups: [], feeds: [] };
  }

  const groups: string[] = [];
  const groupSet = new Set<string>();
  const feeds: OpmlFeedEntry[] = [];
  const seenUrls = new Set<string>();

  collectOutlines(doc.body?.outlines, null, groups, groupSet, feeds, seenUrls);

  return { groups, feeds };
}
