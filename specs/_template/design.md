# 设计：{短标题} / Design: {short title}

对应规格 / Spec: [spec.md](spec.md)

## 架构 / Architecture

用几句话说明主要部分如何协作。按需改下面的 C4 草图，不要发明尚未决定的系统。

Describe how the main parts work together. Adapt the C4 sketches below as
needed; do not invent systems that have not been decided.

### 系统上下文 / Context

```mermaid
C4Context
  title System context (replace)
  Person(user, "User", "Who uses this")
  System(sys, "This system", "Short description")
  System_Ext(ext, "External system", "What it provides")
  Rel(user, sys, "Uses")
  Rel(sys, ext, "Talks to")
```

### 容器 / Containers

```mermaid
C4Container
  title Containers (replace)
  Person(user, "User")
  System_Boundary(sys, "This system") {
    Container(ui, "UI", "Tech", "Responsibility")
    Container(store, "Storage", "Tech", "Responsibility")
  }
  System_Ext(ext, "External system")
  Rel(user, ui, "Uses")
  Rel(ui, store, "Reads and writes")
  Rel(ui, ext, "Calls, if any")
```

## 数据模型 / Data model

{主要实体、字段、生命周期。可用列表或 mermaid `erDiagram`。}

{Main entities, fields, and lifecycle. A list or a mermaid `erDiagram` is
fine.}

## 接口 / Interfaces

{公开 API、事件、文件格式或 UI 入口。写清输入、输出和错误。}

{Public APIs, events, file formats, or UI entry points. Note inputs,
outputs, and errors.}

## 考虑过的方案 / Alternatives considered

| 方案 / Option | 为何未选 / Why not |
| --- | --- |
| {方案 A} | {原因} |

## 风险 / Risks

- {风险与缓解}
