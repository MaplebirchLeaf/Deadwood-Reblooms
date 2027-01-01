# Deadwood Reblooms Audio Pack

The pack contains 45 music tracks, 19 independent ambience loops, 24 voice loops and 3 one-shot voice clips. Music, ambience and voice are selected and played separately. The four synthesized loops below are original to this pack. Third-party music and ambience recordings use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) except kurt's `ambience/stream.ogg`, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Voice and intimate effects are credited separately in [SFX-CREDITS.md](SFX-CREDITS.md).

Sources were checked on their original release pages. The 17 Free Music Archive tracks use loop regions with short crossfades. The casino, factory and hospital tracks have revised loop points. Urgent starts on the beat and loops with a 100 ms crossfade. It and four other tracks use 2 ms edge fades to soften clicks. See assets.json for the timing and gain of each edit. Static gain adjustment keeps music near -20 LUFS and ambience near -29 LUFS where source peaks permit; it does not dynamically pump the volume. Music uses 44.1 kHz stereo OGG Vorbis, ambience 24 kHz mono.

The added moor wind and stream target -33 dBFS RMS with fixed gain. Dripping water preserves its quiet gaps and limits peaks instead of amplifying the silence. Indoor rain and thunder derive from the existing weather loops with a 900 Hz low-pass and -5.19 dB attenuation. Per-file processing and source hashes are recorded in assets.json.

Short effect credits and processing details are listed separately in [SFX-CREDITS.md](SFX-CREDITS.md).

## Original ambience

`ambience/card-table.ogg`, `ambience/scriptorium.ogg`, `ambience/manor-clock.ogg`, `ambience/cabin-water.ogg` — Deadwood Reblooms, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Each is a 48-second mono loop synthesized without external samples.

## Original music

Four instrumental cues were generated for Deadwood Reblooms with OpenAI Sound, edited for looping and level matched. They are separate from the third-party CC0 catalogue below.

| File               | Track             | Loop        |
| ------------------ | ----------------- | ----------- |
| `music/combat.ogg` | Back to the Wall  | 00:01:00.00 |
| `music/waltz.ogg`  | A Turn at Sea     | 00:00:48.00 |
| `music/roost.ogg`  | Above the Cliffs  | 00:01:00.00 |
| `music/hymn.ogg`   | The Sunday Office | 00:00:51.65 |

## Third-party music

| File                         | Original piece              | Creator           | Source                                                                                                                                           | Length      |
| ---------------------------- | --------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| `music/town-day.ogg`         | Home Town                   | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-2-towns)                                                                               | 00:01:30.00 |
| `music/town-night.ogg`       | Where Time Stands Still     | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-2-towns)                                                                               | 00:01:15.51 |
| `music/school.ogg`           | Childhood Friends           | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-4-calm)                                                                                | 00:01:42.86 |
| `music/home.ogg`             | A Place I Call Home         | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-4-calm)                                                                                | 00:00:46.45 |
| `music/forest.ogg`           | Peaceful Days               | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-4-calm)                                                                                | 00:01:04.00 |
| `music/beach.ogg`            | Sand Castles                | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-4-calm)                                                                                | 00:01:11.11 |
| `music/jazz.ogg`             | Jazz Improvisation (Looped) | Alex McCulloch    | [Original page](https://opengameart.org/content/jazz-improvisation-looped)                                                                       | 00:01:04.00 |
| `music/shop.ogg`             | Buy Something!              | Cleyton Kauffman  | [Original page](https://opengameart.org/content/shop-theme)                                                                                      | 00:01:28.00 |
| `music/industry.ogg`         | Searching                   | yd                | [Original page](https://opengameart.org/content/searching)                                                                                       | 00:01:32.50 |
| `music/hospital.ogg`         | Sector                      | SRG774            | [Original page](https://opengameart.org/content/dark-sci-fi-audio-pack)                                                                          | 00:00:38.62 |
| `music/pursuit.ogg`          | Urgent                      | SRG774            | [Original page](https://opengameart.org/content/dark-sci-fi-audio-pack)                                                                          | 00:00:55.11 |
| `music/temple.ogg`           | First Light Particles       | Yoiyami           | [Original page](https://opengameart.org/content/first-light-particles-%E2%80%93-cc0-atmospheric-pianoambient-track)                              | 00:02:09.72 |
| `music/uncanny.ogg`          | Kokopelli's Graveyard       | Cleyton Kauffman  | [Original page](https://opengameart.org/content/kokopellis-graveyard-theme)                                                                      | 00:01:26.39 |
| `music/solar-eclipse.ogg`    | Unsolved Investigation      | isaiah658         | [Original page](https://opengameart.org/content/unsolved-investigation)                                                                          | 00:00:48.00 |
| `music/meteor-shower.ogg`    | Next to You                 | Joth              | [Original page](https://opengameart.org/content/next-to-you)                                                                                     | 00:01:23.54 |
| `music/blood-moon.ogg`       | Grief and Anger             | TinyWorlds        | [Original page](https://opengameart.org/content/grief-and-anger)                                                                                 | 00:01:42.40 |
| `music/ship.ogg`             | A sailor's chant            | Thimras           | [Original page](https://opengameart.org/content/a-sailors-chant)                                                                                 | 00:01:08.09 |
| `music/ship-threat.ogg`      | Enemy Ship Approaching      | yd                | [Original page](https://opengameart.org/content/enemy-ship-approaching)                                                                          | 00:00:41.61 |
| `music/forest-night.ogg`     | Sirens in Darkness          | The Cynic Project | [Original page](https://opengameart.org/content/sirens-in-darkness)                                                                              | 00:03:47.88 |
| `music/romance.ogg`          | Starfield Romance           | Yoiyami           | [Original page](https://opengameart.org/content/starfield-romance-%E2%80%93-cc0-ambient-emotional-space-theme-yoiyami-blue-series-%E2%80%93-no3) | 00:03:36.96 |
| `music/race.ogg`             | Hot Roadway                 | MintoDog          | [Original page](https://opengameart.org/content/hot-roadway)                                                                                     | 00:02:00.00 |
| `music/home-night.ogg`       | Innocence                   | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-4-calm)                                                                                | 00:01:11.11 |
| `music/cavern.ogg`           | Catacombs                   | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-3-evil)                                                                                | 00:01:20.96 |
| `music/temple-field.ogg`     | Whispers From Beyond        | Juhani Junkala    | [Original page](https://opengameart.org/content/jrpg-pack-3-evil)                                                                                | 00:01:21.13 |
| `music/smuggler-pub.ogg`     | 2 (jazz)                    | HoliznaCC0        | [Original page](https://freemusicarchive.org/music/holiznacc0/busted-guitar-jazz/2-jazz/)                                                        | 00:02:15.53 |
| `music/finance.ogg`          | Into the Cloud              | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/machine-learning/into-the-cloud/)                                               | 00:01:17.18 |
| `music/skyscraper.ogg`       | A Secret Comes Out          | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/softly-boldly-with-a-piano/a-secret-comes-out/)                                 | 00:01:06.46 |
| `music/police.ogg`           | Jazzy Detective             | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/Royalty-Free_Soundtrack_Music_Album_Two/jazzy-detective/)                       | 00:01:04.00 |
| `music/coldmoon-harbour.ogg` | Endless Seascape            | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/underwater-wonders/endless-seascape/)                                           | 00:03:25.90 |
| `music/ghost-ship.ogg`       | Living Shipwreck            | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/underwater-wonders/living-shipwreck/)                                           | 00:02:44.24 |
| `music/private-liner.ogg`    | Panama Lounge               | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/hot-equatorial-night/panama-lounge/)                                            | 00:01:09.68 |
| `music/kylar-manor.ogg`      | Floor 1                     | HoliznaCC0        | [Original page](https://freemusicarchive.org/music/holiznacc0/gamer-soundtrack-haunted-mansion/floor-1/)                                         | 00:01:55.81 |
| `music/sirris-estate.ogg`    | Drifting Piano              | HoliznaCC0        | [Original page](https://freemusicarchive.org/music/holiznacc0/background-music/drifting-piano/)                                                  | 00:01:16.80 |
| `music/orchard.ogg`          | Old Road To Town            | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/audio-drama-soundtracks-album-four/old-road-to-town-1/)                         | 00:02:17.14 |
| `music/tower.ogg`            | Kodama                      | HoliznaCC0        | [Original page](https://freemusicarchive.org/music/holiznacc0/nature-spirit/kodama/)                                                             | 00:01:37.11 |
| `music/dungeon.ogg`          | Dungeon Of Fear             | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/audio-drama-soundtracks-album-four/dungeon-of-fear-1/)                          | 00:01:12.53 |
| `music/prison.ogg`           | Cabin Fever                 | HoliznaCC0        | [Original page](https://freemusicarchive.org/music/holiznacc0/background-music/cabin-fever/)                                                     | 00:02:06.00 |
| `music/street.ogg`           | Currents We Used to Know    | HoliznaCC0        | [Original page](https://freemusicarchive.org/music/holiznacc0/ocean-memory-lo-fi-chill/currents-we-used-to-know/)                                | 00:01:55.66 |
| `music/woodland.ogg`         | Quiet Village 3             | HoliznaCC0        | [Original page](https://freemusicarchive.org/music/holiznacc0/gamer-soundtrack-quiet-towns/quiet-village-3/)                                     | 00:02:22.22 |
| `music/heist.ogg`            | Hong Kong Noir              | John Bartmann     | [Original page](https://freemusicarchive.org/music/John_Bartmann/Royalty-Free_Soundtrack_Music_Album_Two/hong-kong-noir/)                        | 00:01:20.00 |
| `music/harvest-pub.ogg`      | Quiet Village 2             | HoliznaCC0        | [Original page](https://freemusicarchive.org/music/holiznacc0/gamer-soundtrack-quiet-towns/quiet-village-2/)                                     | 00:02:56.84 |

## Ambience

| File                               | Recording                   | Creator                        | Source                                                                           | Length      |
| ---------------------------------- | --------------------------- | ------------------------------ | -------------------------------------------------------------------------------- | ----------- |
| `ambience/day.ogg`                 | Morning birds               | Kresiek The Furry              | [Original page](https://opengameart.org/content/amb-morning-sounds-perfect-loop) | 00:00:38.00 |
| `ambience/night.ogg`               | Cricket ambience            | Augmentality (Brandon Morris)  | [Original page](https://opengameart.org/content/random-sounds-samples)           | 00:00:08.00 |
| `ambience/rain.ogg`                | Rain loop                   | Kresiek The Furry              | [Original page](https://opengameart.org/content/amb-rain-loop-1)                 | 00:00:38.00 |
| `ambience/thunderstorm.ogg`        | Rain and thunder            | Kresiek The Furry / rubberduck | [Original page](https://opengameart.org/content/100-cc0-sfx-2)                   | 00:00:38.00 |
| `ambience/wind.ogg`                | Wind whoosh loop            | SketchMan3                     | [Original page](https://opengameart.org/content/wind-whoosh-loop)                | 00:00:05.96 |
| `ambience/sea.ogg`                 | Beach Ocean Waves           | jasinski                       | [Original page](https://opengameart.org/content/beach-ocean-waves)               | 00:00:11.06 |
| `ambience/machinery.ogg`           | Steamboat Engine Sound      | Spring Spring                  | [Original page](https://opengameart.org/content/steamboat-engine-sound)          | 00:00:07.14 |
| `ambience/underground.ogg`         | Loopable Dungeon Ambience   | JaggedStone                    | [Original page](https://opengameart.org/content/loopable-dungeon-ambience)       | 00:01:34.31 |
| `ambience/fireplace.ogg`           | Fireplace Sound loop        | PagDev                         | [Original page](https://opengameart.org/content/fireplace-sound-loop)            | 00:00:29.26 |
| `ambience/traffic.ogg`             | High traffic road sounds    | IgnasD                         | [Original page](https://opengameart.org/content/high-traffic-road-sounds)        | 00:00:59.29 |
| `ambience/moor-wind.ogg`           | Wind 1                      | Luke.RUSTLTD                   | [Original page](https://opengameart.org/content/wind1)                           | 00:00:59.00 |
| `ambience/stream.ogg`              | Stream 1                    | kurt                           | [Original page](https://opengameart.org/content/stream-sounds)                   | 00:00:31.40 |
| `ambience/dripping.ogg`            | Dripping water loop         | Independent.nu / qubodup       | [Original page](https://opengameart.org/content/dripping-water-loop)             | 00:00:20.06 |
| `ambience/rain-indoor.ogg`         | Rain, indoor perspective    | Kresiek The Furry              | [Original page](https://opengameart.org/content/amb-rain-loop-1)                 | 00:00:38.00 |
| `ambience/thunderstorm-indoor.ogg` | Thunder, indoor perspective | Kresiek The Furry / rubberduck | [Original page](https://opengameart.org/content/100-cc0-sfx-2)                   | 00:00:38.00 |

The thunderstorm recording combines Kresiek The Furry's [rain loop](https://opengameart.org/content/amb-rain-loop-1) with quiet thunder strikes from rubberduck's 100 CC0 SFX #2. The sea loop joins four jasinski wave recordings with short overlaps. Morning and cricket loops retain the existing field-recording edits.

`ambience/stream.ogg` is adapted from **Stream Sounds — stream1.ogg, by kurt**, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Changes: mono downmix, 24 kHz resampling, fixed gain, 0.5-second loop crossfade and OGG Vorbis re-encoding. No endorsement by the creator is implied.

assets.json records the actual file size, duration, processing and SHA-256 of every packaged audio file.

## Selection references

[Breeze of Lewdity](https://gitgud.io/velvetvillainess/breeze-of-lewdity) informed the separation of music and ambience. [Eternum's music update](https://caribdis.itch.io/eternum/devlog/885311/important-update-changes-to-the-games-music) informed the care taken with source licensing. The pack uses the credited original releases above; neither game's audio archive is included.

All contributors remain credited. The stream credit and licence link must be retained when redistributing that recording or an adaptation.

The added music uses fixed loudness gain to match the existing tracks. Original loops are retained where supplied. `forest-night.ogg` and `romance.ogg` use a two-second circular crossfade; `ship-threat.ogg` uses a 0.05-second crossfade. All music is encoded as 44.1 kHz stereo OGG Vorbis.

`Sirens in Darkness` is by The Cynic Project / [cynicmusic.com](https://cynicmusic.com/) / [pixelsphere.org](http://pixelsphere.org/).
