export default function Grades(maplebirch: typeof window.maplebirch): void {
  const { grades } = maplebirch.get('LifeSimulation')!.school;
  const { macro } = maplebirch.tool;
  macro.before(
    'scienceprojectfinish',
    () => {
      if (V.scienceproject === 'won' && !V.replayScene && !V.statFreeze) V.LifeSimulation.school.science_unfair = !!V.science_sabotage || V.sciencefaircheat > 0;
    },
    ':storyinit'
  );
  macro.after(
    'adjust_school_traits',
    function () {
      if (V.alternateCharacter || V.frozenValues || V.statFreeze || V.replayScene) return;
      for (const subject of V.LifeSimulation.school.distinctions.filter(name => V[name + 'trait'] !== 4)) grades.demote(subject, this.output);
    },
    ':storyinit'
  );
  // A* 后的普通考试仍能获得优异评价，但不再清掉升 S 的进度。
  macro.wrap(
    'school_skill_change',
    function (next) {
      const [subject, change] = this.args;
      const grade = grades.level(subject);
      if (grade >= 4 && change > 0) return;
      if (grade === 5 && change < 0) {
        if (!V.statFreeze && !V.replayScene) grades.demote(subject, this.output);
        return;
      }
      return next();
    },
    ':storyinit'
  );

  maplebirch.on(':passagestart', () => grades.promote());
  macro.after(
    'museumdonate',
    () => {
      if (grades.level('history') === 5) V.antiqueMoney += Math.floor(V.antiqueMoney / 4);
    },
    ':storyinit'
  );

  const maths = {
    src: '1 + ($mathstrait / 4)',
    to: '(maplebirch.get("LifeSimulation").school.grades.level("maths") === 5 ? 2.5 : $&)',
    expected: 1
  };
  maplebirch.tool.inject({
    locationPassage: {
      'Smuggler Pub Work Dance Finish': [maths]
    },
    widgetPassage: {
      Widgets: [maths, { srcmatchgroup: /\$sciencetrait \/ 10/g, to: '(maplebirch.get("LifeSimulation").school.grades.level("science") === 5 ? 0.6 : $&)', expected: 2 }],
      'Widgets Office Assignment': [maths],
      'Widgets Leighton Commission': [{ ...maths, src: '1 + $mathstrait / 4' }],
      'Widgets Dance Audience': [maths],
      'Widgets Dance Speech': [maths],
      'Widgets Effects Man': [{ srcmatchgroup: /1 \+ \$englishtrait/g, to: '(maplebirch.get("LifeSimulation").school.grades.level("english") === 5 ? 6 : $&)', expected: 10 }],
      'Widgets Forest': [
        {
          srcmatch: /<<link \[\[([^|\n]+?)0:10([^|\n]*)\|Forest\]\]>>(\s*<<set \$forestmod to )1\.5(>><<set \$forest [+-]= 50>><<set \$forestmove to "secret(?:in|out)">>)<<pass 10>>/g,
          to: '<<set _deadwood_reblooms_trail to maplebirch.get("LifeSimulation").school.grades.level("history") is 5 ? 7 : 10>><<link [[$1<<print getTimeString(_deadwood_reblooms_trail)>>$2|Forest]]>>$3_deadwood_reblooms_trail is 7 ? 1 : 1.5$4<<pass _deadwood_reblooms_trail>>',
          expected: 2
        }
      ],
      Traits: [
        {
          srcmatch: /(has: \$(science|maths|english|history)trait is 4,\s*text: )([^\r\n]+),/g,
          to: '$1maplebirch.get("LifeSimulation").school.grades.level("$2") === 5 ? maplebirch.t("deadwood-reblooms:LifeSimulation:grade:$2") : $3,',
          expected: 4
        }
      ],
      'Widgets Exams': [
        {
          src: '<span class="green">A*</span>',
          to: '<<if maplebirch.get("LifeSimulation").school.grades.level(_args[0]) is 5>><span class="gold">S</span><<else>>$&<</if>>',
          expected: 1
        }
      ],
      Characteristics: [
        {
          src: '<<characteristic-box _scienceConfig>>',
          applybefore: `<<run _schoolGradeStates.push({requiredValue:5, level:'S', color:'gold'})>>
            <<for _deadwood_reblooms_subject, _deadwood_reblooms_grade range {science:_scienceConfig, maths:_mathsConfig, english:_englishConfig, history:_historyConfig}>>
              <<if _deadwood_reblooms_grade.currentValue is 4>>
                <<set _deadwood_reblooms_grade.currentValue to maplebirch.get('LifeSimulation').school.grades.level(_deadwood_reblooms_subject)>>
                <<set _deadwood_reblooms_grade.percent to _deadwood_reblooms_grade.currentValue is 5 ? 100 : Math.max(0, _deadwood_reblooms_grade.percent / 2)>>
              <</if>>
            <</for>>`,
          expected: 1
        }
      ],
      'Widgets School': [
        {
          srcmatch: /(<<if \$(science|maths|english|history)trait gte 4>>\s*[^\n]*?)<span class="green">A\*<\/span>([.。])[^<\n]*/g,
          to: '$1<<if maplebirch.get("LifeSimulation").school.grades.level("$2") is 5>><span class="gold">S</span><<else>><span class="green">A*</span><</if>>$3',
          expected: 4
        }
      ]
    }
  });
}
