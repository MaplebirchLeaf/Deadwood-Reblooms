# Sound effect credits

本目录包含三类来源的素材：

- `cloth-*`、`leather`、`hit-*`、`gunshot-1`、`shotgun`：衣料、皮革、打击与枪械音，7 个，以 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。
- `sex-*`、`kiss-*`：亲密音效，55 个，来自 Breeze of Lewdity 的 Plap Pack。
- `audio/voice/*`：人声 27 段，其中 24 段循环、3 段单次播放，来自同一套 OpenNSFWSP 语音包。

文件名沿用本模组既有风格。替换文件时保留文件名即可沿用对应配置。

## Sources

### CC0 1.0

| Packaged files                              | Original release                                                         | License |
| ------------------------------------------- | ------------------------------------------------------------------------ | ------- |
| `cloth-1.ogg`, `cloth-2.ogg`, `leather.ogg` | [Source](https://kenney.nl/assets/rpg-audio)                             | CC0 1.0 |
| `hit-1.ogg`, `hit-2.ogg`                    | [Source](https://kenney.nl/assets/impact-sounds)                         | CC0 1.0 |
| `gunshot-1.ogg`, `shotgun.ogg`              | [Source](https://opengameart.org/content/the-free-firearm-sound-library) | CC0 1.0 |

### 亲密音效与人声

55 段音效和 27 段人声来自 [Breeze of Lewdity Default Packs · Plap Pack](https://gitgud.io/velvetvillainess/breeze-of-lewdity-default-packs/-/tree/ba5a6feb9061eaa4dfcaf2a91074c13f0134fffe/plap/sfx)。[逐项来源表](sfx-sources.csv)列出了原文件、已知署名和处理前后的文件校验值。

| 文件                                         | 上游署名                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------- |
| `sfx/sex-oral-*`                             | Mouth Swishes · EvilZorak                                              |
| `voice/fem-*`                                | OpenNSFW Voice Pack · @rain_va_ / @Misuzugon / @NariAudios（分组署名） |
| `voice/masc-moans-*`、`voice/masc-climax`    | OpenNSFW Voice Pack · @KGF_Kiko                                        |
| `voice/masc-panting-*`、`voice/andro-climax` | OpenNSFW Voice Pack · @lewddmon                                        |
| `voice/andro-moans-*`                        | OpenNSFW Voice Pack · @rain_va_                                        |

其余 47 段音效与 3 段 `voice/andro-panting-*` 已标明 Plap Pack 的对应文件，个人署名尚未确认。

[OpenNSFW Sound Pack](https://opennsfw.carrd.co/) · @OpenNSFWSP

[音效条款 / SFX terms](https://drive.google.com/file/d/1E-nuc4owkCMnvA9-cdWBnzPYVzvMBbux/view) · [人声条款 / Voice terms](https://drive.google.com/file/d/1fuaFwS0ckX9XKF86b1ZboDExeVXoULPw/view)

## Processing

### 原有 CC0 音效

- Native source sample rates are retained. Stereo recordings are downmixed to mono and encoded as OGG Vorbis at quality 0.25.
- Each effect receives a fixed gain toward a peak of -10 dBFS, with amplification limited to +18 dB. No dynamic compression or pitch shifting is used.
- Near-silent margins are trimmed with up to 15 ms of attack padding and 35 ms of tail padding. Clips have a 2 ms fade-in and 12 ms fade-out to avoid clicks.
- Individual gunshots are excerpted from the original recordings. `sfx-assets.json` records source details, exact excerpt ranges, source and output hashes, size and duration.

### 亲密音效

- 源文件为 44.1 kHz / 48 kHz / 96 kHz 单声道或立体声。统一重采样为 24 kHz 单声道，立体声下混，编码为 OGG Vorbis quality 0.25。
- 每个文件按自身峰值做固定增益，目标峰值 -10 dBFS，增益上限 ±18 dB。不做动态压缩或变调。
- 文件名与目录结构不沿用上游，改为本模组既有的单层 `audio/sfx/` 与 `audio/voice/` 布局。

### 人声循环

- 源文件为 44.1 kHz / 48 kHz 单声道或立体声。重采样为 24 kHz 单声道，编码为 OGG Vorbis quality 0.3。
- 人声作为独立循环层，由游戏内「人声」开关与音量滑条单独控制，与音乐、环境音、音效互不覆盖。
- 保留原始循环内容，不做截断或拼接。
