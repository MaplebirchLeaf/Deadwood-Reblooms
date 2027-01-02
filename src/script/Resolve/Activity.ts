import type Resolve from '@/module/Resolve';

const chores = /^Farm (?:Border|Perimeter(?: Alex)?|Yard|(?:Cattle|Chickens|Dogs|Horses|Pigs) (?:Calm|In|Out|Feed(?: Alex)?|Brush|Milk (?:Hand|Machine)))$/;
const swimming = /^(?:Sea(?: Beach| Cliffs| Docks| Rocks)?|Lake (?:Shallows|Depths|Dock|Underwater|Fishing Rock|Mason(?: Intro)?)|Rocks Dive|Beach Cave Up)$/;
const plots = new Set(['display_plot', 'tendingTillOptions', 'deadwood-reblooms-garden-work', 'deadwood-reblooms-farm-apiary-work']);
const strike = /^(?:left|right|feet)(?:hit|struggle|push)/;

export default function Activity(core: typeof maplebirch, resolve: Resolve): void {
  let effort: number | undefined;
  let activity = 0;
  core.tool.macro.before('pass', function () {
    // 只补原版没标记的动作。计薪的休息、下水后聊天都不算锻炼。
    if (V.combat && this.contextHas(ctx => ctx.name === 'effects')) {
      if ((V.position === 'stalk' && V.stalk_end) || V.enemyhealth <= 0 || V.passage.endsWith(' Finish')) return;
      const feet = V.feetaction || V.feetuse;
      if (feet === 'run' || feet === 'kick' || strike.test(feet) || strike.test(V.leftaction) || strike.test(V.rightaction)) effort = 0.7;
      return;
    }
    const work = this.contextSelect(ctx => plots.has(ctx.name)) as typeof this | null;
    if (work) {
      // 翻土、开垦已由原版 physique 标记。同页紧接着浇水只计轻活。
      if (work.name !== 'tendingTillOptions' && work.args[1] !== 'clear') effort = 0.35;
      return;
    }
    const link = this.contextSelect(ctx => ctx.name === 'link') as typeof this | null;
    const target = link?.args[0]?.link;
    // 原版睡床会标记 sleep，剧情小睡和牲畜区另行走 pass。
    if (
      (!link && ['School Infirmary Bed', 'Mine Sleep', 'Moor Abduction Sleep'].includes(V.passage)) ||
      this.contextHas(ctx => ctx.name === 'livestock_sleep' || ctx.name === 'sewerssleephour') ||
      (target === 'Orphanage Loft Reading Nook 2' && V.phase === 'nap') ||
      target === 'Watching the Forest Nap 2' ||
      (target === 'Forest Cabin' && V.passage === target) ||
      (target === 'Eden Caged' && V.passage.startsWith('Eden Caged Evening') && V.phase === 2) ||
      target === 'Hopeless Cycle Cell Spend Night 2' ||
      (target === 'Children Activity Events' && link?.payload[0].contents.includes('cotNap')) ||
      (target === 'childCotWatch' && link?.payload[0].contents.includes('<<tiredness'))
    ) {
      effort = 0;
      return;
    }
    if (typeof target !== 'string') return;
    if (chores.test(target)) effort = 0.35;
    else if (target === 'Farm Race') effort = 0.7;
    else if (/^Sewers (?:Waterfall|Industrial|Commercial|Residential)$/.test(V.passage)) {
      // 逆流需要游泳检定，顺流只需随水漂到下一段。
      if (target === V.passage + ' Swim') effort = 0.7;
      else if (/^Sewers (?:Industrial|Commercial|Residential)$/.test(target)) effort = 0.35;
    } else if (target.startsWith('Mansion Pool Swim') || target === 'Prison Beach Escape' || (V.passage === 'Prison Beach Escape 2' && target === 'Prison Beach')) effort = 0.5;
    else if (T.inWater && swimming.test(target) && (target !== V.passage || target === 'Sea')) effort = 0.5;
    // 练习后的体能标记会留到整点。上岸、爬出泳池或留在浅滩编衣服都按日常活动算。
    else if (T.inWater && /^(?:Sea|Lake (?:Shallows|Depths)|Mansion Pool)\b/.test(V.passage)) effort = 0.2;
  });

  // 牛圈最后一小时的疲劳减免在 pass 之后，补上普通睡床也会做的下限检查。
  core.tool.macro.after(
    'livestock_sleep',
    () => {
      if (!resolve.frozen && V.tiredness < 0) core.SugarCube.Wikifier.wikifyEval('<<fatigueClamp>>');
    },
    ':storyinit'
  );

  // pass 跨整点会清空原版活动标记，先取强度，事后只按实际走过的时间结算一次。
  core.dynamic.Time.add('onBefore', 'deadwood-reblooms-activity', {
    action: () => {
      const level = Weather.BodyTemperature.activityLevel();
      activity = level && (effort ?? level);
      effort = undefined;
    }
  });
  core.dynamic.Time.add('onAfter', 'deadwood-reblooms-nutrition', {
    action: data => {
      if (data.passed && !resolve.frozen) resolve.health.advance(data.prevDate!.timeStamp, data.currentDate!.timeStamp, activity, resolve.restricted);
    }
  });
}
