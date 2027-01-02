[中文](README.md) | [English](README.EN.md)

# 枯木逢春 · Deadwood Reblooms

[![Author](https://img.shields.io/badge/By-Vrelnir-purple)](https://vrelnir.blogspot.com/)
[![Game](https://img.shields.io/badge/Game-DoL-purple)](https://gitgud.io/Vrelnir/degrees-of-lewdity)
[![ModLoader](https://img.shields.io/badge/SC2-ModLoader-blue)](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader)
[![CHS](https://img.shields.io/badge/CHS-DOL--CHS-red)](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)
[![Release](https://img.shields.io/github/v/release/MaplebirchLeaf/Deadwood-Reblooms?label=release)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/MaplebirchLeaf/Deadwood-Reblooms/total?label=downloads)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases/latest)
[![Stars](https://img.shields.io/github/stars/MaplebirchLeaf/Deadwood-Reblooms?label=stars)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/stargazers)
[![Issues](https://img.shields.io/github/issues-raw/MaplebirchLeaf/Deadwood-Reblooms?label=issues)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/issues)

**枯木逢春**是基于[秋枫白桦框架](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework)开发的 _Degrees of Lewdity_ 中英文模组，扩展了原版的角色互动、日常生活、经营和探索。

> [!TIP]
> **4.0.2「血族传说」** 适用于 **DoL 0.5.14.x**，仅限成年人。初次使用请看[安装与依赖](#安装与依赖)。已发布版本见[发行页](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases)。

---

## 目录

- [基本介绍](#基本介绍)
- [安装与依赖](#安装与依赖)
  - [可选资源包](#可选资源包)
- [游戏指南与设置](#游戏指南与设置)
- [游戏预览](#游戏预览)
- [反馈与更新](#反馈与更新)
- [许可](#许可)
- [致谢](#致谢)
- [相关链接](#相关链接)

## 基本介绍

<p align="center">
  <a href="CHANGELOG.md"><img src="docs/releases/4.0.0.png" alt="血族传说 · 查看 4.0.2 更新日志" /></a>
</p>

各模块可以在游戏内单独开关。部分玩法需要同时开启相关模块，例如给罗宾的饮品店供货需要「田园纪事」和「恋人」。

- 恋人约会与同住、手机通讯、家教、历史展览和学生会。
- 果园、养蜂、商店供货、赌馆、银行、工厂和房产。
- 驾驶与货运、出海、神殿调查和鹰塔的小鹰成长。
- 血族、渡鸦、马和鲸等转化，恋人转化及天象事件。
- 饮食与休息、属性突破、战斗同伴和遭遇战时长设置。
- 侧边栏立绘、社交栏头像、战斗数值显示和作弊选项。

## 安装与依赖

1. 使用带有 **SugarCube 2 ModLoader** 的 DoL。从[发行页](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases)下载与你的游戏版本匹配的本体。
2. 在加载器里检查下表中的依赖，补齐缺少的项目。将框架排在枯木逢春之前。
3. 加载本体，再按需添加同一版本的可选包。若同时提供 `.modpack` 和 `.mod.zip`，每个包只装一份。

| 模组依赖                                                                                | 版本要求     |
| --------------------------------------------------------------------------------------- | ------------ |
| Degrees of Lewdity                                                                      | `>=0.5.14.0` |
| [秋枫白桦框架](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/releases) | `>=5.7.5`    |
| [BeautySelectorAddon](https://github.com/Lyoko-Jeremie/DoL_BeautySelectorAddonMod)      | `>=2.0.0`    |
| [ModdedClothesAddon](https://github.com/Lyoko-Jeremie/DoL_ModdedClothesAddon)           | `^1.1.0`     |
| [ReplacePatcher](https://github.com/Lyoko-Jeremie/Degrees-of-Lewdity_Mod_ReplacePatch)  | `>=1.0.0`    |

### 可选资源包

| 文件名前缀                      | 用途                                       |
| :------------------------------ | :----------------------------------------- |
| `deadwood-reblooms-mysterious-` | 配合 Mysterious 原图包使用                 |
| `deadwood-reblooms-fem-goose-`  | 配合 Fem Goose Compilation 原图包使用      |
| `deadwood-reblooms-audio-`      | 为动态音乐提供配乐、环境声、动作音效与人声 |

使用美化时，保留并启用原图包，再启用对应的适配包。枯木逢春会在美化选择器中按 **Mysterious 适配包 → Fem Goose 适配包 → 本体** 的顺序优先取图。

动态音乐默认关闭。装好音频包后，在模组设置中开启。四类声音可分别开关和调节音量。

## 游戏指南与设置

打开**模组设置 → 枯木逢春**，选好**侧边栏控件位置**，再从侧边栏打开**枯木逢春 → 模组介绍**。可以搜人名、地点或物品。右侧的勾选框用来开关模块，改完请**存档并重载游戏**。

**日志**记录约定和待办事项。**统计**里可以查看观测日历、属性突破和各项玩法的进度。

用 **CDNPC** 显示角色时，保留「NPC 立绘」模块，关闭框架的侧栏立绘即可。CDNPC 已保存的搭配优先，空缺的搭配随枯木逢春的场景换装。

## 游戏预览

[血族](#血族) · [天体异象](#天体异象) · [恋人、手机与校园](#恋人手机与校园) · [果园与饮品店](#果园与饮品店) · [航海与邮轮](#航海与邮轮) · [赌馆与金融](#赌馆与金融)

以下为英文版游戏实机截图。

### 血族

荒原的废堡里刻着失踪者的名字。血月之夜，学会嗅血的血族可以从地窖进入石厅，挑战德古拉。

![城堡地窖的血月选项](docs/previews/castle-cn.png)

<details>
<summary>伯爵挑战</summary>

![废堡石厅里的德古拉](docs/previews/count-cn.png)

</details>

### 天体异象

日蚀、流星雨、彩虹和极光都有对应的游戏横幅和事件。

![日蚀横幅](docs/previews/eclipse.png)

日蚀期间可以在公园遇到惠特尼，流星雨之夜可以约罗宾去海滩。

![日蚀期间的公园事件](docs/previews/fountain.png)

![罗宾的海滩观星事件](docs/previews/beach.png)

<details>
<summary>流星雨、彩虹与极光</summary>

![流星雨横幅](docs/previews/meteor-shower.png)

![彩虹横幅](docs/previews/rainbow.png)

![极光横幅](docs/previews/aurora.png)

</details>

<details>
<summary>渡鸦与鹰塔</summary>

渡鸦的送信事件从教堂墓地开始。

![教堂墓地的渡鸦](docs/previews/raven-letter.png)

长出翅膀后，可以在孤儿院阁楼梳理羽毛。

![阁楼里梳理羽毛](docs/previews/feathers.png)

鹰塔的日常事件包括小鹰试飞和冬夜观赏极光。

![小鹰第一次试飞](docs/previews/first-flight.png)

![鹰塔的冬夜极光](docs/previews/hawk-tower.png)

</details>

### 恋人、手机与校园

公园里新增了凯拉尔的写生事件。

![凯拉尔在公园写生](docs/previews/sketch.png)

和熟人交换号码后，短信和来电会随剧情进展变化。

<p align="center">
  <img src="docs/previews/sydney.png" alt="悉尼的短信" />
  <img src="docs/previews/robin.png" alt="罗宾的来电" />
  <img src="docs/previews/alex.png" alt="艾利克斯的来电" />
</p>

<details>
<summary>历史展览、神殿与同住</summary>

温特的历史展览课题包括查阅史料、实地调查和布展。

![和罗宾一起布展](docs/previews/exhibition.png)

神殿值勤时可以和悉尼一起打理花园。

![神殿花园里的悉尼](docs/previews/garden.png)

邀请恋人同住后，家里的争执也可能影响第二天在学校的相处。

</details>

### 果园与饮品店

在艾利克斯的农场开辟果圃后，可以种植和采摘水果。

![果圃的果树与采收工具](docs/previews/orchard.png)

罗宾在峭壁街的饮品店收购果园出产的水果。

![罗宾的饮品店](docs/previews/cliff-street.png)

<details>
<summary>养蜂与蜂蜜</summary>

采收的蜂蜜可以卖给海风咖啡馆，也可以用来酿蜂蜜酒。

![蜂箱和采蜜选项](docs/previews/honey.png)

</details>

### 航海与邮轮

在私人邮轮上选好航线后，可以和同行的客人一起出海钓鱼。

![驾驶台的航线和费用](docs/previews/sea-chart.png)

![雨后外湾的航行和钓鱼选项](docs/previews/outer-bay.png)

### 赌馆与金融

康努达塔斯街的赌馆有多种牌局，也可以向马洛学习发牌。

<p align="center">
  <img src="docs/previews/river.png" alt="德州扑克河牌圈" />
</p>

商业街的金融中心提供银行账户、自动扣租和购房办厂贷款。

## 反馈与更新

- [更新日志](CHANGELOG.md) · [旧版日志](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/tree/v3.1.7/.github/release-notes) · [历次发布](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases)
- [问题反馈与建议](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/issues)
- [Discord 讨论](https://discord.com/channels/1103864219620884560/1197809298902896731/threads/1553848327660114000) · [反馈交流群（1087715891）](https://qm.qq.com/q/B4p8vaj1yo)

反馈问题时，请附游戏、框架和模组的版本号、出问题前点过的选项和相关截图。遇到报错请附完整日志。

<details>
<summary>从源码构建</summary>

安装 [Bun](https://bun.sh/)，将[框架仓库](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework)放在同级目录 `../SCML-DOL-maplebirchFramework`。先在框架目录运行 `bun install --frozen-lockfile` 和 `bun run types`，生成枯木逢春所需的本地类型包。

在枯木逢春根目录运行以下命令。本体和可选包会生成到 `package/` 目录。

```sh
bun install --frozen-lockfile
bun run check
bun run build:all
```

</details>

## 许可

- 原创代码、类型声明、构建脚本和 Twee 执行逻辑采用 [MIT](LICENSE)。
- 原创美术、游戏文本、翻译和文档正文采用 [CC BY-NC-SA 4.0](LICENSE-CC-BY-NC-SA-4.0)。
- 第三方素材沿用各自的许可，详见[第三方声明](THIRD_PARTY_NOTICES)和[音频包许可](audio-pack/audio/LICENSE.txt)。

## 致谢

- [Vrelnir](https://vrelnir.blogspot.com/) 与原版游戏的贡献者。
- [Lyoko-Jeremie](https://github.com/Lyoko-Jeremie) 的 [SugarCube 2 ModLoader](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader)。
- 狐千月的[更长遭遇战](https://github.com/emicoto/DOLMods/)。
- Eudemonism00 的[社交栏头像](https://github.com/Eudemonism00/DOL-npcicon-mods/)与苯环的[更多恋人](https://github.com/Nephthelana/DoL-More-Love-Interests-Mod)。
- 零环零幻想的 [Dom 罗宾](https://github.com/ZeroRing233/Degrees-of-Lewdity-RobinMod)。
- 丧心的[模拟人生](https://github.com/MissedHeart/Degrees-of-Lewdity-DolSims)。
- 鲤鱼旗🎏的[鹰宝宝模组](https://github.com/koooooiCarp/DOL-BabyHawk-Mod)，以及行歌的润色。
- 查查查茶子的雷米恋爱模组，为农场相关的雷米剧情提供参考。
- [《默示录：归途之书》](https://github.com/MaplebirchLeaf/Revelation-The-Book-of-Return)的原有剧情与素材，罗宾神殿路线重制自作者旧版 Maplebirch 模组。
- 元夕参与了部分绘图。
- Kresiek The Furry、Augmentality（Brandon Morris）、AdoTheLimey、primbal、Breviceps、Joth、TinyWorlds、isaiah658、SketchMan3、rubberduck 等音频创作者。当前曲目与录音的完整署名见[音乐与环境音](audio-pack/audio/CREDITS.md)，另见[音效与人声](audio-pack/audio/SFX-CREDITS.md)。
- 所有提供建议、测试反馈和帮助的朋友。

## 相关链接

- [Degrees of Lewdity](https://gitgud.io/Vrelnir/degrees-of-lewdity)
- [秋枫白桦框架](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework)
- [原版汉化](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)
- [ModLoader 文档](https://modloader.pages.dev/)
