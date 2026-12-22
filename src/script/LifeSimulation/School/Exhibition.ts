const startCheck = `<<if maplebirch.get('LifeSimulation').school.exhibition.stage is 'offer'>><<deadwood-reblooms-history-intro>><<exit>><</if>>`;

export default function Exhibition(maplebirch: typeof window.maplebirch): void {
  const { macro } = maplebirch.tool;
  macro.before('projectoptions', function () {
    new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-history-research>>');
  });
  macro.before('museumtalk', function () {
    if (maplebirch.passage.title === 'Museum') new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-history-museum-options>>');
  });
  macro.before('lakereturnjourney', function () {
    if (maplebirch.passage.title === 'Lake Shore') new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-history-lake-option>>');
  });
  maplebirch.tool.inject({
    locationPassage: {
      Museum: [
        // 在玩家确认讨论博物馆画作后安排历史课题，不因仅浏览画作而提前触发。
        {
          src: '<<set $museumAntiques.paintings[_labelP] to "talk">>',
          applyafter: "<<run maplebirch.get('LifeSimulation').school.exhibition.schedule(_labelP)>>",
          expected: 1
        }
      ]
    },
    widgetPassage: {
      Widgets: [
        {
          // 原版书桌先检查是否有课题选项，历史课题也须通过此开关才能显示入口。
          src: '<<set _projectOptions to [$scienceproject, $mathsproject].includes("ongoing")>>',
          applyafter: "<<if $location is 'home' and maplebirch.get('LifeSimulation').school.exhibition.stage is 'draft'>><<set _projectOptions to true>><</if>>",
          expected: 1
        }
      ],
      'Widgets Events History': [
        // 普通课与安全模式均在原版优先事件之后插入。
        { srcmatch: /<<addinlineevent "history(?:Critique"|Quiet" 2)>>/g, applybefore: startCheck, expected: 2 }
      ],
      'Widgets Events Street': [
        // 在街道事件池清空后加入 Kylar 历史课题事件，确保它按原版事件池时机注册。
        {
          src: '<<cleareventpool>>',
          applyafter: '\n\t\t<<deadwood-reblooms-history-kylar-street-event>>',
          expected: 1
        }
      ]
    }
  });
}
