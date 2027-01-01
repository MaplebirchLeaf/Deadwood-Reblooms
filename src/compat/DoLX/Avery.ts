export default class Avery {
  public static register(core: typeof maplebirch): void {
    // 来宾持有钥匙后仍可在贝利办公室签字。已买断、撤销声明等情形沿用枯木的检查。
    const { orphanage } = core.get('Finance')!;
    const original = Object.getPrototypeOf(orphanage);
    Object.defineProperty(orphanage, 'canManageAdoption', {
      configurable: true,
      get() {
        if (Reflect.get(original, 'canManageAdoption', orphanage)) return true;
        return V.Finance.company.avery.mansion_guest && orphanage.canNegotiate && !orphanage.blocksAdoption && C.npc.Avery.state === 'active' && V.avery_fate === undefined;
      }
    });
    // 正式搬入时不重建已经参观过的庄园，保留高塔、宴会、菜园和衣柜的进度。
    core.tool.macro.wrap('avery_mansion_init', function (next) {
      if (V.passage !== 'Mansion Intro' || V.replayScene || V.statFreeze || !V.Finance.company.avery.mansion_guest) return next();
      V.Finance.company.avery.mansion_guest = false;
      if (!V.avery_mansion) return next();
    });
    core.tool.inject({
      locationPassage: {
        Orphanage: [
          {
            src: '$avery_mansion is undefined and C.npc.Avery.state is "active"',
            to: '($avery_mansion is undefined or ($Finance.company.avery.mansion_guest and $avery_fate is undefined and !$Finance.company.avery.business_only)) and C.npc.Avery.state is "active"',
            expected: 1
          }
        ],
        'Avery School Pickup Destination': [
          {
            src: '<<homeicon>><<link [[Ask to go home|Avery School Pickup Accept]]>><<set $phase2 to "Mansion Garage">><</link>>',
            to: '<<if livesInAveryMansion()>><<homeicon>><<link [[Ask to go home|Avery School Pickup Accept]]>><<set $phase2 to "Mansion Garage">><</link>><<elseif $Finance.company.avery.mansion_guest and $avery_fate isnot "fallen" and $avery_fate isnot "kicked">><<homeicon>><<lanLink ["Ask to visit the mansion", "去庄园做客"] "Avery School Pickup Accept">><<set $phase2 to "Mansion Garage">><</lanLink>><</if>>',
            expected: 1
          }
        ]
      },
      widgetPassage: {
        'Widgets Avery Mansion': [
          {
            // 银行通知没有时限。先完成当天的伤病、晚宴、约会和高塔事件，保留通知的待办标记。
            srcmatch:
              /([ \t]*<<elseif \$_avery_present is true and \$hbsc [^\n]+averyAccountUnlockPending>>\s*<<set _avery_interrupt to "bank_account">>)([\s\S]*?)(?=\s*<<elseif \$avery_mansion\.schedule is "sleep" and !\$avery_mansion\.fox\.end)/,
            to: '$2\n$1',
            expected: 1
          },
          {
            src: '$avery_mansion.date_seen is false and (Time.weekDay isnot 7',
            to: '!$Finance.company.avery.business_only and $Finance.company.avery.date_state isnot "scheduled" and $avery_mansion.date_seen is false and (Time.weekDay isnot 7',
            expected: 1
          },
          { src: 'and $avery_mansion_robin is 1 and Time.hour gte 6', applybefore: 'and !$Finance.company.avery.mansion_guest ', expected: 1 }
        ]
      }
    });
  }
}
