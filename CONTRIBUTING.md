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

特质集中在 `src/scripts/DeadwoodReblooms/Traits.ts`，双语词条见各语言的 `Traits.yaml`。成就定义统一在 `src/assets/achievements.json`，存档补授条件在 `src/modules/Achievements.ts`。剧情或交易当场结算的成就在完成处调用原版 `earnFeat`。

神殿内容按负责玩法归档：人物剧情在 `Romance/Robin/Temple`、`Romance/Kylar/LostLamb`；唱诗、职务和怨灵在 `Temple/Choir`、`Temple/Duties`、`Temple/Wraith`。移动 Twee 文件不改段落名；打包时会拒绝重复段落或重复 widget。

房产人物统一写在 `src/assets/finance/property/residents.yaml`。用 NPC 名称作键，`homes` 指定可入住的房源。`welcome` 和 `evening` 分别用于交钥匙和打招呼。`activity` 写各自的相处活动，含双语链接、普通与亲近的回应，也可写暧昧或戒备时的差分。`Residents` 根据原版 NPC 属性选择回应。洗浴时段放入 `bath`，乡间邀约和歇脚处放入 `visit`。房源、员工与家具样式有各自的配置表。

雷米的交往、约会和短信归 `Romance`。果园库存由 `Countryside` 管理，工厂交易由 `Finance` 管理。共用的骑术学校营业判断只读原版状态。

## 修改约定

### 原版接入与 Twee 段落

- 接入新玩法时，先查看原版已有的地点、日程、物品与事件，再选择合适的框架挂点；对白和场景条件写在对应的 Twee 中。
- 确需修改原版源码时，尽量使用跨语言稳定的结构做定位，只改必要范围并核对命中次数。
- 单个段落内的短条件和链接直接就地编写；共用逻辑、需要独立重绘的部分以及框架挂点适合保留为 widget。
- 删除任何 widget 或段落前，记得同时排查 Twee 引用、脚本拼接和框架挂载。

### 模块状态与存档迁移

- 玩法状态由所属模块自行维护：各入口共用同一套前置条件，执行前再次核对，奖励、扣款和进度统一走对应的结算入口。
- 入口与结算应共用同一个占用判断——例如交通模块会读取已存档的载货、押送和班次状态，不会因为任务模块暂时停用就把原车分配给新差事。
- 涉及已发布存档的结构调整，统一集中在 `src/migrations/` 处理。详情参见 [存档迁移](src/migrations/README.md)。

### 手机系统（Phone）

- 手机外壳、导航与短信记录由 `Equipment/Phone` 统一负责，各模块在自己的 `src/scripts/<模块>/Phone.ts` 中接入：
  - 注册联系人：`phone.contacts.add(联系人)`
  - 注册应用：`phone.apps.add(id, { label, icon, visible, pages })`（主页与子页各对应一个 `deadwood-reblooms-phone-app-<页面名>` widget，可参考 [金融应用入口](src/scripts/Finance/Phone.ts) 与 [账户页面](src/twee/Finance/Phone.twee)）
- 联系人的双语对白统一放在 `src/assets/equipment/phone.yaml`。专属通话用 `call` 指向本模块的 Twee 段落。日程、约定与业务结算直接复用各玩法已有入口。
- 存档只记录联系人、话题和回复的稳定 ID，切换语言时再按 ID 读取对应文本（参考 [悉尼赴约与罗宾来信](src/scripts/Romance/Phone.ts)）。

### 静态数据与双语文本

- 静态数据按所属玩法归档：例如金融的房源、行情、公益和工业各有独立目录，田园纪事的果园配置位于 `src/assets/countryside/orchard/`。
- 需要逐项编辑的双语对白和房源信息使用 YAML；费率、阈值、配方用量等纯数值表使用 JSON。
- 配置对象逐字段换行，简短的数字或词条列表可以保留在一行。
- 玩法文本、界面词条与指南需保持中英文同步。新增对白尽量贴合原版对应场景的语气，原版已有物品沿用游戏原有的名称与图标。

### 日志、统计、指南与素材

- 日志在事件触发后记录约定、线索和下一步指引；统计页面展示已启用玩法的进度与累计成果；作弊面板只调整枯木逢春自身的状态与资源。这些入口通过框架挂点接入，并受模块开关控制。
- 指南内容需与实际入口及触发条件保持一致；新增章节时在所属分组登记一次即可，目录与正文共用该顺序（参见 [中英文指南](src/assets/hint/) 与 [章节目录](src/modules/DeadwoodReblooms/Guide/Chapters.ts)）。
- 新增地点与物件需单独绘制，对照相邻地点保持一致的像素大小、轮廓和明暗。新增任何外部素材时，务必保留来源、许可与署名（参见 [音频素材记录](audio-pack/audio/CREDITS.md)）。

### 命名与代码风格

- 文件按玩法与职责就近组织。
- TypeScript 类使用 `PascalCase`，方法和成员使用 `camelCase`；自有存档内部字段与 Twee 临时变量使用 `snake_case`。
- 新增自有段落以 `Deadwood Reblooms` 开头，自有宏和 CSS 类以 `deadwood-reblooms-` 开头。
- 注释重点说明行为背后的原因和原版约束，而不是重复代码字面意思。

## 验证

### 自动检查

提交前先运行 `bun run check`，检查 TypeScript、Oxlint、Oxfmt 和 `src/assets/state/` 的默认存档模板。模板校验沿用 `src/modules/StateTemplates.ts` 的类型，报错会标出文件和字段。可选字段按需填写，派生字段在载入时组装。

### 实机测试

实机验证按改动所及的入口完整走一遍；长线剧情可先用原版 DEBUG 中的「枯木逢春」页签准备进度，再从正常入口复测：

- **玩法与存档**：完整跑通一次触发、行动与结算，并视涉及的状态补测读档、跨日与再次进入，确认不会重复发放奖励或卡死进度。
- **界面与开关**：同时检查中英文显示及手机窄屏布局；涉及模块开关时，分别测试启用与停用下的入口和状态；涉及分支补丁时，使用对应底版走完补丁所在流程。
- **图层与音频**：图层改动需在实际底模上核对穿戴、遮挡与配色，基础图包与受影响图包分别加载验证（适配图沿用对应图层的相对路径）；音频改动需实机确认触发时机与设置开关，并核对资源是否已打入对应产物。

## 提交与反馈

报错时附游戏、框架和模组版本、相关模块开关及复现步骤。能定位到段落时，附段落名和报错文字。涉及图层时注明所用图包并附图。[反馈与更新](README.md#反馈与更新)

提交 PR 时说明玩家从哪里遇到改动、哪些状态会受影响，以及用什么环境验证过。独立的玩法、资源和文档更改可分开提交，便于复查。
