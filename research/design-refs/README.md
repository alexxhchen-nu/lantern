# 设计参考与版权规范 / Design References & Copyright Hygiene

本目录存放 Lantern 项目的视觉调研、色板实测与设计规律拆解。

## 版权与隔离规则 / Copyright Rules

1. **禁止提交第三方原图与商业素材**：Pinterest 截图、摄影原图、商业插画与付费字体一律只放在本地被 `.gitignore` 忽略的 `local-raw/` 中供本地分析，严禁入库。
2. **仓库只留原创拆解与公开链接**：已追踪的文件仅包含我们原创撰写的规律总结、像素色值记录、布局分析与来源 URL。
3. **学结构不抄成品**：只提炼配色、比例、光影与排版节奏，不临摹特定作者成品，也不复用第三方商标或受版权保护的图像。

## 目录索引 / Index

| 路径 / Path | 内容 / Contents | 来源性质 / Provenance |
| --- | --- | --- |
| [`headspace/`](headspace/README.md) | `headspace.com` 公开样式实测与 Blake Crosley 宁静设计五法则拆解 | 公开网页指标 + 原创笔记 |
| [`lantern-visual-moodboard.md`](lantern-visual-moodboard.md) | 灯笼视觉情绪板像素色板、造型语法与 Pinterest 灵感链接索引 | 像素分析 + 原创笔记 + 来源 URL |
| `local-raw/`（已 gitignore） | 本地暂存的第三方参考原图（如 Eagle 导出或本地预览图） | 仅本地可见，不入 Git |
