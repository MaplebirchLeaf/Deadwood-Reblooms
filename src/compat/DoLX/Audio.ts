export default class Audio {
  public static register(core: typeof maplebirch): void {
    const music = core.get('DynamicMusic')!;
    const host = window as Window & { PocketMusic?: { active: boolean } };
    music.externalMusic = () => !!host.PocketMusic?.active || V.passage === 'Home Console Rhythm';

    // 口袋播放器在当前页启停，开始时执行 bgm stop，结束时重新执行 update-audio。
    let pocket = false;
    const syncPocket = () => {
      const playing = !!host.PocketMusic?.active;
      if (playing === pocket) return;
      pocket = playing;
      music.refresh();
    };
    core.tool.macro.before('update-audio', syncPocket);
    core.tool.macro.before('bgm', syncPocket);

    // 保留 DoLX 的停止和释放流程。仅拦截已经由枯木逢春接管的声部。
    const layers = { bgm: 'music', 'bgm-intermission': 'music', bgs: 'effects', bgv: 'voice', 'ejaculation-sound': 'effects' } as const;
    for (const [widget, layer] of Object.entries(layers)) {
      core.tool.wrap(widget, function (next) {
        if (this.args[0] === 'stop' || !music.active(layer)) return next();
      });
    }
    core.tool.wrap('voiceover', function (next) {
      if (this.args[1] !== undefined || !music.active('voice')) return next();
    });

    let previous = '';
    core.on(':onLoad', () => {
      previous = '';
    });
    music.onMixChange = () => {
      const stops = [music.active('music') && '<<bgm "stop">>', music.active('effects') && '<<bgs "stop">>', music.active('voice') && '<<bgv-halt-current>>'].filter(Boolean).join('');
      const mix = stops + (music.active('weather') ? 'weather' : '');
      if (previous === mix) return;
      previous = mix;
      if (V.options?.audio === 1) core.SugarCube.Wikifier.wikifyEval(stops + '<<update-audio>>');
    };

    if (!music.installed) return;
    // 天气监听也会在页面内直接调用闭包中的 update。保留消费、服药等独立音效。
    core.once(':addon:patched', () => {
      const loader = core.host.modLoader;
      const weather = 'maplebirch.get("DynamicMusic").active("weather")';
      loader.defineTwineAsset(
        'script',
        'game/base-system/DoLXAddition/misc/audio-ambience.js',
        source =>
          loader.replace(
            source,
            [
              [/if \(enabled\) \{(?=\s*const folder = Weather\.precipitation)/, 'if (enabled && !' + weather + ') {'],
              [/if \(!enabled \|\| !Weather\.enableLightning\)/, 'if (!enabled || ' + weather + ' || !Weather.enableLightning)'],
              [/function lightning\(renderer\) \{/, '$&\nif (' + weather + ') return;']
            ],
            'Deadwood Reblooms DoLX weather audio'
          ),
        'patch'
      );
    });
  }
}
