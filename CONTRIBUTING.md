# 代码组织

- `src/modules/` 保存运行状态、模块生命周期和玩法逻辑。`src/scripts/` 按模块登记原版补丁和入口。
- `src/twee/` 保存段落、宏和玩法文本。`src/assets/` 保存静态配置与素材。面向不同底版的适配放在 `src/compat/`。
- 存档结构转换放在 `src/migrations/`。保留顶层存档命名空间。内部存档字段与自有 Twee 临时变量使用 `snake_case`。TypeScript 类用 `PascalCase`，方法和接口成员用 `camelCase`。
- TypeScript 和 JSON 采用仓库的 Oxfmt 规则。提交前运行 `bun run check` 和 `bun run build`。
