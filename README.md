[中文](README.md) | [English](README.EN.md)

# 枯木逢春 · Deadwood Reblooms

[![Game](https://img.shields.io/badge/Game-Degrees%20of%20Lewdity-purple)](https://gitgud.io/Vrelnir/degrees-of-lewdity)
[![Framework](https://img.shields.io/badge/Framework-maplebirch-blue)](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework)
[![ModLoader](https://img.shields.io/badge/SC2-ModLoader-blue)](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader)
[![CHS](https://img.shields.io/badge/CHS-DOL--CHS-red)](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)
[![Release](https://img.shields.io/github/v/release/MaplebirchLeaf/Deadwood-Reblooms?label=release)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/MaplebirchLeaf/Deadwood-Reblooms/total?label=downloads)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases/latest)
[![Stars](https://img.shields.io/github/stars/MaplebirchLeaf/Deadwood-Reblooms?label=stars)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/stargazers)
[![Issues](https://img.shields.io/github/issues-raw/MaplebirchLeaf/Deadwood-Reblooms?label=issues)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/issues)

**枯木逢春**是基于 **[秋枫白桦框架](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework)** 的 **_Degrees of Lewdity_** 内容模组，扩展人物关系、校园生活、金融经营、交通与街头玩法，并提供转化、遭遇战和界面功能。

支持中文与英文，各模块可按需自由启用。详细玩法与解锁条件可以在游戏内的指南中查看。

---

## 目录

- [内容概览](#内容概览)
- [安装与依赖](#安装与依赖)
- [游戏指南与设置](#游戏指南与设置)
- [可选音频包](#可选音频包)
- [反馈与更新](#反馈与更新)
- [致谢](#致谢)
- [相关链接](#相关链接)

## 内容概览

| 方向           | 主要内容                                                             |
| :------------- | :------------------------------------------------------------------- |
| 人物与共同生活 | 悉尼、罗宾、凯拉尔与惠特尼的后续互动，宿舍、庄园、店铺与同住生活     |
| 神殿           | 唱诗、弥撒、神殿轮值、资料室、外出调查与象牙怨灵的项链剧情           |
| 校园与日常     | 免听凭证、风纪委员与学生会长路线，校园评价、健身房和赌馆牌桌         |
| 果园与高塔     | 果树开垦、照料与雇工，艾利克斯和雷米的关系拓展，鹰崽成长与随行狩猎   |
| 金融与经营     | 银行、证券、贷款、企业与工厂，股东身份、房产、家具与出租             |
| 交通与街头     | 购车、驾校、接送与营运，街头声誉、武器、委托、悬赏、银行豪劫与公路赛 |
| 转化与遭遇战   | 马、鲸与渡鸦转化，属性突破、特质、成就和遭遇战扩展                   |
| 画面与工具     | 天体异象、NPC 立绘与头像、动态音乐、模组统计和作弊工具               |

## 安装与依赖

1. 使用带有 **SugarCube 2 ModLoader** 的 DoL。模组随原版更新，当前开发版本对应 **DoL 0.5.13.8**。
2. 在[发行页](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases)选择与游戏版本对应的模组发行版，下载 `deadwood-reblooms-*.modpack`。
3. 3.0.0 需要 **[秋枫白桦框架 5.6.4 或以上](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/releases)**。安装框架与其他依赖，再通过 ModLoader 加载模组。
4. 在框架模块管理中选择要启用的内容，保存游戏并重载。

从 2.x 升级到 3.x 时，建议先回到卧室等原版地点另存一份存档；新版读档时会自动迁入原有的模组进度。

《默示录：归途之书》的内容已并入本体。**恋人拓展（Romance）**包含「罗宾与神殿」和凯拉尔的「迷途羔羊」；其余路线归**神殿（Temple）**，可独立启用。无需再安装独立版，也请避免同时加载两份内容（独立版的剧情进度不会导入）。

如果检测到功能重叠的第三方原模组，枯木逢春会自动停用自身的对应模块。完整依赖列表以安装包的声明及加载器提示为准。

### 发布文件与图包

| 发布文件                                           | 用途                                |
| -------------------------------------------------- | ----------------------------------- |
| `deadwood-reblooms-<游戏版本>-v<模组版本>.modpack` | 本体，包含基础图片                  |
| `deadwood-reblooms-audio-*.modpack`                | 可选音频包                          |
| `deadwood-reblooms-fem-goose-*.modpack`            | 可选 Fem Goose Compilation 图片适配 |
| `deadwood-reblooms-mysterious-*.modpack`           | 可选 Mysterious 图片适配            |

如需搭配 Fem Goose 图包使用，请同时加载 Fem Goose Compilation 与同一发行版中的枯木适配包，并在美化选择器中启用以下三组，按从上到下的顺序排列为：`Deadwood-Reblooms-Fem-Goose-Compilation` → `Fem Goose ImagePack` → `Deadwood-Reblooms-Images`。新增的街头装备会使用枯木的 Fem Goose 图层，防毒面具等原版物品则沿用原图包的图层。

## 游戏指南与设置

| 入口                    | 用途                                                 |
| :---------------------- | :--------------------------------------------------- |
| 模组提示                | 搜索人物、地点与解锁条件，阅读玩法指南，调整模块开关 |
| 模组设置                | 调整图像、音乐、遭遇战与其他选项                     |
| 游戏日志                | 查看当前任务、账单、车辆位置和剧情线索               |
| 统计 → 模组统计         | 查看各玩法的进度与累计成果                           |
| 原版作弊面板 → 枯木逢春 | 调整已启用玩法的资源与属性                           |

可以在模组设置中选择将提示入口放在桌面端或移动端位置；触发人物剧情前，需要满足相应的关系、地点与日程条件。

## 可选音频包

需要动态音乐与环境声时，从同一发布页下载 `deadwood-reblooms-audio-*.modpack`，与本体一起加载，再在模组设置中启用动态音乐。音乐与环境声可分别开关和调整音量。

音频包为可选内容。逐曲作者、来源与许可见[音频素材记录](audio-pack/audio/CREDITS.md)。

## 反馈与更新

- [Discord 讨论与反馈](https://discord.com/channels/1103864219620884560/1197809298902896731/threads/1553848327660114000)
- [反馈交流群：1087715891](https://qm.qq.com/q/B4p8vaj1yo)（maplebirchFrameworks）
- [问题反馈与建议](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/issues)
- [版本发布与更新记录](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases)

反馈问题时，请附上游戏、框架与模组的版本号、复现步骤，以及相关截图或报错日志，方便更快定位问题。

## 致谢

- [Vrelnir](https://vrelnir.blogspot.com/) 与原版游戏的贡献者。
- [Lyoko-Jeremie](https://github.com/Lyoko-Jeremie) 的 [SugarCube 2 ModLoader](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader)。
- 狐千月的[更长遭遇战](https://github.com/emicoto/DOLMods/)。
- Eudemonism00 的[社交栏头像](https://github.com/Eudemonism00/DOL-npcicon-mods/)与苯环的[更多恋人](https://github.com/Nephthelana/DoL-More-Love-Interests-Mod)。
- 零环零幻想的 [Dom 罗宾](https://github.com/ZeroRing233/Degrees-of-Lewdity-RobinMod)。
- 丧心的[模拟人生](https://github.com/MissedHeart/Degrees-of-Lewdity-DolSims)。
- 鲤鱼旗🎏的[鹰宝宝模组](https://github.com/koooooiCarp/DOL-BabyHawk-Mod)，以及行歌的润色。
- 查查查茶子的雷米恋爱模组，为果园模块的雷米关系与囚禁差分提供参考。
- [《默示录：归途之书》](https://github.com/MaplebirchLeaf/Revelation-The-Book-of-Return)的原有剧情与素材，罗宾神殿路线重制自作者旧版 Maplebirch 模组。
- 元夕提供的马转化贴图，以及 [DoL Xchange](https://gitgud.io/Akoz/dol-xchange/-/tree/697a8ad7b08bd2370acc401e788a8f5090215e00/img/sex/xray) 提供的第 6 档 X 光贴图。
- Kresiek The Furry、Augmentality（Brandon Morris）、AdoTheLimey、primbal、Breviceps、Joth、TinyWorlds、isaiah658、SketchMan3、rubberduck 等音频创作者。当前曲目与录音的完整署名见[音频素材记录](audio-pack/audio/CREDITS.md)。
- 所有提供建议、测试反馈和帮助的朋友。

## 相关链接

- [Degrees of Lewdity](https://gitgud.io/Vrelnir/degrees-of-lewdity)
- [秋枫白桦框架](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework)
- [原版汉化](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)
- [ModLoader 文档](https://modloader.pages.dev/)
