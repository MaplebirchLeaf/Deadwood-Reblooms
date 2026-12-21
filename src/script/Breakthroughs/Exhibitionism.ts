export default function Exhibitionism(core: typeof maplebirch) {
  const { exhibitionism } = core.get('Breakthroughs')!;
  const cost = '<<exhibitionismMessage 6>><<fameexhibitionism 5>>';

  core.tool.macro.before('displayLinks', () => {
    const { map, link_table: links } = V;
    const destinations: string[] = map.available[V.passage];
    if (!destinations || !exhibitionism.comfortable || V.exposed < 1 || Time.dayState === 'night') return;

    // 白天被省略的街道放回 Travel，巷道和公园放回原有的 Alternate routes 标题下。
    const { text } = core.passage;
    const heading = text.match(/<<add_link "([^"<]+<br>)">>/)?.[1];
    if (!heading) return;
    const streets: string[] = [];
    const alternatives: string[] = [];
    const hide = map.hideLinks && V.options.mapMovement;
    for (const destination of destinations) {
      if (links.some((link: string) => link.includes(`|${destination}]]`))) continue;
      const widget = `<<${destination.split(' ')[0].toLowerCase()}>>`;
      if (!text.includes(widget)) continue;
      const index = links.length;
      core.SugarCube.Wikifier.wikifyEval(widget);
      if (links.length !== index + 1 || !links[index].includes(`|${destination}]]`)) continue;
      const route = links.pop().replace('<</link>>', `${cost}<</link>><<exhibitionismLabel 6>>`);
      if (hide) map.hideLinksCheck.pop();
      (destination.endsWith(' Street') ? streets : alternatives).push(route);
    }
    links.splice(1, 0, ...alternatives);
    if (streets.length) links.unshift(heading, ...streets);
    if (hide) {
      map.hideLinksCheck.splice(1, 0, ...alternatives.map(() => true));
      if (streets.length) map.hideLinksCheck.unshift(false, ...streets.map(() => true));
    }
  });

  // 地图点击绕过链接正文，只结算带有六级标记的新增路线。
  core.tool.onInit(() => {
    const move = window.mapMove;
    window.mapMove = destination => {
      if (V.link_table.some((link: string) => link.includes(`|${destination}]]`) && link.includes(cost))) core.SugarCube.Wikifier.wikifyEval(cost);
      move(destination);
    };
  });

  const comfortable = 'maplebirch.get("Breakthroughs").exhibitionism.comfortable';
  const exposed = { src: '<<elseif $exposed gte 1', applyafter: ` and !${comfortable}`, expected: 1 };
  core.tool.inject({
    locationPassage: { Orphanage: [exposed], Garden: [exposed] },
    widgetPassage: {
      'Widgets Home': [
        { src: '<<if $exposedRaw gte 1>>', to: `<<if $exposedRaw gte 1 and !${comfortable}>>`, expected: 1 },
        {
          srcmatchgroup: /(\|(?:Robin Trauma Visit|Robin Weekend Gift|Domus Street)\]\]>>[^\n]*?)<<\/link>>/g,
          to: `$1<<if ${comfortable}>>${cost}<</if>><</link>><<if ${comfortable}>><<exhibitionismLabel 6>><</if>>`,
          expected: 3
        }
      ]
    }
  });
}
