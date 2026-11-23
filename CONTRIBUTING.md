# 代码组织

- `src/modules/` 保存运行状态、模块生命周期和玩法逻辑。`src/scripts/` 按模块登记补丁和入口。
- `src/twee/` 保存段落、宏和玩法文本，`src/assets/` 保存配置与素材。分支适配放在 `src/compat/`。
- `src/migrations/` 保存存档结构转换和对应的版本判断。

## 模块归属

指南按玩家寻找内容的方式分组。文件和模块开关按结算职责组织，目录标题可以包含多个模块，也可以包含同一模块的几个章节。

| 目录分类   | 主要模块                                                                                            | 职责                                               |
| ---------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 基础       | `DeadwoodReblooms`                                                                                  | 模组设置、指南、通用挂点与随机序列                 |
| 人物与关系 | `Romance`、`MoreLoveInterestsAndNPCAvatars`                                                         | 恋人日程、关系与剧情，社交一览与头像               |
| 城镇日常   | `LifeSimulation`、`Transport`、`StreetLife`                                                         | 校园、健身、医院服务、牌局、出行与街头事务         |
| 经营与置业 | `Finance`                                                                                           | 账户、证券、保险、企业、房产与社区捐助             |
| 游戏机制   | `Resolve`、`Equipment`、`Breakthroughs`、`CelestialAnomalies`、`NPCTransformations`、`LongerCombat` | 身心状态、装备、属性成长、天象、NPC 转化和遭遇规则 |
| 探索与剧情 | `Countryside`、`MoreTransformations`、`BirdTower`                                                   | 田园经营、野外活动、地点探索与相关剧情             |
| 画面与音频 | `NPCSidebarPortrait`、`DynamicMusic`                                                                | 根据游戏状态选择立绘和音乐                         |
| 工具       | `UnLockCheatAndCombatStatusDisplay`、`IncantationCheatCollection`                                   | 作弊入口、战斗数值显示和命令管理                   |

一次行动由所属模块落档。学校、咖啡馆和家中仍提供自己的用餐情境，`Resolve/Nutrition` 统一结算饱腹和饮水。果园管理备货和发货，金融负责入账。`Equipment` 复用原版穿戴状态。

`Countryside` 下的 `Orchard` 管果树、雇工与供货，`Remy` 管个人关系与庄园剧情。两者分别保存到 `V.Countryside.orchard` 和 `V.Countryside.remy`，默认值集中在 `constants/countryside.ts`。

`Romance` 是悉尼、罗宾、惠特尼和凯拉尔的共同入口与开关。日程和剧情各归对应子类，存档各归 `V.Romance` 下的同名键。与 DomRobin 一起启用时，冲突检测会停用 `Romance`。

`MoreTransformations` 管玩家的转化和相关探索。`NPCTransformations` 通过框架登记人物形态和进度，人物路线继续由各自模块处理。`NPCSidebarPortrait` 根据这些状态绘制立绘。社交一览里的头像与恋人选项由 `MoreLoveInterestsAndNPCAvatars` 管理。

### 统计与作弊

- 用框架的 `Statistics`、`Cheats` 和 `Journal` 挂点接入。模组统计由 `DeadwoodReblooms/Statistics.twee` 统一排列，组件留在各自的业务目录。
- 新机会由地点、人物和事件引出。接单、约见或开工后，日志才记期限、阻碍和下一步。结清后在统计保留回执与累计结果。
- 统计按启用模块显示事实与进度，零值也可查看。持仓等明细沿用原版折叠栏，画面和音频模块以设置入口为主。
- 作弊优先调可验证的数值和库存。支付、授勋、任务结案以及人物出场继续走所属玩法的结算。点击回调再次检查当前模块与目标记录。

校园任职、课题、游泳课和泳池派对归 `LifeSimulation/School`。健身房的入场、训练及陪练由 `Gym` 管理。健身计划与医院疗程共用 `BodyGrowth` 的进度与结算。Twee 的入口与子场景按业务同目录维护。

## 金融目录

金融的 `src/modules/Finance.ts` 负责模块装配、银行业务与账务调度。`src/modules/Finance/` 和 `src/twee/Finance/` 按业务划分：

| 目录                  | 职责                                               |
| --------------------- | -------------------------------------------------- |
| `Banking`             | 账户、贷款和追偿的柜台流程，追偿子类负责欠款与结案 |
| `Market`              | 证券目录、行情、交易、分红、杠杆与金融新闻         |
| `Property`            | 房屋产权、租赁、房贷、家具与居家活动               |
| `Insurance`           | 保单条款、续保、事故额度与医疗付款                 |
| `Company`、`Industry` | 公司治理、股东事务和工厂经营                       |
| `Community`           | 捐助、助学、孤儿院与社区认可                       |

脚本补丁按相同业务目录维护。Twee 文件按玩家走的流程划分，目录足以说明归属时使用短名，例如 `Property/Daily.twee`。房产待客与同住剧情分别放在 `Hosting`、`Households`。段落名、widget ID 和存档键沿用现有约定。街头模块的委托、悬赏和豪劫分别放在 `Jobs`、`Bounties`、`Heist`。

## 玩法接入

- 从原版已有的地点、人物日程和关系进度进入剧情。入口显示与点击结算使用同一组条件，优先用框架的链接区和事件挂点。
- 金融玩法沿用已有报价、事故与欠款。以实际发生日判断保单，并在原付款或结案处扣费和记账。
- 中英文指南写清入口、前置和结算方式。对话留在相应 Twee 段落，金额、时限与资格读取同一份规则。

## 图片与适配包

- `public/img/` 放枯木的基础图，`public/Fem Goose Compilation/img/` 和 `public/Mysterious/img/` 放各自的适配图层。
- 适配图沿用基础图的相对路径和文件名，按对应纸娃娃的画布与锚点绘制，覆盖渲染器使用的完整度状态和手持姿态。
- 新增或修改服装后，在游戏的实际纸娃娃底模上对照穿戴前后。基础图和 Fem Goose 分别检查身体、头发与服装的遮挡，手持物还需分别检查左右手和遮掩姿态。
- 副手图按物品选配。提供 `left-idle.png` 与 `left-cover.png` 后才设置 `offhandImage: 1`。副手功能由装备状态决定，原版 `leftImage` 继续用于原版持物图层。
- 美化选择器按列表顺序取首个匹配图层。打包时检查基础图组与独立适配图组的归属。

## 命名与注释

- TypeScript 类用 `PascalCase`，方法和接口成员用 `camelCase`。内部存档字段及自有 Twee 临时变量用 `snake_case`。沿用原版变量。新版本基线改名时，同步更新模块注册、存档键、分支补丁与联动调用。已发布的存档结构变更集中在 `src/migrations/`。
- 入口函数沿用模块或文件名，例如 `Achievements`。入口按运行顺序列出调用。
- 对象或文件已说明用途时，可用 `config`、`queue` 这样的短名。反复访问同一个深层对象时，先取局部引用。
- 注释说明代码看不出的原因，例如原版锚点、注册时机或结算顺序。文件路径由目录表达，关键限制写在对应代码旁。

## 校验

使用仓库的 Oxfmt 规则。提交前运行 `bun run check` 和 `bun run build`。
