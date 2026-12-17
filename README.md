# 枯木逢春 · Deadwood Reblooms

`dev` 用于审核 **4.0.0-dev**，面向 DoL 0.5.14.x，当前用原版 `0.5.14.4` 联调。

- [DeadwoodReblooms](src/module/DeadwoodReblooms.ts) 提供模组介绍、模组内容、[模组统计](src/twee/DeadwoodReblooms/Statistics.twee)、独立随机数、[四项设置](src/twee/DeadwoodReblooms/Options.twee)和 DEBUG 测试项注册。
- [UnLockCheatAndCombatStatusDisplay](src/module/UnLockCheatAndCombatStatusDisplay.ts) 允许未开启作弊时从侧栏打开原版作弊菜单，保留战斗、跳舞和开局限制。在原版遭遇战的状态描述旁显示生命、性奋、怒气和信任数值。
- [MoreLoveInterestsAndNPCAvatars](src/module/MoreLoveInterestsAndNPCAvatars.ts) 在卧室的「态度」中选择和排序恋人，前三位同步到原版栏位。社交栏和同心吊坠也识别后续恋人。动态头像和卧室海报通过 BeautySelectorAddon 2.0.0 及以上版本加载。
- [IncantationCheatCollection](src/module/IncantationCheatCollection.ts) 在「枯木逢春 → 模组内容 → 作弊集」中管理和执行 Twine 宏与 JavaScript 命令。命令库由当前浏览器的各存档共用。清除会保留星标，导入有效的 `.cheat` 文件会替换整个命令库。
- [LongerCombat](src/module/LongerCombat.ts) 在「模组设置 → 更长遭遇战」中调整回合时间、场数上限和延续概率。无限遭遇只跳过上限与概率判定，战胜、逃脱、救援和特殊剧情仍由原版结算。
- [CelestialAnomalies](src/module/CelestialAnomalies.ts) 在「模组设置 → 天体异象」中分别开关日蚀、流星雨、彩虹和极光。天气图标和提示依赖 ReplacePatcher 1.0.0 及以上版本。
  - 日蚀、流星雨和极光共用核心存档种子，各保存最多四次排期。彩虹只在原版已有的天气预报范围内推算，最多保留四个候选时段。
  - 小雨、小雪或雨停后 90 分钟内，日照和能见度合适时可能出现彩虹。雨雪转大、云层遮住阳光或雾气变浓时，彩虹会提前消失。观测日历只列出预计连续可见至少 30 分钟的时段，短暂的彩虹仍会按实况显示。
  - 极光出现在冬季 21:00 至次日 04:00。排除血月和流星雨后，每晚按核心存档种子以 1/8 的概率选中，晴朗或少云、没有浓雾时可见。跨午夜和回溯沿用同一晚的结果。
  - 「统计 → 模组统计 → 观测日历」按开始时间排列各天象的下一次观测时段。极光和彩虹标为预计，到时按实际天气显示是否可见。没有合适的彩虹时段时不列出彩虹。
  - 「DEBUG → 枯木逢春 → 天体异象」预览会调整游戏时间和天气并跳到湖岸。「预览极光」会跳至符合条件的冬夜 23:00，可能跨越数月。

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
