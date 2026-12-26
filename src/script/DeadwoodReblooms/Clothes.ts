/** 战斗衣物沿用原版移位图，磨损程度与侧栏一致。 */
export default function Clothes(core: typeof maplebirch): void {
  const wear = {
    head: ['headwear'],
    upper: ['upper', 'upperFrontSleeves'],
    lower: ['frontLower'],
    feet: ['footwearFront']
  } as const;
  const outfits = new Set(['pirate-tricorn', 'pirate-boots', 'captain', 'priest', 'ritual-coat', 'ritual-gown'].map(id => 'deadwood-reblooms-' + id));
  const ears = ['horseEars', 'foxEars', 'wolfEars', 'catEars', 'cowEars', 'whaleFins'];

  core.char.use(
    'post',
    ({ clothes, src }, model) => {
      const layers = model!.layers;
      const hood = clothes.head.name === 'deadwood-reblooms-priest';
      for (const [slot, names] of Object.entries(wear)) {
        // 放下再戴回兜帽时，原版会重建头部物品。破损跟随长袍。
        const source = hood && slot === 'head' && clothes.upper.name === clothes.head.name ? 'upper' : slot;
        const grade = outfits.has(clothes[slot].name) && integrityKeyword(V.worn[source], source);
        for (const name of names) {
          const layer = layers[name];
          // 首次加载时原版会把单张遮罩包成数组。保留其它来源的遮罩。
          const mask = Array.isArray(layer.masksrc) && layer.masksrc.length === 1 ? layer.masksrc[0] : layer.masksrc;
          if (mask && !(typeof mask === 'string' && mask.includes('/deadwood-reblooms-wear/'))) continue;
          layer.masksrc = layer.show && grade && grade !== 'full' ? `${src}clothing/deadwood-reblooms-wear/${grade}.png` : undefined;
        }
      }

      const custom = hood || clothes.head.name === 'deadwood-reblooms-pirate-tricorn';
      for (const part of ears) {
        const own = part === 'horseEars' || part === 'whaleFins';
        if (!custom && !own) continue;
        for (const side of ['Back', 'Front']) {
          const layer = layers[part + side];
          if (!layer?.show) continue;
          // 原版帽子沿用头发遮罩，马耳在贤者巫帽外侧。
          const exposed = part === 'horseEars' && clothes.head.name === 'witchsage';
          if (own) layer.masksrc = !custom && !exposed ? layers.hair.masksrc : undefined;
          if (!layers.headwear.show || exposed) continue;
          // 竖耳收在帽内。三角帽两侧敞开，牛耳、鲸鳍从帽檐下伸出。
          if (hood || (custom && part !== 'cowEars' && part !== 'whaleFins')) layer.show = false;
          else if (side === 'Front' && (custom || layer.masksrc)) layer.z = layers.headwear.z! - 0.1;
        }
      }
    },
    'combatMainPc'
  );
}
