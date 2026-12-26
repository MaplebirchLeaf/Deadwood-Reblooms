export default function Vigil(core: typeof maplebirch): void {
  const { tool } = core;
  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-robin-temple-vigil-reminder', passage: 'Temple' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-init', passage: 'Temple Vigil' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-arrival', passage: 'Temple Vigil 3' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-cold', passage: 'Temple Vigil 7' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-whisper', passage: 'Temple Vigil 8' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-focus', passage: 'Temple Vigil Focus' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-yield', passage: 'Temple Vigil Yield' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-bell', passage: 'Temple Vigil 9' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-pyre', passage: 'Temple Vigil 10' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-failed', passage: ['Temple Vigil Refuse 2', 'Temple Vigil Undress Refuse 2'] },
    { widget: 'deadwood-reblooms-robin-temple-vigil-failure', passage: ['Temple Vigil End', 'Temple Vigil End Sydney'] },
    {
      widget: 'deadwood-reblooms-robin-temple-vigil-return',
      passage: ['Temple Vigil Refuse 2', 'Temple Vigil Undress Refuse 2', 'Temple Vigil 15', 'Temple Vigil 15 Sydney', 'Temple Vigil End 2', 'Temple Vigil End Sydney 2']
    }
  );
  tool.addTo(
    'CustomLinkZone',
    // 从末尾定位拒绝选项，悉尼的牵手选择出现时不改变插入位置。
    { widget: [-1, 'deadwood-reblooms-robin-temple-vigil-options 8'], passage: 'Temple Vigil 10' },
    { widget: [-1, 'deadwood-reblooms-robin-temple-vigil-options'], passage: 'Temple Vigil Refuse' }
  );
  tool.inject({
    locationPassage: {
      'Temple Vigil 8': [
        {
          srcmatch: /The four of you|你们四人/,
          to: '<<deadwood-reblooms-robin-temple-vigil-group>>',
          expected: 1
        },
        {
          srcmatch: /, and Sydney,|还有悉尼/,
          to: '<<deadwood-reblooms-robin-temple-vigil-companions>>',
          expected: 1
        }
      ],
      'Temple Vigil 11': [
        {
          src: '<<set $player.bodyTemperature to $player.bodyTemperature + 1>>',
          applyafter: '<<deadwood-reblooms-robin-temple-vigil-hand>>',
          expected: 1
        },
        // 罗宾牵手沿用原版悉尼的 -10 疼痛判定修正。
        {
          src: '($pain + random(0, 10))',
          to: '(($pain - ($Romance?.robin?.temple?.vigil_with_robin ? 10 : 0)) + random(0, 10))',
          expected: 1
        }
      ],
      'Temple Vigil 12': [
        // 罗宾若已被抬走，后面的搀扶仍只写原版的悉尼。
        {
          src: '<<if $phase is 2>>',
          to: '<<deadwood-reblooms-robin-temple-vigil-fire-result>><<if $phase is 2 and $Romance?.robin?.temple?.vigil_with_robin>><<deadwood-reblooms-robin-temple-vigil-carry>><br><br><<elseif $phase is 2>>',
          expected: 1
        }
      ],
      'Temple Vigil 14': [
        // 在同一条件链中增加罗宾结局，不再跨正文寻找最后一个 </if>。
        {
          src: '<<if $phase is 2>>',
          to: '<<if $Romance?.robin?.temple?.vigil_attending and $Romance?.robin?.temple?.vigil_with_robin>><<deadwood-reblooms-robin-temple-vigil-success>><<elseif $phase is 2>>',
          expected: 1
        },
        {
          srcmatchgroup: /<<set \$temple_rank to "monk">>/g,
          applyafter: '<<deadwood-reblooms-robin-temple-vigil-result>>',
          expected: 2
        }
      ]
    }
  });
}
