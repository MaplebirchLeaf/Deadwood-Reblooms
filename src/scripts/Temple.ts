import Choir from './Temple/Choir';
import Allowance from './Temple/Choir/Allowance';
import Duties from './Temple/Duties';
import Wraith from './Temple/Wraith';

export default function Temple(core: typeof maplebirch): void {
  const temple = core.get('Temple');
  const romance = core.get('Romance');
  if (temple || romance) {
    // 只在原版祈祷菜单开放时插入神殿入口。
    core.tool.inject({
      locationPassage: {
        Temple: [{ src: '<<templeicon "pray">>', applybefore: "<<set _temple_menu to 'pray'>>", expected: 1 }]
      }
    });
  }
  if (romance) {
    core.tool.inject({
      widgetPassage: {
        // 只添加候选项，睡眠与强制事件仍由原版结算。
        'Widgets Nightmares': [
          {
            src: '<<if $_possibleNightmares.length gte 1>>',
            applybefore: '<<deadwood-reblooms-secret-dream-check>><<if _secretDreamReady>><<set $_possibleNightmares.pushUnique("Deadwood Reblooms Robin Temple Dream Start")>><</if>>\n',
            expected: 1
          }
        ]
      }
    });
  }
  // 停用模块后也沿用原版古董的实物结算。
  Wraith(core);
  if (!temple) return;
  Choir(core);
  Duties(core);
  Allowance(core);
}
