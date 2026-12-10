import Choir from './Temple/Choir';
import Allowance from './Temple/Allowance';
import Duties from './Temple/Duties';
import Wraith from './Temple/Wraith';

export default function Temple(core: typeof maplebirch): void {
  const temple = core.get('Temple');
  const romance = core.get('Romance');

  // 停用神殿模块后，原版存档里的司祭身份仍可用于告解与守夜。
  core.tool.inject({
    locationPassage: {
      Temple: [
        {
          srcmatchgroup: /\$temple_rank is "monk" and !\$confessionsTaken/g,
          to: '($temple_rank is "monk" or $temple_rank is "priest") and !$confessionsTaken',
          expected: 2
        }
      ],
      'Temple Confessor Intro Ask': [{ src: '$sydney.rank is "monk"', to: '["monk", "priest"].includes($sydney.rank)', expected: 1 }],
      'Temple Vigil 14': [{ src: '<<set $sydney.rank to "monk">>', to: '<<if $sydney.rank isnot "priest">><<set $sydney.rank to "monk">><</if>>', expected: 1 }]
    }
  });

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
