# 代码组织

- `src/modules/` 保存运行状态、模块生命周期和玩法逻辑。`src/scripts/` 按模块登记补丁和入口。
- `src/twee/` 保存段落、宏和玩法文本，`src/assets/` 保存配置与素材。分支适配放在 `src/compat/`。
- `src/migrations/` 保存存档结构转换和对应的版本判断。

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

## 图片与适配包

- `public/img/` 放枯木的基础图，`public/Fem Goose Compilation/img/` 和 `public/Mysterious/img/` 放各自的适配图层。
- 适配图沿用基础图的相对路径和文件名，按对应纸娃娃的画布与锚点绘制，覆盖渲染器使用的完整度状态和手持姿态。
- 新增或修改服装后，在游戏的实际纸娃娃底模上对照穿戴前后。基础图和 Fem Goose 分别检查身体、头发与服装的遮挡，手持物还需分别检查左右手和遮掩姿态。
- 副手图按物品选配。提供 `left-idle.png` 与 `left-cover.png` 后才设置 `offhandImage: 1`。副手功能由装备状态决定，原版 `leftImage` 继续用于原版持物图层。
- 美化选择器按列表顺序取首个匹配图层。打包时检查基础图组与独立适配图组的归属。

## 命名与注释

- TypeScript 类用 `PascalCase`，方法和接口成员用 `camelCase`。内部存档字段及自有 Twee 临时变量用 `snake_case`。保留顶层存档命名空间、原版变量和公开接口。
- 入口函数沿用模块或文件名，例如 `Achievements`。入口按运行顺序列出调用。
- 对象或文件已说明用途时，可用 `config`、`queue` 这样的短名。反复访问同一个深层对象时，先取局部引用。
- 注释说明代码看不出的原因，例如原版锚点、注册时机或结算顺序。文件路径由目录表达，关键限制写在对应代码旁。

## 校验

使用仓库的 Oxfmt 规则。提交前运行 `bun run check` 和 `bun run build`。
