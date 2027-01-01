interface Rule {
  fileName: string;
  from: string;
  to: string;
}

// ReplacePatcher 在 afterPatchModToGame 才读取本模组的规则。提前将原版锚点换成 DoLX 同一结算点。
export default class Replace {
  public static register(core: typeof maplebirch, files: ReturnType<typeof core.host.modLoader.modSC2DataManager.getSC2DataInfoAfterPatch>['scriptFileItems']): void {
    const mod = core.modUtils.getMod('deadwood-reblooms');
    if (!mod) return;
    const params = core.modUtils.getAddonParamsFromModInfo(mod, 'ReplacePatcher', 'ReplacePatcherAddon') as { js: Rule[] } | undefined;
    if (!params?.js) return;
    const rules = params.js;

    // 未知版本或多个候选都交回原补丁报错，不能随意选中第一处。
    const adapt = (fileName: string, original: string, target: string | RegExp, change?: (match: string, rule: Rule) => string) => {
      const rule = rules.find(item => item.fileName === fileName && item.from === original);
      if (!rule) return;
      const source = files.getByNameWithOrWithoutPath(fileName)?.content;
      if (!source || source.includes(original)) return;
      const matches = typeof target === 'string' ? [target] : source.match(target);
      if (matches?.length !== 1) return;
      const [match] = matches;
      if (!source.includes(match) || source.indexOf(match) !== source.lastIndexOf(match)) return;
      if (!change) {
        rules.splice(rules.indexOf(rule), 1);
        return;
      }
      rule.to = change(match, rule);
      rule.from = match;
    };

    // 有效值修正仍由原版规则提供。保留 DoLX 最后的疲劳判定。
    adapt(
      'ingame.js',
      'return result;\n}\nwindow.currentSkillValue = currentSkillValue;',
      'return fatigueAdjustedSkillValue(result, disableModifiers, disableStatNerf);\n}\nwindow.currentSkillValue = currentSkillValue;',
      (match, rule) => rule.to.replace(rule.from, match)
    );

    const stats = 'stat-changes.js';
    const traits = core.get('Breakthroughs');
    adapt(
      stats,
      'V.willpower = Math.clamp(V.willpower + amount * 2, 0, V.willpowermax);',
      'V.willpower = amcClamp(V.willpower + amount * 2, V.willpowermax, V.AMCTraits.willpower, V.willpower);',
      traits ? () => 'V.willpower = maplebirch.get("Breakthroughs").clamp("willpower", amount * 2);' : undefined
    );
    adapt(
      stats,
      'maxValue = V.beautymax;',
      'V[type] = amcClamp(V[type] + amount * (V.statGainMult / 100), maxValue, maxMultiplier, V[type]);',
      traits ? match => 'if (type === "beauty") V.beauty = maplebirch.get("Breakthroughs").clamp(type, amount * (V.statGainMult / 100)); else ' + match : undefined
    );
    // DoLX 直接钳制创伤，没有溢出扣容貌的分支。
    adapt(stats, 'V.beauty -= overflow * 0.2;', /function traumaClamp\(\) \{(?:(?!V\.beauty|overflow|\n\t\})[\s\S])*?V\.trauma = Math\.clamp\(V\.trauma, 0, V\.traumamax\);\s*\}/g);
    const school = core.get('LifeSimulation');
    adapt(
      stats,
      'pain *= 1 - V.sciencetrait / 10;',
      'pain *= 1 - Math.min(V.physique / 20000, 0.9);',
      school ? match => match + '\nif (maplebirch.get("LifeSimulation").school.grades.level("science") === 5) pain *= 0.4;' : undefined
    );

    const time = 'time.js';
    adapt(time, 'if (V.purity >= 1 && (V.demon', 'if (V.purity >= 1 && (effectiveTransformationLevel("demon")', (_match, rule) => rule.to.replace('V.demon', 'effectiveTransformationLevel("demon")'));
    const subjects = ['science', 'maths', 'english', 'history'];
    // 保留 DoLX 按各科特质调整的扣分量。
    adapt(
      time,
      subjects.map(subject => `V.${subject}_exam = Math.clamp(V.${subject}_exam - 7, -107, 200);`).join('\n\t\t'),
      subjects.map(subject => `V.${subject}_exam = Math.clamp(V.${subject}_exam - (7 - Math.max(V.${subject}trait - 2, 0)), -107, 200);`).join('\n\t\t\t'),
      school ? match => match.replace(/V\.(science|maths|english|history)_exam = /g, 'if (!maplebirch.get("LifeSimulation").school.grades.honours.$1()) $&') : undefined
    );

    const romance = core.get('Romance');
    const finance = core.get('Finance');
    const rent = 'maplebirch.get("DeadwoodReblooms").rent';
    adapt(time, 'function passRentTick() {', 'const rentPaused = inRentPausedBadEnd();', romance || finance ? () => 'const rentPaused = inRentPausedBadEnd() || ' + rent + '.pcFree;' : undefined);
    // 已自立的旧档仍只收一人份。罗宾自付的那份也要检查免租和住院。
    const cover = romance ? 'maplebirch.get("Romance").robin.rent.cover();' : '';
    const weeklyRent = [
      /if \(V\.robin\.rent\.pcPaysForRobin\) \{/,
      /if \(V\.robin\.rent\.weeksPcPaidForRobin\) \{\s*V\.robin\.rent\.weeksPcPaidForRobin\+\+;\s*\} else \{\s*V\.robin\.rent\.weeksPcPaidForRobin = 1;\s*\}/,
      /if \(ensureRobinStand\(\)\.selfSufficient === 1\) \{\s*(?:\/\*[^*\n]*\*\/\s*)?robinStandPayOwnRent\(\);\s*\}/,
      /\} else \{\s*V\.robin\.money\.savings -= robinStandRent\(\);/
    ];
    adapt(
      time,
      '} else {\n\t\tV.robin.money.savings -= 400;',
      new RegExp(weeklyRent.map(part => part.source).join('\\s*'), 'g'),
      romance || finance
        ? () => `if (ensureRobinStand().selfSufficient === 1) {
          if (!${rent}.robinFree && !${rent}.admitted) {
            ${cover}
            robinStandPayOwnRent();
          }
        } else if (V.robin.rent.pcPaysForRobin) {
          V.robin.rent.weeksPcPaidForRobin = (V.robin.rent.weeksPcPaidForRobin || 0) + 1;
        } else if (${rent}.robinPays) {
          ${cover}
          V.robin.money.savings -= robinStandRent();`
        : undefined
    );
    // DoLX 还有一处按分钟刷新降水，只改有罗宾浇水判定的逐小时分支。
    adapt(
      time,
      'waterPlotsIfRaining();',
      /waterPlotsFromRain\(\);\s*(?:\/\/[^\n]*\s*)*if \(\s*Time\.hour === 17 &&\s*V\.robin\.orphanage\.watersGarden/g,
      finance ? match => match.replace('waterPlotsFromRain();', 'waterPlotsFromRain();\nmaplebirch.get("Finance").realEstate.staff.tend();') : undefined
    );
  }
}
