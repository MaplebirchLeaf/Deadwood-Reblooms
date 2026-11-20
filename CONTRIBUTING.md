# 代码组织

- `src/modules/` 保存运行状态、模块生命周期和玩法逻辑。`src/scripts/` 按模块登记补丁和入口。
- `src/twee/` 保存段落、宏和玩法文本，`src/assets/` 保存配置与素材。分支适配放在 `src/compat/`。
- `src/migrations/` 保存存档结构转换和对应的版本判断。

## 图片与适配包

- `public/img/` 放枯木的基础图，`public/Fem Goose Compilation/img/` 和 `public/Mysterious/img/` 放各自的适配图层。
- 适配图沿用基础图的相对路径和文件名，按对应纸娃娃的画布与锚点绘制，覆盖渲染器使用的完整度状态和手持姿态。
- 美化选择器按列表顺序取首个匹配图层。打包时检查基础图组与独立适配图组的归属。

## 命名与注释

- TypeScript 类用 `PascalCase`，方法和接口成员用 `camelCase`。内部存档字段及自有 Twee 临时变量用 `snake_case`。保留顶层存档命名空间、原版变量和公开接口。
- 入口函数沿用模块或文件名，例如 `Achievements`。入口按运行顺序列出调用。
- 对象或文件已说明用途时，可用 `config`、`queue` 这样的短名。反复访问同一个深层对象时，先取局部引用。
- 注释说明代码看不出的原因，例如原版锚点、注册时机或结算顺序。文件路径由目录表达，关键限制写在对应代码旁。

## 校验

使用仓库的 Oxfmt 规则。提交前运行 `bun run check` 和 `bun run build`。
