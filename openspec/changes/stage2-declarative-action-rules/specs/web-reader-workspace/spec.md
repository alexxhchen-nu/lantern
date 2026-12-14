# Spec Delta: web-reader-workspace

## ADDED Requirements

### Requirement: Quiet declarative rules dialog accessible from sidebar and command palette
Web 工作区 MUST 在左侧栏底部与命令面板（`Cmd+K` / `Ctrl+K`）提供克制的「降噪规则」弹窗入口；弹窗 SHALL 支持新建/编辑/启停/删除声明式规则、实时显示当前库内命中篇数预览，并提供显式「应用到现有文章」触发按钮，遵循 Modern Museum 纯白棉纸、藏蓝主墨与朱砂正红高对比秩序，且零 `transition-all`。

#### Scenario: Creating, live-previewing, toggling, and applying a noise-reduction rule in web workspace
- **GIVEN** 用户位于包含多篇文章的 Web 阅读工作区
- **WHEN** 用户通过命令面板或侧栏按钮打开「降噪规则」弹窗，创建一条「标题包含 `Sponsor` -> 自动归档」的规则并查看预览计数后点击「应用到现有文章」
- **THEN** 编辑器保存前实时展示匹配篇数预览，保存并点击「应用到现有文章」后匹配文章立即从当前常规时间线移除，且规则支持一键启停与删除
