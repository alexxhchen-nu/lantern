# feed-parsing-and-dedupe Specification

## Purpose

定义 `@lantern/feed-engine` 的订阅字符集解码、RSS/Atom/RDF/JSON Feed 标准化解析、SHA-256 确定性去重与纯函数 OPML 导入行为。Defines charset decoding, universal RSS/Atom/RDF/JSON Feed parsing, deterministic SHA-256 deduplication, and DOM-free OPML parsing in `@lantern/feed-engine`.

## Requirements

### Requirement: Charset decoding for Chinese and UTF-8 feeds
订阅解析引擎 MUST 能够依据 HTTP `Content-Type` 中的 `charset` 或 XML 声明中的 `encoding` 属性，将原始响应字节正确解码为 UTF-8、GBK 或 GB18030 文本；当编码声明缺失或不受支持时 MUST 安全回退至 UTF-8。

The feed parsing engine SHALL decode raw response bytes using UTF-8, GBK, or GB18030 based on the HTTP `Content-Type` charset or XML `encoding` declaration, falling back safely to UTF-8 when the declaration is missing or unsupported.

#### Scenario: GBK Chinese RSS feed decodes without mojibake
- **GIVEN** 一份实际以 GBK 编码并声明 `encoding="gbk"` 或 `charset=gbk` 的中文 RSS 2.0 字节流
- **WHEN** 系统对该字节流执行解码
- **THEN** 输出文本完整保留原有中文标题与摘要，不出现乱码字符

#### Scenario: Missing or unknown encoding falls back to UTF-8
- **GIVEN** 一份未声明编码或声明未知编码名称的 UTF-8 字节流
- **WHEN** 系统对该字节流执行解码
- **THEN** 系统按 UTF-8 解码且不抛出未捕获异常

### Requirement: Universal RSS, Atom, RDF, and JSON Feed parsing
订阅解析引擎 MUST 支持解析标准 RSS 2.0、Atom 1.0、RDF 与 JSON Feed 内容为统一的订阅元信息与文章列表；当输入内容为空或格式严重损坏时 MUST 返回结构化解析错误而非抛出未捕获异常。

The feed parsing engine SHALL parse valid RSS 2.0, Atom 1.0, RDF, and JSON Feed payloads into normalized feed metadata and article records, and SHALL return a structured parse failure rather than throwing an uncaught exception on empty or malformed payloads.

#### Scenario: Valid RSS 2.0, Atom, and JSON Feed payloads produce normalized articles
- **GIVEN** 分别符合 RSS 2.0、Atom 1.0 与 JSON Feed 格式的有效订阅文本
- **WHEN** 解析引擎处理对应订阅内容并关联所属订阅 `feedId`
- **THEN** 返回包含订阅标题及标准化文章条目（标题、链接、摘要或正文、发布时间戳）的结构化结果

#### Scenario: Malformed XML payload returns a structured error
- **GIVEN** 一份标签未闭合或非订阅格式的损坏内容
- **WHEN** 解析引擎尝试解析该内容
- **THEN** 返回明确的失败状态与可读错误原因，不中断调用方其余订阅处理流程

### Requirement: Deterministic SHA-256 article deduplication
每篇解析产出的文章 `id` MUST 由 `SHA-256(feedId + guidOrLink)` 确定性生成；当文章缺少 `guid` 时回退至规范化文章链接，若链接亦缺失则回退至标题与发布时间组合，以确保重复抓取幂等且跨源互不冲突。

Each parsed article `id` SHALL be deterministically derived from `SHA-256(feedId + guidOrLink)`, falling back to the article URL when `guid` is absent (and title plus timestamp when both are absent), guaranteeing idempotent re-fetches and cross-feed isolation.

#### Scenario: Re-parsing the same feed produces identical article IDs
- **GIVEN** 同一订阅源先后两次返回包含相同 `guid`（或相同文章链接）的文章
- **WHEN** 解析引擎分别生成文章 `id`
- **THEN** 两次产出的 `id` 完全一致

#### Scenario: Different feeds referencing the same article URL receive distinct IDs
- **GIVEN** 两个不同 `feedId` 的订阅源收录了指向同一 URL 的文章
- **WHEN** 解析引擎分别生成文章 `id`
- **THEN** 两篇文章获得不同的 `id`，互不覆盖

### Requirement: Pure OPML import parsing with raw rsshub:// preservation
OPML 导入解析器 MUST 为零 DOM 依赖的纯函数，能够解析 OPML 1.0/2.0 中的分组与订阅源地址并按原始地址去重，且 MUST 保留 `rsshub://` 原始协议直至真正抓取时再按实例展开。

The OPML importer SHALL run as a DOM-free pure function that extracts feeds and group structure from OPML 1.0/2.0 documents, deduplicates duplicate feed URLs, and preserves `rsshub://` URLs raw until fetch time.

#### Scenario: OPML document with groups and rsshub:// routes parses cleanly
- **GIVEN** 一份包含嵌套分组与 `rsshub://` 及 `https://` 订阅地址的 OPML XML（含一条重复 URL）
- **WHEN** 导入解析器处理该 OPML 文档
- **THEN** 提取出所属分组与去重后的订阅列表，且 `rsshub://` 地址保持原始协议前缀不被提前展开
