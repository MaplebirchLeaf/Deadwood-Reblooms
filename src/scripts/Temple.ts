import Choir from './Temple/Choir';
import Allowance from './Temple/Choir/Allowance';
import Duties from './Temple/Duties';
import Wraith from './Temple/Wraith';

export default function Temple(core: typeof maplebirch): void {
  const temple = core.get('Temple');
  const romance = core.get('Romance');
  if (temple || romance) {
    // 只在原版祈祷或弥撒菜单开放时插入神殿入口。
    core.tool.inject({
      locationPassage: {
        Temple: [
          { src: '<<templeicon "pray">>', applybefore: "<<set _temple_menu to 'pray'>>", expected: 1 },
          {
            src: '<<if Time.weekDay is 1 and Time.hour gte 11 and Time.hour lte 12 and $daily.massAttended isnot 1 and $exposed lte 0 and C.npc.Jordan.init is 1>>',
            applyafter: "<<set _temple_menu to 'mass'>>",
            expected: 1
          }
        ]
      },
      widgetPassage: {
        // 只添加候选项，睡眠与强制事件仍由原版结算。
        'Widgets Nightmares': [
          {
            src: '<<if $_possibleNightmares.length gte 1>>',
            applybefore:
              (romance ? '<<deadwood-reblooms-secret-dream-check>><<if _secretDreamReady>><<set $_possibleNightmares.pushUnique("Deadwood Reblooms Robin Temple Dream Start")>><</if>>\n' : '') +
              (temple ? '<<deadwood-reblooms-wraith-return-dream-check>><<if _ivoryDreamReady>><<set $_possibleNightmares.pushUnique("Deadwood Reblooms Ivory Dream Start")>><</if>>\n' : ''),
            expected: 1
          }
        ]
      }
    });
  }
  // 即使停用功能，仍需恢复梦境并防止重复出售已取回的项链。
  Wraith(core);
  if (!temple) return;
  Choir(core);
  Duties(core);
  Allowance(core);
}
