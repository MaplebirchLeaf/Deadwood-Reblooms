export const stateModules = [
  'DeadwoodReblooms',
  'MoreLoveInterestsAndNPCAvatars',
  'CelestialAnomalies',
  'Breakthroughs',
  'Finance',
  'LifeSimulation',
  'Romance',
  'Temple',
  'MoreTransformations',
  'Countryside',
  'Equipment',
  'BirdTower',
  'Transport',
  'StreetLife',
  'Resolve'
] as const;

// 原版和 DoLX 共用的读档流程。回退、前进只恢复该页的快照，不会再次触发 onLoad。
export default class Base {
  public static register(core: typeof maplebirch): void {
    // 历史页可能来自某个模块尚未启用的时候。只检查实际注册存档数据的模块。
    const enabled = stateModules.filter(name => core.get(name));
    core.on(':historyupdate', () => {
      if (!core.SugarCube.Engine.isIdle() || window.onLoadUpdateCheck || !V.saveVersions) return;
      if (!core.get('Breakthroughs')) Base.restoreSizeLimits(V);
      // 回退到开关不同的历史页时，按本次加载的名单恢复人物和转化部位。
      const rosterChanged = V.NPCName && (V.NPCName.length !== setup.NPCNameList.length || V.NPCName.some((npc, index) => npc.nam !== setup.NPCNameList[index]));
      if (rosterChanged) core.npc.loadInit();
      if (V.transformationParts) core.char.loadInit();
      // 只让缺项的旧快照走原有版本检查。框架分别在 backComp 和 xchange-loadinit 后初始化启用的模块。
      if (
        rosterChanged ||
        enabled.some(name => !V[name]) ||
        (core.get('MoreTransformations') && !V.MoreTransformations?.vampire) ||
        (core.get('Temple') && (!V.Temple?.captivity || !Array.isArray(V.Temple.duties?.archive))) ||
        (core.get('BirdTower') && V.childRecords?.some(child => child.species === 'hawk' && 'deadwood_reblooms' in child)) ||
        (core.get('LifeSimulation') && V.daily?.school?.deadwood_reblooms) ||
        (core.get('Transport') && !V.Transport?.taxi) ||
        (core.get('StreetLife') && !V.StreetLife?.races) ||
        Base.missingFood()
      ) {
        Object.assign(window, { versionUpdateCheck: true });
      }
    });
    // 森林商店会用存档里的解锁记录查本次加载的目录。缺少套装时保留记录，不生成空提示。
    core.tool.macro.wrap('specialClothesHint', function (next) {
      const entry = setup.specialClothes.find((item: { name: string }) => item.name === this.args[0]);
      if (entry?.sets?.every((set: string) => setup.specialClothesSets[set])) return next();
    });
    // 部分汉化包在悉尼首次弥撒时仍调用旧称谓宏。
    core.tool.macro.before('sydneyMass', () => {
      const { Macro } = core.SugarCube;
      if (core.Language === 'CN' && !Macro.has('temple_rank') && Macro.has('temple_title')) Macro.add('temple_rank', 'temple_title');
    });
    core.on(':variable', source => {
      if (source !== 'backComp') return;
      if (!core.get('Breakthroughs')) Base.restoreSizeLimits(V);
      // 原版食材版本号相同时会跳过更新，日志却会遍历整个目录。
      if (Base.missingFood()) core.SugarCube.Wikifier.wikifyEval('<<capture _i>><<updateFoodstuff>><</capture>>');
    });

    // 0.5.14.8 的判定多了一项，保留原判定及其对应的结束标签。
    const rules = core.tool.zone.locationPassage['Pussy Inspection Flaunt'];
    const desk = rules?.find(rule => rule.applybefore?.includes('inspection-posture "desk"'));
    if (desk) desk.srcmatch = /<<if \$worn\.under_lower\.(?:name is "naked"|type\.includes\("naked"\))(?: or playerHasStrapon\(\))?>>/;

    core.once(':addon:patched', () => Base.weather(core));
  }

  // 关闭属性突破后，原版滑块无法载入旧档和历史页中的第七档。
  public static restoreSizeLimits(vars: typeof V): void {
    if (!vars.Breakthroughs) return;
    if (vars.penissizemin === 7) vars.penissizemin = 6;
    if (vars.penissizemax === 7) vars.penissizemax = 6;
    if (vars.player.penissize === 7) vars.player.penissize = 6;
    if (vars.sexRitual?.penissize === 7) vars.sexRitual.penissize = 6;
  }

  private static missingFood(): boolean {
    return V.foodstuff && Object.keys(setup.foodstuff).some(key => V.foodstuff[key] === undefined);
  }

  private static weather(core: typeof maplebirch): void {
    const loader = core.host.modLoader;
    const path = 'game/03-JavaScript/weather/03-canvas/';
    // 切换地点时上一批图片可能还没读完。不能把下一次刷新和已完成的任务一起清掉。
    loader.defineTwineAsset(
      'script',
      path + '01-src/01-observables.js',
      source =>
        loader.replace(
          source,
          [[/this\.updates\.clear\(\);(?=\s*this\.scheduled = false;)/, 'this.updates.delete("all"); if (this.updates.size) return this.executeUpdates();']],
          'Deadwood Reblooms Weather updates'
        ),
      'patch'
    );
    // 每批图片只属于发起请求的地点。过期的回调不能往新图层追加动画，也不能去新目录重试旧图。
    loader.defineTwineAsset(
      'script',
      path + '02-lib/00-effects/effects-location.js',
      source => {
        const changes: [RegExp, string][] = [
          [/this\.reflectionCanvas\.reset\(\);/, 'if (!this.reflectionCanvas) return; $&'],
          [
            /const loadImage = async \(key, obj\) => \{/,
            'const location = this.location; const animations = this.animations = new Map();\nconst stale = () => location !== this.location || this.animations !== animations;\n$&\nif (stale()) return;'
          ],
          [/this\.animations = new Map\(\);\s*if \(this\.location\?\.\[this\.key\] === undefined\) return;/, 'if (location?.[this.key] === undefined) return;'],
          [/const handleLoadedImage = image => \{/, '$&\nif (stale()) return resolve();'],
          [/if \(this\.fullPath !== basePath\) \{[\s\S]*?return;\s*\}(?=\s*Errors\.report\("Warning: Missing location image: )/, 'if (stale()) return resolve();']
        ];
        // 这些替换共用同一个请求标识，新版源码变化时不能只应用其中一半。
        const valid = changes.every(([pattern]) => pattern.test(source));
        const patched = loader.replace(source, changes, 'Deadwood Reblooms Location images');
        return valid ? patched : source;
      },
      'patch'
    );
  }
}
