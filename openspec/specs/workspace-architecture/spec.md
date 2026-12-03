# workspace-architecture Specification

## Purpose

TBD - created by archiving change stage1-monorepo-scaffold. Update Purpose after archive.

## Requirements

### Requirement: Enforced one-way monorepo package graph
系统 MUST 通过 pnpm workspace 与 TypeScript Project References 强制执行单向依赖边界：`packages/protocol` 不得包含任何运行时依赖；`packages/feed-engine` 与 `packages/storage-dexie` 仅可依赖 `packages/protocol`；`packages/app-state` 仅可依赖 `packages/protocol` 与 `packages/feed-engine` 且不得引入浏览器 DOM/CSS 类型。

#### Scenario: Clean workspace typecheck and build pass
- **WHEN** 开发者在仓库根目录运行 workspace 类型检查与构建命令
- **THEN** 全部 4 个共享包与 2 个独立应用编译通过且零类型错误

#### Scenario: Disallowed cross-layer import fails compilation
- **WHEN** 任一共享包或应用违反单向依赖声明（例如 `packages/app-state` 直接引入 `packages/storage-dexie` 或 `packages/protocol` 引入外部包）
- **THEN** TypeScript Project References 构建 MUST 报出编译错误而非静默通过

### Requirement: Unified root unit test runner
系统 MUST 在根目录提供统一的单元测试命令，执行全部共享包与代理服务的单元测试并在存在失败时返回非零退出码。

#### Scenario: Root test suite runs all workspace tests
- **WHEN** 开发者在仓库根目录执行测试命令
- **THEN** 测试运行器发现并执行 `packages/*` 与 `apps/proxy` 的全部冒烟测试且全部通过
