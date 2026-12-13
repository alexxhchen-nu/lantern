import { describe, expect, it } from "vitest";
import {
  DEFAULT_RSSHUB_INSTANCE,
  computeArticleId,
  decodeFeedBytes,
  detectCharset,
  parseFeedBytes,
  parseOpml,
  resolveFeedUrl,
  serializeOpml
} from "./index.js";

function asciiBytes(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff;
  }
  return out;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

describe("@lantern/feed-engine OpenSpec scenarios", () => {
  it("expands rsshub:// routes against the default instance and preserves https:// URLs", () => {
    expect(resolveFeedUrl("rsshub://github/issue/follow/follow")).toBe(
      `${DEFAULT_RSSHUB_INSTANCE}/github/issue/follow/follow`
    );
    expect(resolveFeedUrl("https://example.com/feed.xml")).toBe(
      "https://example.com/feed.xml"
    );
  });

  it("Scenario: GBK Chinese RSS feed decodes without mojibake via XML encoding or Content-Type", () => {
    // GBK bytes for "中文标题" (D6 D0 CE C4 B1 EA CC E2) and "摘要" (D5 AA D2 AA)
    const gbkTitle = new Uint8Array([0xd6, 0xd0, 0xce, 0xc4, 0xb1, 0xea, 0xcc, 0xe2]);
    const gbkSummary = new Uint8Array([0xd5, 0xaa, 0xd2, 0xaa]);

    const xmlWithDecl = concatBytes(
      asciiBytes('<?xml version="1.0" encoding="gbk"?><rss><channel><title>'),
      gbkTitle,
      asciiBytes("</title><item><description>"),
      gbkSummary,
      asciiBytes("</description></item></channel></rss>")
    );

    expect(detectCharset(xmlWithDecl)).toBe("gbk");
    const decodedByDecl = decodeFeedBytes(xmlWithDecl);
    expect(decodedByDecl).toContain("中文标题");
    expect(decodedByDecl).toContain("摘要");
    expect(decodedByDecl).not.toContain("\ufffd");

    const xmlWithoutDecl = concatBytes(asciiBytes("<rss><channel><title>"), gbkTitle, asciiBytes("</title></channel></rss>"));
    const decodedByHeader = decodeFeedBytes(xmlWithoutDecl, "application/rss+xml; charset=gbk");
    expect(decodedByHeader).toContain("中文标题");
  });

  it("Scenario: Missing or unknown encoding falls back cleanly to UTF-8", () => {
    const utf8 = new TextEncoder().encode("<rss><channel><title>灯笼测试</title></channel></rss>");
    expect(decodeFeedBytes(utf8)).toContain("灯笼测试");

    const unknownDecl = new TextEncoder().encode(
      '<?xml version="1.0" encoding="x-nonexistent-charset"?><rss><channel><title>回退成功</title></channel></rss>'
    );
    expect(() => decodeFeedBytes(unknownDecl)).not.toThrow();
    expect(decodeFeedBytes(unknownDecl)).toContain("回退成功");
  });

  it("Scenario: Valid RSS 2.0, Atom 1.0, RDF, and JSON Feed payloads produce normalized articles", async () => {
    const rss = await parseFeedBytes({
      feedId: "f-rss",
      now: 1700000000000,
      bytes: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8"?>
        <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
          <channel>
            <title>RSS Journal</title>
            <link>https://rss.example/</link>
            <item>
              <guid>post-1</guid>
              <title>RSS Article</title>
              <link>https://rss.example/1</link>
              <pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate>
              <description>Short excerpt</description>
              <content:encoded><![CDATA[<p>Full body</p>]]></content:encoded>
            </item>
          </channel>
        </rss>`)
    });
    expect(rss.ok).toBe(true);
    if (rss.ok) {
      expect(rss.format).toBe("rss");
      expect(rss.title).toBe("RSS Journal");
      expect(rss.articles).toHaveLength(1);
      expect(rss.articles[0]?.title).toBe("RSS Article");
      expect(rss.articles[0]?.contentHtml).toBe("<p>Full body</p>");
      expect(rss.articles[0]?.summary).toBe("Short excerpt");
    }

    const atom = await parseFeedBytes({
      feedId: "f-atom",
      now: 1700000000000,
      bytes: new TextEncoder().encode(`<?xml version="1.0" encoding="utf-8"?>
        <feed xmlns="http://www.w3.org/2005/Atom">
          <id>urn:uuid:feed</id>
          <title>Atom Stream</title>
          <updated>2024-02-01T12:00:00Z</updated>
          <link rel="alternate" href="https://atom.example/"/>
          <entry>
            <id>urn:uuid:1</id>
            <title>Atom Entry</title>
            <updated>2024-02-01T12:00:00Z</updated>
            <link rel="alternate" href="https://atom.example/e1"/>
            <author><name>Alex</name></author>
            <summary>Atom summary</summary>
            <content type="html">&lt;p&gt;Atom HTML&lt;/p&gt;</content>
          </entry>
        </feed>`)
    });
    expect(atom.ok).toBe(true);
    if (atom.ok) {
      expect(atom.format).toBe("atom");
      expect(atom.title).toBe("Atom Stream");
      expect(atom.articles[0]?.author).toBe("Alex");
      expect(atom.articles[0]?.url).toBe("https://atom.example/e1");
    }

    const rdf = await parseFeedBytes({
      feedId: "f-rdf",
      now: 1700000000000,
      bytes: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8"?>
        <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/">
          <channel rdf:about="https://rdf.example/">
            <title>RDF Feed</title>
            <link>https://rdf.example/</link>
            <description>RDF desc</description>
          </channel>
          <item rdf:about="https://rdf.example/i1">
            <title>RDF Item</title>
            <link>https://rdf.example/i1</link>
            <description>RDF summary</description>
          </item>
        </rdf:RDF>`)
    });
    expect(rdf.ok).toBe(true);
    if (rdf.ok) {
      expect(rdf.format).toBe("rdf");
      expect(rdf.articles[0]?.title).toBe("RDF Item");
    }

    const jsonFeed = await parseFeedBytes({
      feedId: "f-json",
      now: 1700000000000,
      contentType: "application/feed+json",
      bytes: new TextEncoder().encode(
        JSON.stringify({
          version: "https://jsonfeed.org/version/1.1",
          title: "JSON Feed",
          home_page_url: "https://json.example",
          items: [
            {
              id: "jf-1",
              url: "https://json.example/1",
              title: "JSON Item",
              content_html: "<p>JSON Body</p>",
              summary: "JSON summary",
              date_published: "2024-03-01T00:00:00Z"
            }
          ]
        })
      )
    });
    expect(jsonFeed.ok).toBe(true);
    if (jsonFeed.ok) {
      expect(jsonFeed.format).toBe("json");
      expect(jsonFeed.articles[0]?.title).toBe("JSON Item");
      expect(jsonFeed.articles[0]?.contentHtml).toBe("<p>JSON Body</p>");
    }
  });

  it("Scenario: Malformed XML or empty payload returns a structured error without throwing", async () => {
    const emptyRes = await parseFeedBytes({
      feedId: "f-empty",
      bytes: new Uint8Array()
    });
    expect(emptyRes.ok).toBe(false);

    const malformedRes = await parseFeedBytes({
      feedId: "f-bad",
      bytes: new TextEncoder().encode("<html><body>not an rss feed")
    });
    expect(malformedRes.ok).toBe(false);
    if (!malformedRes.ok) {
      expect(malformedRes.error.length).toBeGreaterThan(0);
    }
  });

  it("Scenario: Deterministic SHA-256 IDs are idempotent per feed and isolated across feeds", async () => {
    const xml = new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0"><channel><title>T</title><link>https://a.example</link>
        <item><title>Same</title><link>https://shared.example/post</link></item>
      </channel></rss>`);

    const first = await parseFeedBytes({ feedId: "feed-A", bytes: xml, now: 100 });
    const second = await parseFeedBytes({ feedId: "feed-A", bytes: xml, now: 200 });
    const otherFeed = await parseFeedBytes({ feedId: "feed-B", bytes: xml, now: 100 });

    expect(first.ok && second.ok && otherFeed.ok).toBe(true);
    if (first.ok && second.ok && otherFeed.ok) {
      expect(first.articles[0]?.id).toBe(second.articles[0]?.id);
      expect(first.articles[0]?.id).not.toBe(otherFeed.articles[0]?.id);
    }

    const id1 = await computeArticleId("f1", "guid-1");
    const id2 = await computeArticleId("f1", "guid-1");
    expect(id1).toHaveLength(64);
    expect(id1).toBe(id2);
  });

  it("Scenario: OPML document with groups and rsshub:// routes parses cleanly and deduplicates URLs", () => {
    const opml = `<?xml version="1.0" encoding="UTF-8"?>
      <opml version="2.0">
        <head><title>Lantern Feeds</title></head>
        <body>
          <outline text="Tech" title="Tech">
            <outline text="SSPAI" title="少数派 Matrix" xmlUrl="rsshub://sspai/matrix" htmlUrl="https://sspai.com/matrix" />
            <outline text="Example" title="Example Feed" xmlUrl="https://example.com/feed.xml" htmlUrl="https://example.com" />
          </outline>
          <outline text="Duplicate" xmlUrl="https://example.com/feed.xml" />
        </body>
      </opml>`;

    const parsed = parseOpml(opml);
    expect(parsed.groups).toEqual(["Tech"]);
    expect(parsed.feeds).toHaveLength(2);
    expect(parsed.feeds[0]).toEqual({
      title: "少数派 Matrix",
      rawUrl: "rsshub://sspai/matrix",
      siteUrl: "https://sspai.com/matrix",
      groupName: "Tech"
    });
    expect(parsed.feeds[1]?.rawUrl).toBe("https://example.com/feed.xml");
  });

  it("Scenario: Exporting subscriptions generates OPML 2.0 preserving rsshub URLs, groups, and XML escaping", () => {
    const xml = serializeOpml(
      [{ id: "g1", name: 'Design & "Craft"', sortOrder: 1 }],
      [
        {
          title: "SSPAI & <Matrix>",
          rawUrl: "rsshub://sspai/matrix",
          siteUrl: "https://sspai.com/matrix",
          groupId: "g1"
        },
        {
          title: "Ungrouped Feed",
          rawUrl: "https://example.com/feed.xml",
          siteUrl: null,
          groupId: null
        }
      ],
      { now: new Date("2026-12-13T00:00:00Z") }
    );

    expect(xml).toContain('<opml version="2.0">');
    expect(xml).toContain('xmlUrl="rsshub://sspai/matrix"');
    expect(xml).toContain("Design &amp; &quot;Craft&quot;");

    const roundTrip = parseOpml(xml);
    expect(roundTrip.groups).toEqual(['Design & "Craft"']);
    expect(roundTrip.feeds).toEqual([
      {
        title: "SSPAI & <Matrix>",
        rawUrl: "rsshub://sspai/matrix",
        siteUrl: "https://sspai.com/matrix",
        groupName: 'Design & "Craft"'
      },
      {
        title: "Ungrouped Feed",
        rawUrl: "https://example.com/feed.xml",
        siteUrl: null,
        groupName: null
      }
    ]);
  });
});
