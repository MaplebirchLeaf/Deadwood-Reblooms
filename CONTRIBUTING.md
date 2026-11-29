# 参与枯木逢春开发

实机使用 README 所列的 DoL 版本和前置，按改动选装对应图包或音频包。[安装与依赖](README.md#安装与依赖) · [发布文件与图包](README.md#发布文件与图包)

## 本地开发

在仓库根目录用 Bun 安装依赖、检查并构建测试包。

```sh
bun install --frozen-lockfile
bun run check
bun run build
bun run package:zip
```

通过 ModLoader 加载 `package/` 中生成的本体 ZIP。改到图包或声音时，也用同次构建的对应 ZIP 验证。

## 仓库结构

| 内容           | 入口                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 模块与玩法规则 | 从 `src/modules/main.ts` 查模块和依赖，再到对应类及子目录找规则、状态和结算。状态定义和共用配置在 `src/modules/constants/`。        |
| 原版接入       | 从 `src/scripts/main.ts` 查各玩法的框架挂点、宏和补丁。分支与其它模组的适配在 `src/compat/`。                                       |
| 剧情和界面     | `src/twee/` 按玩法组织段落、widget 和对白，`src/styles/` 放样式。                                                                   |
| 文本和资源     | `src/assets/` 放玩法配置和指南，`public/translations/` 放界面词条。`public/` 同时存放图片和服装资源，`audio-pack/` 是独立的音频包。 |
| 构建和分发     | `rspack.config.ts` 定义脚本构建入口，`scripts/` 生成加载清单和各测试包。                                                            |

神殿内容按负责玩法归档：人物剧情在 `Romance/Robin/Temple`、`Romance/Kylar/LostLamb`；唱诗、职务和怨灵在 `Temple/Choir`、`Temple/Duties`、`Temple/Wraith`。移动 Twee 文件不改段落名；打包时会拒绝重复段落或重复 widget。

## 修改约定

- 先找原版已有的地点、日程、物品和事件，再选框架的挂点接入。对白和场景条件写在对应的 Twee。确需改原版源码时，用跨语言稳定的结构定位，只改必要范围并核对命中次数。
- 单一段落里的短条件和链接就地写。共用逻辑、独立重绘和框架挂点适合保留 widget。删除前同时查 Twee 引用、脚本拼接和框架挂载。
- 状态由所属模块维护。各入口共用前置条件，执行时再核对。奖励、扣款和进度都从对应的结算入口写入。已发布存档的结构转换集中在 `src/migrations/`。[存档迁移](src/migrations/README.md)
- 入口和结算使用同一个占用判断。例如交通读取已存档的载货、押送和班次，不因任务模块暂时停用而把原车交给新差事。
- 手机外壳、导航和短信记录归 `Equipment/Phone`。在玩法自己的 `src/scripts/<模块>/Phone.ts` 用 `phone.contacts.add(对白, 联系人)` 接入人物，用 `phone.apps.add(id, { label, icon, visible, pages })` 接入应用。主页和子页各用一个 `deadwood-reblooms-phone-app-<页面名>` widget。[金融应用入口](src/scripts/Finance/Phone.ts) · [账户页面](src/twee/Finance/Phone.twee)
- 静态数据按使用它的玩法归档。金融的房源、行情、公益和工业各有目录。田园纪事的果园配置在 `src/assets/countryside/orchard/`。双语对白和需要逐项编辑的房源用 YAML，费率、阈值、配方用量等数值表用 JSON。
- 联系人的双语对白归 `src/assets/<玩法>/phone.yaml`。专属通话可用 `call` 指向本模块的 Twee 段落。日程、约定和业务结算调用该玩法已有入口。存档记联系人、话题和回复的稳定 ID，切换语言时再取对应文本。[悉尼赴约与罗宾来信](src/scripts/Romance/Phone.ts)
- 日志在事情触发后记录约定、线索和下一步。统计展示已启用玩法的进度和累计结果，作弊只调整枯木逢春自己的状态和资源。用框架挂点接入相应页面，模块开关也要覆盖这些入口。
- 玩法文本、界面和指南同步中英文。原版已有的物品沿用游戏名称和图标。新增地点和物件单独绘制，以相邻地点核对原生像素大小、轮廓和明暗。新增对白对照原版对应场景的语气，指南跟随实际入口与触发条件。新增章节时在所属分组登记一次，目录和正文共用此顺序。新增素材保留来源、许可和署名。[中英文指南](src/assets/hint/) · [章节目录](src/modules/DeadwoodReblooms/Guide/Chapters.ts) · [音频素材记录](audio-pack/audio/CREDITS.md)
- 文件按玩法和职责组织。TypeScript 类用 `PascalCase`，方法和成员用 `camelCase`，自有存档内部字段和 Twee 临时变量用 `snake_case`。新增自有段落以 `Deadwood Reblooms` 开头，自有宏和 CSS 类以 `deadwood-reblooms-` 开头。注释说明行为的原因和原版约束。

## 验证

`bun run check` 检查 TypeScript、Oxlint 和 Oxfmt。实机验证按改动所及的入口走。长线剧情可以用原版 DEBUG 里的「枯木逢春」页签准备进度，再从正常入口复测。

- 玩法走完一次触发、行动和结算。按涉及的状态补测读档、跨日和再次进入，检查是否重复给奖励或留下卡住的进度。
- 接入和界面检查中英文与手机窄屏。涉及模块开关时，分别检查启用和停用时的入口与状态。涉及分支补丁时，用对应底版走过补丁所在流程。
- 图层在实际底模上检查穿戴、遮挡和配色。基础图与受影响图包分别加载，适配图沿用对应图层的相对路径。声音验证实际触发和设置开关。最后查看资源是否进入对应产物。

## 提交与反馈

报错时附游戏、框架和模组版本、相关模块开关及复现步骤。能定位到段落时，附段落名和报错文字。涉及图层时注明所用图包并附图。[反馈与更新](README.md#反馈与更新)

提交 PR 时说明玩家从哪里遇到改动、哪些状态会受影响，以及用什么环境验证过。独立的玩法、资源和文档更改可分开提交，便于复查。
