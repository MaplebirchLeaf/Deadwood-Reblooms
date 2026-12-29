import type MoreLoveInterestsAndNPCAvatars from '../MoreLoveInterestsAndNPCAvatars';

export default class Social {
  public static preInit({ core, avatars, loveInterests }: MoreLoveInterestsAndNPCAvatars): void {
    const { tool } = core;
    tool.macro.after(
      'loveInterestRemove',
      function () {
        if (!V.alternateCharacter && V.MoreLoveInterestsAndNPCAvatars.extra.length) loveInterests.remove(this.args[0]);
      },
      ':storyinit'
    );
    tool.wrap(
      'loveInterest',
      function (next) {
        if (V.alternateCharacter || (this.output instanceof HTMLElement && this.output.id !== 'loveInterest')) return next();
        this.output.replaceChildren(loveInterests.menu());
      },
      ':storyinit'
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
        if (name === 'Ivory Wraith' && T.npcData?.nam === V.ivoryWraith.mimic.npc && this.contextHas(context => context.name === 'relation-box')) {
          const mimic = avatars.mimic();
          if (mimic) this.output.append(mimic);
        }
        return result;
      },
      ':storyinit'
    );

    const locket = {
      src: '[$loveInterest.primary, $loveInterest.secondary, $loveInterest.tertiary].includes($worn.neck.photo)',
      to: 'isLoveInterest($worn.neck.photo)',
      expected: 1
    };
    tool.inject({
      locationPassage: {
        Bedroom: [
          {
            src: '<<furnitureicon _poster>>',
            applybefore: '<<set _poster to maplebirch.get("MoreLoveInterestsAndNPCAvatars").icon(_furniture.poster.name, _premadePoster)>>',
            expected: 1
          }
        ]
      },
      widgetPassage: {
        Widgets: [{ src: 'V.loveInterest.primary == T.npcData.nam', to: 'isLoveInterest(T.npcData.nam)', expected: 1 }],
        'Widgets Clothing': [locket],
        'Widgets Text': [locket]
      }
    });
  }
}
