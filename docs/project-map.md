# 枯木逢春｜全项目导图

对照范围：`dev` 的 `505e111`，对比 `v3.1.7`（`b7632cb`）。部分关键分支已在 Thalia 0.5.14.7 中英文版验证，详见[剧情大纲](story-outline.md)。导图按玩家接触的玩法分组，下面的索引覆盖全部 19 个当前注册模块。

- **已有**：当前源码有注册、补丁或玩法实现。
- **待验收**：还需单独验证的界面或流程。其余分支的实测范围见剧情大纲。
- **待评估**：旧版有独立实现，当前只找到局部对应内容或未找到接入。由用户逐项决定去留。

```mermaid
mindmap
  root((枯木逢春))
    日常与养成
      生活模拟
        校园 出勤 学生会 泳池与调查
        健身房 训练 会员与搭档
        诊所恢复 伴侣药物与租金
      意志与身体
        Resolve 饮食 健康与住院
        属性突破 体格 意志 容貌与行为
        镜子与三位一体
    随身装备与手机
      随身栏 口袋 背包 双手
      待验收 手机入口与角标
      待验收 购机 备用机与交换号码
      来电 短信 邀约与日程
      待验收 账户 简报 持仓与壁纸
      手机叫车
    人物关系与神殿
      罗宾 摆摊 开店 存钱 约会与神殿
      凯拉尔 日常 庄园与迷途羔羊
      悉尼 校园 工作 节日与西里斯宅邸
      惠特尼 日常 校园 公园与房间
      查里 梅森 雷米 伦恩的恋爱剧情
      恋爱对象与外观扩展
      NPC 侧栏肖像
      神殿 唱诗班 神职 外勤 维戈圣印与怨灵
    金融 经营与住宅
      银行 信贷 债务与催收
      证券 行情 下单与保证金
      公司 董事会 股东 分红与经营
      工厂 订单 生产 安保与实验室
      房产 贷款 租售 家具 招待与同住
      保险 赌场与阿德里安
      捐赠与社区事务
    乡野与鸟塔
      果园 种植 工人 合同 交货与酒庄
      蜂场 采集 酿造与咖啡馆供货
      伊甸日常 梅森湖边与水闸
      鸟塔 筑巢 抚育 成长 初飞与狩猎
    陆路 海路与街头
      驾校 车辆 车库 驾驶与路遇
      海路 船舱 航图 海钓 客轮与靠岸
      出租车登记 派单与交班
      街头 送货 赏金 车赛与组队
      街头 码头 金库 货场与伦恩
      走私者酒吧现有接入
    变形与天象
      玩家变形 渡鸦 亡灵 马与鲸
      渡鸦神社 月羽 日常 花园与好感
      钱币洞穴 冷月港与 Zephyr
      极光 流星雨 虹与日食
    战斗与模组界面
      战斗延长与战斗状态显示
      法术作弊集合
      模组设置 日志 统计与调试
      服装 钓鱼与租金接入
    旧版待评估
      DynamicMusic 动态音乐模块
      罗宾鸟化 悉尼神性变形 Gwylan 狐化
      走私者酒吧 二十一点与德州扑克
      手机旧版分支逐项对照
```

## 当前模块索引

| 当前注册模块                                                                              | 玩法与源码线索                                                                                                           |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [`DeadwoodReblooms`](../src/module/DeadwoodReblooms.ts)                                   | 模组设置、日志、统计和调试入口，另有服装、钓鱼、租金等[脚本接入](../src/script/main.ts)。攻略文件暂缓。                  |
| [`UnLockCheatAndCombatStatusDisplay`](../src/module/UnLockCheatAndCombatStatusDisplay.ts) | 作弊入口与战斗状态显示。                                                                                                 |
| [`MoreLoveInterestsAndNPCAvatars`](../src/module/MoreLoveInterestsAndNPCAvatars.ts)       | 恋爱对象和 NPC 外观扩展。                                                                                                |
| [`IncantationCheatCollection`](../src/module/IncantationCheatCollection.ts)               | 法术作弊集合。                                                                                                           |
| [`LongerCombat`](../src/module/LongerCombat.ts)                                           | 延长战斗相关设置与逻辑。                                                                                                 |
| [`CelestialAnomalies`](../src/module/CelestialAnomalies.ts)                               | 极光、流星雨、彩虹和日食，含日历及提示。                                                                                 |
| [`NPCSidebarPortrait`](../src/module/NPCSidebarPortrait.ts)                               | NPC 侧栏肖像、外观与服饰。                                                                                               |
| [`Breakthroughs`](../src/module/Breakthroughs.ts)                                         | 体格、容貌、意志、暴露等属性扩展，含镜子事件与三位一体。                                                                 |
| [`Finance`](../src/module/Finance.ts)                                                     | 银行、证券、公司、工业、房产、保险、赌场和社区事务。房产含布置、招待、同住与乡间住宅。水闸庄园支持伦恩和雷米同住。       |
| [`LifeSimulation`](../src/module/LifeSimulation.ts)                                       | 校园、健身、身体成长、诊所恢复、伴侣药物与租金。                                                                         |
| [`Romance`](../src/module/Romance.ts)                                                     | 罗宾、凯拉尔、悉尼、惠特尼的日常和剧情。另有[查里、梅森、雷米、伦恩的恋爱剧情](../src/module/Romance/Courtship.ts)。     |
| [`Temple`](../src/module/Temple.ts)                                                       | 唱诗班、神职、档案、外勤、[维戈圣印](../src/twee/Temple/Virgo.twee)和怨灵相关剧情。                                      |
| [`MoreTransformations`](../src/module/MoreTransformations.ts)                             | 玩家变形、渡鸦神社、钱币洞穴和冷月港。Zephyr 的亡灵外观有[单独注册](../src/script/MoreTransformations/Undead/Coins.ts)。 |
| [`Countryside`](../src/module/Countryside.ts)                                             | 果园经营、蜂场、采集、酿造、咖啡馆供货，以及伊甸和梅森的乡野场景。                                                       |
| [`Equipment`](../src/module/Equipment.ts)                                                 | 口袋、背包、双手、随身栏和手机。                                                                                         |
| [`BirdTower`](../src/module/BirdTower.ts)                                                 | 鸟塔筑巢、照料、抚育、初飞及狩猎支线。                                                                                   |
| [`Transport`](../src/module/Transport.ts)                                                 | 驾校、车辆与车库、驾驶和路遇、海路与客轮。可用手机叫车，也可登记接单。                                                   |
| [`StreetLife`](../src/module/StreetLife.ts)                                               | 送货、赏金、车赛、队伍、街头装备和劫案；含伦恩、兰德里、米奇、格兰特等人物接入。                                         |
| [`Resolve`](../src/module/Resolve.ts)                                                     | 饮食、健康、住院与状态显示。                                                                                             |

## 玩法与旧版差异

| 项目                     | 当前证据和验收范围                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 手机随身栏（P0）         | [Carry.twee](../src/twee/Equipment/Carry.twee) 有手机槽位，目标是位于口袋、背包前；拥有后显示，受限时禁用。验收槽位顺序、口袋式内凹边框、按钮上的角标，以及手机和背包能否分别展开。`v3.1.7` 的手机和背包原本同组互斥。[Carry.ts](../src/script/Equipment/Carry.ts) 有刷新后恢复展开状态的逻辑，实机确认后决定是否保留。试玩页面曾见手机在底部，原因未证实。                               |
| 手机功能                 | [手机店](../src/twee/Equipment/Phone/Phone.twee)可购买首部手机和备用机。[手机界面](../src/twee/Equipment/Phone/)及[联系人接入](../src/script/Equipment/Phone/)已有交换号码、来电、短信、日程和壁纸；另有邀约与会面逻辑。账户含经营简报、银行与证券间转账、保险及持仓。优先检查 Sirris、Gwylan、Eden、Doren、Winter 的号码交换、可接通条件和事件。手机无图模式本轮跳过，商店关门提示暂缓。 |
| 出租车                   | 旧版 `src/scripts/Transport.ts` 注册 `cab`，显示“出租车行”。可从[手机店](../src/twee/Equipment/Phone/Phone.twee)或[出租车行](../src/twee/Transport/Taxi.twee)存下号码，再从[联系人](../src/twee/Equipment/Phone/Contacts.twee)进入[叫车页](../src/twee/Equipment/Phone/Cab.twee)。出租车工作已有登记、接单与交班代码。分别验收乘客叫车与司机流程。                                        |
| 渡鸦神社（已有）         | [Shrine.ts](../src/module/MoreTransformations/Shrine.ts) 和[神社场景](../src/twee/MoreTransformations/Shrine/)已在当前基线，含月羽、花园和日常互动。按玩法验收入口和分支即可。                                                                                                                                                                                                            |
| 走私者酒吧（部分已有）   | [StreetLife 脚本](../src/script/StreetLife.ts)已有酒吧商人、伦恩和劫案接入。未找到旧版独立酒吧场景、二十一点或德州扑克的现行接入；[迁移文件](../src/migrations/StreetLife.ts)仍读取旧牌局数据。                                                                                                                                                                                           |
| 动态音乐（待评估）       | `v3.1.7` 注册 `DynamicMusic`，依赖独立音频包，含音乐、地点与天气环境声、音效等。当前[注册清单](../src/module/main.ts)无该模块。                                                                                                                                                                                                                                                           |
| NPC 变形（待评估）       | `v3.1.7` 的 `NPCTransformations` 有罗宾鸟化与飞行、悉尼的天使／堕落天使／恶魔形态及羽翼互动、Gwylan 的狐化注册。当前无同名模块，部分场景及肖像仍读取 Gwylan 的狐耳、狐尾状态；Zephyr 的亡灵变形有独立接入。评估前先分清原版现有行为与旧模组新增分支。                                                                                                                                     |
| 其他旧手机分支（待评估） | 两版都有首机和备用机购买。旧版有独立的购机后段落，当前购买后回到商店。联系人、来电、约会和应用仍需逐条对照，确认是否有值得恢复的分支。                                                                                                                                                                                                                                                    |

### P1 待逐项决定

- [ ] 动态音乐与环境音模块
- [ ] 罗宾鸟化与飞行分支
- [ ] 悉尼神性变形与羽翼互动
- [ ] Gwylan 狐化注册
- [ ] 独立走私者酒吧场景
- [ ] 酒吧二十一点
- [ ] 酒吧德州扑克

本轮只做盘点，以上各项均未迁入。

`mindmap` 需要支持 Mermaid 导图语法的 Markdown 预览器。纯文本阅读可看模块索引和差异表。
