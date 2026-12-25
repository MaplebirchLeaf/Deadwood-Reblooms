export default function Rescue(maplebirch: typeof window.maplebirch): void {
  const gone = '$Romance.robin.bailey_defeated';
  // 三处浴室呼救都由原版结束事件、离开浴缸，只有贝利在场才会挨打。
  const bath = {
    srcmatch: /<<npc Bailey>>[\s\S]*?<<stress 6>>/,
    to: `<<if ${gone}>><<lanSwitch 'You scream. “What’s going on in there?” someone shouts from the landing. All three bolt, leaving the door wide open.' '你尖叫起来。“里面怎么了？”楼梯口有人喊道。那三个人拔腿就跑，门还大敞着。'>><<else>>$&<</if>>`,
    expected: 1
  };

  const discharge = { srcmatchgroup: /\$bailey\.timesPickedUpPcFromHospital lte 2/g, applybefore: `!${gone} and ` };
  maplebirch.tool.inject({
    locationPassage: {
      'Hospital Bed Examination': [{ ...discharge, expected: 6 }],
      'Hospital Wait': [{ ...discharge, expected: 1 }],
      'Bath Scream': [bath],
      'Bath Molestation Finish': [bath],
      'Bath Sex Finish': [bath],
      'Bailey Rescue': [
        {
          srcmatch: /<<npc Bailey>>[\s\S]*?<<pain 5>>/,
          to: `<<if ${gone}>><<lanSwitch 'Someone shakes your shoulder. “You all right? You gave me a fright.” You sit up on the floor.' '有人摇了摇你的肩膀。“你没事吧？吓死我了。”你撑着地板坐起来。'>><br><br><<else>>$&<</if>>`,
          expected: 1
        }
      ],
      'Molestation Alarm': [
        {
          src: '<<set $rescued += 1>>',
          applyafter: `<<if ${gone}>><<lanSwitch 'At your scream, several doors open along the corridor. The intruder scrambles over your bed and out of the window.' '你一喊，走廊上好几扇门都开了。那人连滚带爬地翻过你的床，从窗户逃了出去。'>><br><br><<else>>`,
          expected: 1
        },
        { src: '<<clotheson>>', applybefore: '<</if>>', expected: 1 },
        { srcmatch: /<<npc Bailey>>[\s\S]*?(?=<<endevent>>)/, to: `<<if !${gone}>>$&<</if>>`, expected: 1 }
      ]
    }
  });
}
