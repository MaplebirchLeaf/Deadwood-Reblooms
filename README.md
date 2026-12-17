# 枯木逢春 · Deadwood Reblooms

`dev` 用于审核 **4.0.0-dev**，面向 DoL 0.5.14.x，当前用原版 `0.5.14.4` 联调。

- [DeadwoodReblooms](src/module/DeadwoodReblooms.ts) 提供模组介绍、模组内容、独立随机数、[四项设置](src/twee/DeadwoodReblooms/Options.twee)和 DEBUG 测试项注册。
- [UnLockCheatAndCombatStatusDisplay](src/module/UnLockCheatAndCombatStatusDisplay.ts) 允许未开启作弊时从侧栏打开原版作弊菜单，保留战斗、跳舞和开局限制。在原版遭遇战的状态描述旁显示生命、性奋、怒气和信任数值。
- [MoreLoveInterestsAndNPCAvatars](src/module/MoreLoveInterestsAndNPCAvatars.ts) 在卧室的「态度」中选择和排序恋人，前三位同步到原版栏位。社交栏和同心吊坠也识别后续恋人。动态头像和卧室海报通过 BeautySelectorAddon 2.0.0 及以上版本加载。
- [IncantationCheatCollection](src/module/IncantationCheatCollection.ts) 在「枯木逢春 → 模组内容 → 作弊集」中管理和执行 Twine 宏与 JavaScript 命令。命令库由当前浏览器的各存档共用。清除会保留星标，导入有效的 `.cheat` 文件会替换整个命令库。
- [LongerCombat](src/module/LongerCombat.ts) 在「模组设置 → 更长遭遇战」中调整回合时间、场数上限和延续概率。无限遭遇只跳过上限与概率判定，战胜、逃脱、救援和特殊剧情仍由原版结算。

## 本地构建

使用 Bun 1.4.5。将下列三个仓库放在同一目录下，首次安装时依次执行各行的命令。

| 仓库                                             | 命令                                                   |
| ------------------------------------------------ | ------------------------------------------------------ |
| `SCML-DOL-maplebirchFramework` 5.7.0             | `bun install --frozen-lockfile` 和 `bun run build:all` |
| `Dol-Mod-Protection-Tools` 1.1.0（仅加密时需要） | `bun install --frozen-lockfile`                        |
| `Deadwood-Reblooms` 的 `dev` 分支                | `bun install --frozen-lockfile` 和 `bun run check`     |

- `bun run build:all` 清理 `dist/` 和 `package/`，编译后生成普通 ZIP。
- 分步构建时先用 `bun run build` 或 `bun run build:dev` 编译到 `dist/`，再用 `bun run package` 打包 ZIP。
- `bun run package:modpack` 将当前编译结果打成未加密的 `.modpack`，放在 `package/plain/`。
- `bun run package:encrypted` 重新构建 ZIP 并生成同版本的免凭证 `.modpack`。密码随包分发。

框架更新后，在框架仓库重新执行 `bun run build:all`。开发期通过 Bun 的 `link:` 将 `@scml-dol-maplebirch/types` 链接到同级框架的 `dist`。框架发布类型包后，将开发依赖切换到对应的 npm 版本并更新锁文件即可。文件名中的 `0.5.14.0` 是依赖下限。先加载框架，再从当前版本的 ZIP 和 `.modpack` 中选一个加载。

## 模块审核

`src/` 下按用途或加载阶段分目录，目录内按模块名分类，如 `module/DeadwoodReblooms/`、`twee/DeadwoodReblooms/`。各加载阶段通过各自的 `main.ts` 接入，空目录不会生成脚本。

[存档变量和设置默认值](src/assets/State/DeadwoodReblooms.yaml) 按模块写入 YAML，用 `#` 逐项说明用途。[脚本入口](src/script/main.ts) 负责接入[设置控件和侧边栏](src/script/DeadwoodReblooms/Options.ts)。

从[模块入口](src/module/main.ts)每次只接入一个模块，说明它的功能、依赖、存档影响和验证方法。审核通过后再引入下一个。

需要游戏内测试的模块在依赖中声明 `DeadwoodReblooms`，在自己的 `preInit()` 中调用 [Debug.register](src/module/DeadwoodReblooms/Debug.ts)。注册名与 `maplebirch.define` 一致，`title` 为 `[英文页签名, 中文页签名]`，`tests` 每项为 `[英文名称, 中文名称, Twee 调用]`。

在 **DEBUG → 枯木逢春** 中按模块切换，也可以搜索模块名或测试名。没有测试项时隐藏页签。
