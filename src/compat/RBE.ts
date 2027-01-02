import Bailey from './Bailey';

export interface Rule {
  passage: string;
  findString?: string;
  findRegex?: string;
  all?: boolean;
  replace: string;
}

// 独立版 BaileyExpansion 经 TweeReplacer 写入。DoLX 已内置另一套收租流程。
export default class RBE {
  private static total(): number {
    const { amount, extraForChildren } = V.bailey.rent;
    return amount + (extraForChildren || 0) + V.bailey.mod.brat.points * Math.floor(amount / 10);
  }

  public static register(core: typeof maplebirch): void {
    if (!core.modUtils.getModListNameNoAlias().includes('BaileyExpansion') || core.modUtils.getPassageData('HBSC Bank Branch')) return;
    const mod = core.modUtils.getMod('BaileyExpansion')!;
    // RBE 的 Windows 路径在 Thalia 下匹配不到日结和圣诞清理。仍由加载器执行原有规则。
    const clock = core.host.modLoader.modSC2DataManager.getSC2DataInfoAfterPatch().scriptFileItems.getByNameWithOrWithoutPath('time.js');
    for (const patch of mod.replacePatcher) {
      const scripts = patch.patchInfoMap.js;
      if (!clock || scripts.has(clock.name)) continue;
      for (const [path, entries] of scripts) {
        if (path.replace(/\\+/g, '/') !== clock.name) continue;
        scripts.delete(path);
        scripts.set(clock.name, entries);
        break;
      }
    }
    const rules = core.modUtils.getAddonParamsFromModInfo(mod, 'TweeReplacer', 'TweeReplacerAddon') as Rule[] | undefined;
    if (!rules?.length) return;
    Bailey.register(core, rules);
    const { locationPassage, widgetPassage } = core.tool.zone;
    const lease = core.get('DeadwoodReblooms')!.rent;
    const finance = core.get('Finance');
    const romance = core.get('Romance');
    const life = core.get('LifeSimulation');
    const rent = 'maplebirch.get("DeadwoodReblooms").rent';
    const payable = rent + '.canPay';
    const cash = /\$money gte \$bailey\.rent\.amount \+ \(\$bailey\.rent\.extraForChildren (?:or|\|\|) 0\)(?: \+ \$bailey\.mod\.brat\.tax)?/g;
    const locket = widgetPassage['Widgets Clothing']?.find(p => p.to === 'isLoveInterest($worn.neck.photo)');
    const combine = locationPassage["Bailey's Office"]?.find(p => p.applyafter?.includes('rent.canCombine'));

    // 框架先处理原文，TweeReplacer 随后按整段匹配。只同步两边都动过的片段。
    for (const rule of rules) {
      if (!rule.findString || !rule.replace) continue;
      const title = rule.passage;
      const patches = widgetPassage[title] ?? locationPassage[title];
      const bank = patches?.find(p => p.to?.includes('$Finance.bank.bailey_knows_account') && p.to.includes('$bailey.rent.amount'));
      if (bank) rule.findString = rule.findString.replace(bank.srcmatchgroup!, bank.to!);
      if (finance || romance) rule.replace = rule.replace.replace(cash, payable);
      if (title === 'Widgets Clothing' && locket) {
        rule.findString = rule.findString.replace(locket.src!, locket.to!);
        rule.replace = rule.replace.replace(locket.src!, locket.to!);
      }
      if (title === "Bailey's Office" && combine) {
        rule.findString = rule.findString.replace(combine.srcmatchgroup!, '$&' + combine.applyafter);
        rule.replace = rule.replace.replace(combine.srcmatchgroup!, '$&' + combine.applyafter);
      }
      if (['Bath Scream', 'Bath Molestation Finish', 'Bath Sex Finish', 'Molestation Alarm'].includes(title)) {
        const rescue = patches?.find(p => p.srcmatch && p.to?.includes('bailey_defeated'));
        if (!rescue) continue;
        rule.findString = rule.findString.replace(rescue.srcmatch!, rescue.to!);
        // 浴室要包住新增的整段救援，卧室的离开链接则应始终保留。
        const scene = title === 'Molestation Alarm' ? rescue.srcmatch! : /<<npc Bailey>>[\s\S]*?<<stress 6>>\s*<<\/if>>/;
        rule.replace = rule.replace.replace(scene, rescue.to!);
      }
      if (title === 'Widgets Journal' && romance) {
        for (const { src, to } of Bailey.journal) rule.replace = rule.replace.replace(src, to);
      }
      if (title === 'Flats' && romance) rule.replace = rule.replace.replace('<<if $bailey.syndrome.active>>', `<<if ${Bailey.flat}>>`);
      if (title === 'Orphanage' && romance) {
        rule.replace = rule.replace
          .replace('$bailey.mod.halloween.asked isnot Time.year', `${Bailey.evening} and $&`)
          .replace(/<<home_effects>>([\s\S]*?)<<effects>>/, `<<home_effects>><<if !${rent}.evicted>>$1<</if>><<effects>>`)
          .replace(/<<baileyDateWaiting>>.*<<baileyOrphanGossip>>/, `<<if !${rent}.evicted>>$&<</if>>`)
          .replace('and $bailey.mod.christmas.wrapped', `and !${rent}.evicted and $bailey.mod.christmas.wrapped`);
      }
      if (title === 'Garden' && romance) rule.replace = rule.replace.replace('!$weekly.bailey.mod.lotusGarden', `!${rent}.evicted and $&`);
      if (title === 'Widgets Fishing' && (finance || romance)) {
        rule.replace = rule.replace.replace('$money lt $bailey.rent.amount + ($bailey.rent.extraForChildren ?? 0) + $bailey.mod.brat.tax', '!' + payable);
      }
      if ((finance || romance) && ['Widgets Events Street', 'Flats', 'Wolf Cave', 'Widgets Dance Audience', 'Widgets Fishing'].includes(title)) {
        rule.replace = rule.replace.replaceAll('$bailey.rent.daysUntilDue lte 0', `(!${rent}.pcFree and isRentDue())`);
      }
    }

    if (!finance && !romance && !life) return;
    if (finance || romance) {
      rules.push({
        passage: 'Bailey Office Options Widget',
        findString: '$bailey.rent.daysUntilDue lte 0 and $bailey.mod.office.seducedThisCycle',
        replace: `!${rent}.pcFree and isRentDue() and $bailey.mod.office.seducedThisCycle`
      });
      Object.defineProperty(lease, 'canPay', {
        get() {
          if (lease.pcFree) return false;
          if (romance) return !romance.robin.rent.shortfall;
          const bank = finance && V.Finance.bank;
          return V.money + (bank?.bailey_knows_account ? bank.balance : 0) >= RBE.total();
        }
      });
    }
    if (romance) Object.defineProperty(romance.robin.rent, 'pcRent', { get: RBE.total });
    const withdraw = finance?.prepareBaileyRent.bind(finance);
    if (finance && withdraw) {
      finance.prepareBaileyRent = () => withdraw(RBE.total());
      // 这两段由 RBE 稍后加入，框架处理原版段落时还不存在。
      for (const passage of ['Bailey Eden Lake Solo Rent', 'Street Bailey Rent']) rules.push({ passage, findRegex: cash.source, all: true, replace: payable });
    }
    core.tool.macro.before('rentpay', () => core.SugarCube.Wikifier.wikifyEval('<<bratTaxCalc>>'));
    // 主动交钱的支线绕过 rentpay，沿用 RBE 的扣款与涨租，只在付清后清账。
    core.tool.macro.wrap('baileyOfferPay', next => {
      const { daysUntilDue, timesRaised } = V.bailey.rent;
      if (daysUntilDue > 0 || lease.pcFree) return;
      withdraw?.(RBE.total());
      const result = next();
      if (V.bailey.rent.timesRaised > timesRaised) {
        V.bailey.rent.daysUntilDue = 7;
        if (life) V.LifeSimulation.bailey_rent_debt = 0;
      }
      return result;
    });
  }
}
