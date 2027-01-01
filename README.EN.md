[中文](README.md) | [English](README.EN.md)

# Deadwood Reblooms

[![Author](https://img.shields.io/badge/By-Vrelnir-purple)](https://vrelnir.blogspot.com/)
[![Game](https://img.shields.io/badge/Game-DoL-purple)](https://gitgud.io/Vrelnir/degrees-of-lewdity)
[![ModLoader](https://img.shields.io/badge/SC2-ModLoader-blue)](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader)
[![CHS](https://img.shields.io/badge/CHS-DOL--CHS-red)](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)
[![Release](https://img.shields.io/github/v/release/MaplebirchLeaf/Deadwood-Reblooms?label=release)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/MaplebirchLeaf/Deadwood-Reblooms/total?label=downloads)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases/latest)
[![Stars](https://img.shields.io/github/stars/MaplebirchLeaf/Deadwood-Reblooms?label=stars)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/stargazers)
[![Issues](https://img.shields.io/github/issues-raw/MaplebirchLeaf/Deadwood-Reblooms?label=issues)](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/issues)

**Deadwood Reblooms** is a Chinese and English mod for _Degrees of Lewdity_ built on the [Maplebirch Framework](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework). It expands character interactions, daily life, business and exploration.

> [!TIP]
> **Vampire Legends (4.0.1)** supports **DoL 0.5.14.x**. Adults only. See [Installation](#installation) to get started or [Releases](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases) for published builds.

---

## Contents

- [Overview](#overview)
- [Installation](#installation)
  - [Optional Packs](#optional-packs)
- [In-Game Guide and Settings](#in-game-guide-and-settings)
- [Gameplay Previews](#gameplay-previews)
- [Feedback and Updates](#feedback-and-updates)
- [License](#license)
- [Acknowledgements](#acknowledgements)
- [Links](#links)

## Overview

<p align="center">
  <a href="CHANGELOG.md"><img src="docs/releases/4.0.0.png" alt="Vampire Legends · 4.0.1 changelog" /></a>
</p>

Modules can be enabled individually in the game. Some activities use more than one module. Supplying Robin’s drinks shop requires both Countryside and Romance.

- Dates, shared homes, phone calls and messages, tutoring, the history exhibition and the student council.
- Orchards, beekeeping, shop deliveries, the casino, banking, factories and property.
- Driving, freight, sailing, temple investigations and raising a hawk chick.
- Vampire, raven, horse and whale transformations, partner transformations and celestial events.
- Hunger, thirst, rest, attribute breakthroughs, combat companions and encounter length.
- Sidebar portraits, Social tab portraits, combat statistics and cheat settings.

## Installation

1. Use a copy of DoL with **SugarCube 2 ModLoader**. Download the core package for your game version from [Releases](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases).
2. Check the dependencies below against the ones already in your loader. Install any that are missing and load the framework before Deadwood Reblooms.
3. Load the core package, then any optional packs from the same release. If a package comes in both `.modpack` and `.mod.zip` formats, choose one.

| Dependency                                                                                      | Version      |
| ----------------------------------------------------------------------------------------------- | ------------ |
| Degrees of Lewdity                                                                              | `>=0.5.14.0` |
| [Maplebirch Framework](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/releases) | `>=5.7.5`    |
| [BeautySelectorAddon](https://github.com/Lyoko-Jeremie/DoL_BeautySelectorAddonMod)              | `>=2.0.0`    |
| [ModdedClothesAddon](https://github.com/Lyoko-Jeremie/DoL_ModdedClothesAddon)                   | `^1.1.0`     |
| [ReplacePatcher](https://github.com/Lyoko-Jeremie/Degrees-of-Lewdity_Mod_ReplacePatch)          | `>=1.0.0`    |

### Optional Packs

| Filename prefix                 | Purpose                                                     |
| :------------------------------ | :---------------------------------------------------------- |
| `deadwood-reblooms-mysterious-` | Artwork for use with Mysterious                             |
| `deadwood-reblooms-fem-goose-`  | Artwork for use with Fem Goose Compilation                  |
| `deadwood-reblooms-audio-`      | Music, ambience, sound effects and voices for Dynamic Music |

Keep the original image pack enabled in Beauty Selector and enable the matching patch. Among the Deadwood packs, the **Mysterious patch** takes priority over the **Fem Goose patch**, followed by the **core pack**.

Dynamic Music is off by default. After installing the audio pack, turn it on in Mod Settings. Each of the four channels has its own switch and volume control.

## In-Game Guide and Settings

Pick a position under **Mod Settings → Deadwood Reblooms → Sidebar controls**. Open **Deadwood Reblooms → Mod Introduction** from the sidebar. Search for a person, place or item, or use the checkboxes on the right to toggle modules. **Save and reload the game** after changing them.

The **Journal** lists appointments and unfinished tasks. **Statistics** shows the Sky calendar, Attribute breakthroughs and progress in individual activities.

To use **CDNPC** for portraits, keep the **NPC portraits** module enabled and turn off the framework's sidebar portraits. CDNPC keeps its saved outfits. For outfits it hasn't saved, Deadwood Reblooms supplies the clothes for the current scene.

## Gameplay Previews

[Vampires](#vampires) · [Celestial Anomalies](#celestial-anomalies) · [Partners, Phone and School](#partners-phone-and-school) · [The Orchard and the Drinks Shop](#the-orchard-and-the-drinks-shop) · [Sailing and the Liner](#sailing-and-the-liner) · [Casino and Finance](#casino-and-finance)

Screenshots from the English game.

### Vampires

The names of the missing are carved into the ruins on the moor. On a blood moon, vampires with Scent of Blood can enter the hall from the cellar and challenge Dracula.

![Blood moon options in the castle cellar](docs/previews/castle.png)

<details>
<summary>Challenge Dracula</summary>

![Dracula in the ruined hall](docs/previews/count.png)

</details>

### Celestial Anomalies

Solar eclipses, meteor showers, rainbows and auroras each have a title banner and in-game events.

![Solar eclipse banner](docs/previews/eclipse.png)

Meet Whitney in the park during an eclipse or watch a meteor shower with Robin on the beach.

![Park encounter during a solar eclipse](docs/previews/fountain.png)

![Stargazing with Robin on the beach](docs/previews/beach.png)

<details>
<summary>Meteor Shower, Rainbow and Aurora</summary>

![Meteor shower banner](docs/previews/meteor-shower.png)

![Rainbow banner](docs/previews/rainbow.png)

![Aurora banner](docs/previews/aurora.png)

</details>

<details>
<summary>Ravens and the Hawk Tower</summary>

The raven’s letter starts a new event in the churchyard.

![Raven in the churchyard](docs/previews/raven-letter.png)

Characters with wings can preen in the orphanage loft.

![Preening in the loft](docs/previews/feathers.png)

Events at the Hawk Tower include the chick’s first flight and winter auroras.

![The chick’s first flight](docs/previews/first-flight.png)

![Winter aurora at the Hawk Tower](docs/previews/hawk-tower.png)

</details>

### Partners, Phone and School

Kylar has a new sketching event in the park.

![Kylar sketching in the park](docs/previews/sketch.png)

After exchanging numbers, the messages and calls you receive depend on events in the game.

<p align="center">
  <img src="docs/previews/sydney.png" alt="Text from Sydney" />
  <img src="docs/previews/robin.png" alt="Call from Robin" />
  <img src="docs/previews/alex.png" alt="Call from Alex" />
</p>

<details>
<summary>Exhibition, Temple and Living Together</summary>

Winter’s history project covers archival research, fieldwork and setting up the exhibition.

![Setting up the exhibition with Robin](docs/previews/exhibition.png)

Temple duties include tending the garden with Sydney.

![Sydney in the temple garden](docs/previews/garden.png)

Disagreements between partners who live together can affect their interactions at school the next day.

</details>

### The Orchard and the Drinks Shop

Grow and harvest fruit in the orchard at Alex’s farm.

![Fruit trees and harvesting tools in the orchard](docs/previews/orchard.png)

Robin’s drinks shop on Cliff Street buys fruit from the orchard.

![Robin’s drinks shop](docs/previews/cliff-street.png)

<details>
<summary>Beekeeping and Honey</summary>

Honey from the hives can be sold to the Ocean Breeze Café or used to brew mead.

![Beehives and honey harvest options](docs/previews/honey.png)

</details>

### Sailing and the Liner

Choose a route on the private liner and take guests out fishing.

![Routes and fares on the bridge](docs/previews/sea-chart.png)

![Sailing and fishing in the outer bay after rain](docs/previews/outer-bay.png)

### Casino and Finance

The casino on Connudatus Street offers several card games and dealing lessons with Marlow.

<p align="center">
  <img src="docs/previews/river.png" alt="Texas hold’em on the river" />
</p>

The financial centre on High Street offers bank accounts, automatic rent payments and loans for homes and factories.

## Feedback and Updates

- [Changelog](CHANGELOG.md) · [Past release notes](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/tree/v3.1.7/.github/release-notes) · [Releases](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/releases)
- [Issues and suggestions](https://github.com/MaplebirchLeaf/Deadwood-Reblooms/issues)
- [Discord discussion](https://discord.com/channels/675158131688603721/1553846429884350617)

When reporting a bug, include the game, framework and mod versions, the choices that led to the problem and any relevant screenshots. If you saw an error, please include the full log.

<details>
<summary>Building from source</summary>

Install [Bun](https://bun.sh/) and clone the [framework](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework) into `../SCML-DOL-maplebirchFramework`. Run `bun install --frozen-lockfile` and `bun run types` there first. The mod links to the type package in the framework’s `dist/` directory.

From the Deadwood Reblooms root, run the following commands. The core and optional packs will be written to `package/`.

```sh
bun install --frozen-lockfile
bun run check
bun run build:all
```

</details>

## License

- Original code, type declarations, build scripts and executable Twee markup use the [MIT License](LICENSE).
- Original artwork, in-game text, translations and documentation prose use [CC BY-NC-SA 4.0](LICENSE-CC-BY-NC-SA-4.0).
- Third-party material retains its own terms. See the [third-party notices](THIRD_PARTY_NOTICES) and [audio pack licence](audio-pack/audio/LICENSE.txt).

## Acknowledgements

- [Vrelnir](https://vrelnir.blogspot.com/) and the vanilla game's contributors.
- [Lyoko-Jeremie](https://github.com/Lyoko-Jeremie) for [SugarCube 2 ModLoader](https://github.com/Lyoko-Jeremie/sugarcube-2-ModLoader).
- 狐千月 for [Longer Encounters](https://github.com/emicoto/DOLMods/).
- Eudemonism00 for [social sidebar portraits](https://github.com/Eudemonism00/DOL-npcicon-mods/) and 苯环 for [More Love Interests](https://github.com/Nephthelana/DoL-More-Love-Interests-Mod).
- 零环零幻想 for [Dom Robin](https://github.com/ZeroRing233/Degrees-of-Lewdity-RobinMod).
- 丧心 for [DoLSims](https://github.com/MissedHeart/Degrees-of-Lewdity-DolSims).
- 鲤鱼旗🎏 for [BabyHawk](https://github.com/koooooiCarp/DOL-BabyHawk-Mod), with text polish by 行歌.
- 查查查茶子 for Remy Love Mod, a reference for Remy’s scenes on the farm.
- The original stories and assets from [Revelation: The Book of Return](https://github.com/MaplebirchLeaf/Revelation-The-Book-of-Return), including Robin’s temple route rebuilt from the author’s earlier Maplebirch mod.
- 元夕 for additional artwork.
- Audio creators including Kresiek The Furry, Augmentality (Brandon Morris), AdoTheLimey, primbal, Breviceps, Joth, TinyWorlds, isaiah658, SketchMan3, and rubberduck. See the credits for [music and ambience](audio-pack/audio/CREDITS.md) and [sound effects and voices](audio-pack/audio/SFX-CREDITS.md).
- Everyone who shared ideas, testing feedback, and other help.

## Links

- [Degrees of Lewdity](https://gitgud.io/Vrelnir/degrees-of-lewdity)
- [Maplebirch Framework](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework)
- [Chinese localization](https://github.com/Eltirosto/Degrees-of-Lewdity-Chinese-Localization)
- [ModLoader documentation](https://modloader.pages.dev/)
