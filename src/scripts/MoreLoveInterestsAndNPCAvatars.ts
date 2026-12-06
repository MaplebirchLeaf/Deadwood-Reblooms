import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function (maplebirch: MaplebirchCore) {
  'use strict';

  const { tool } = maplebirch;
  const { avatars, loveInterests } = maplebirch.get('MoreLoveInterestsAndNPCAvatars')!;
  tool.wrap(
    'loveInterestAdd',
    function (next) {
      const [name] = this.args;
      const before = { ...V.loveInterest };
      const result = next();
      if (typeof name === 'string' && loveInterests.slots.some(slot => V.loveInterest[slot] === name && before[slot] !== name)) loveInterests.add(name);
      return result;
    },
    'storyinit'
  );
  tool.wrap(
    'loveInterestRemove',
    function (next) {
      const [name] = this.args;
      if (typeof name !== 'string') return next();
      loveInterests.remove(name);
    },
    'storyinit'
  );
  tool.wrap(
    'loveInterest',
    function (next) {
      if (!(this.output instanceof HTMLElement) || this.output.id !== 'loveInterest') return next();
      this.output.replaceChildren(loveInterests.menu());
    },
    'storyinit'
  );
  tool.wrap(
    'loveInterestFunction',
    function (next) {
      if (this.output instanceof HTMLElement && this.output.querySelector(':scope > #loveInterest > .love-interests')) return;
      return next();
    },
    'storyinit'
  );
  tool.wrap(
    'npcrelationship',
    function (next) {
      const [name] = this.args;
      const previous = this.output.lastElementChild;
      const result = next();
      if (typeof name !== 'string') return result;

      const end = this.output.lastElementChild;
      if (end instanceof HTMLBRElement && end !== previous) {
        const avatar = avatars.avatar(name);
        if (avatar) end.before(avatar);
      }
      if (name === 'Ivory Wraith' && T.npcData?.nam === V.wraith?.mimic && this.contextHas(context => context.name === 'relation-box')) {
        const mimic = avatars.mimic();
        if (mimic) this.output.append(mimic);
      }
      return result;
    },
    'storyinit'
  );

  // 扩展海报、关系图标和恋人判定。
  tool.inject({
    locationPassage: {
      Bedroom: [
        // 在原版海报图标宏执行前覆盖已计算的文件名，不替换原版的长三元表达式。
        {
          src: '<<furnitureicon _poster>>',
          applybefore: '<<set _poster to maplebirch.get("MoreLoveInterestsAndNPCAvatars").icon(_furniture.poster.name, _premadePoster)>>',
          expected: 1
        }
      ],
      Attitudes: [
        // 只替换原版确认时的条件，压力与创伤仍由原版按钮一次结算。
        {
          src: '<<if $LIChanged>>',
          to: '<<if maplebirch.get("MoreLoveInterestsAndNPCAvatars").loveInterests.breaks>>',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      Widgets: [
        // 用可配置恋爱对象列表替换原版单一 primary 判断，使 NPC 列表正确标记多个恋爱对象。
        {
          src: 'if (V.loveInterest.primary == T.npcData.nam) {',
          to: 'if (Array.isArray(V.loveInterestList)) {\n\t\t\t\t\tT.loveInterest = V.loveInterestList.includes(T.npcData.nam);\n\t\t\t\t} else if (V.loveInterest.primary == T.npcData.nam) {',
          expected: 1
        }
      ],
      'Widgets Clothing': [
        // 扩展吊坠合照的恋人判定，使第 4 位及以后的恋人也能触发被动减压。
        {
          src: '[$loveInterest.primary, $loveInterest.secondary, $loveInterest.tertiary].includes($worn.neck.photo)',
          to: 'isLoveInterest($worn.neck.photo)',
          expected: 1
        }
      ]
    }
  });
}
