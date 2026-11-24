// ./src/scripts/DeadwoodReblooms/Science.ts

export default function (maplebirch: typeof window.maplebirch): void {
  // 退场对白紧邻回课堂并恢复衣物的链接。
  const returnDialogue = /<<person1>>(?:(?!<br><br>)[\s\S])*?(?=<br><br>\s*<<link [^\r\n]*\|Science Lesson\]\]>>\s*<<clotheson>>)/g;

  // 只在原版首次条件之前加裸体差分，其余衣着状态仍走原版课堂流程。
  maplebirch.tool.inject({
    locationPassage: {
      'Science Event3': [
        {
          src: '<<if $scienceprogression gte 4',
          to: '<<if $scienceprogression gte 1 and $delinquency gte 10 and ["over_upper", "over_lower", "upper", "lower", "under_upper", "under_lower"].every(slot => $worn[slot].type.includes("naked"))>><<deadwood-reblooms-science-already-undressed>><<elseif $scienceprogression gte 4',
          expected: 1
        }
      ],
      'Science Undress': [
        // 专属页面只提供当次场景上下文，原版衣着分支与数值仍由原文处理。
        {
          srcmatch: /<<nervously>>[^<\r\n，,]*[，,]/g,
          to: '<<if $passage is "Deadwood Reblooms Science Demonstration">><<nervously>><<lanSwitch " stand before the class," "站在全班面前，">><<else>>$&<</if>>',
          expected: 5
        },
        {
          srcmatch: returnDialogue,
          to: '<<if $passage is "Deadwood Reblooms Science Demonstration">><<deadwood-reblooms-science-return>><<else>>$&<</if>>',
          expected: 3
        },
        {
          srcmatch: /<<link \[\[([^\]]+)\|Science Undress Desk\]\]>>/g,
          to: '<<link "$1" `$passage is "Deadwood Reblooms Science Demonstration" ? "Deadwood Reblooms Science Desk" : "Science Undress Desk"`>>',
          expected: 4
        },
        {
          srcmatch: /<<link \[\[([^\]]+)\|Science Refusal\]\]>>/g,
          to: '<<link "$1" `$passage is "Deadwood Reblooms Science Demonstration" ? "Deadwood Reblooms Science Refusal" : "Science Refusal"`>>',
          expected: 2
        }
      ],
      'Science Undress Desk': [
        {
          srcmatch: returnDialogue,
          to: '<<if $passage is "Deadwood Reblooms Science Desk">><<deadwood-reblooms-science-return>><<else>>$&<</if>>',
          expected: 1
        }
      ],
      'Science Refusal': [
        {
          srcmatch: /((?:<<if \$phase is 3>>|<<elseif \$phase is 4>>)\s*)([\s\S]*?)(?=<br><br>)/g,
          to: '$1<<if $passage is "Deadwood Reblooms Science Refusal">><<deadwood-reblooms-science-refusal>><<else>>$2<</if>>',
          expected: 2
        }
      ]
    }
  });
}
