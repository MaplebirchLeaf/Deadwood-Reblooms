export default function (maplebirch: typeof window.maplebirch) {
  maplebirch.tool.inject({
    locationPassage: {
      'Temple Confess': [{ src: '$sydneySeen.includes("confessionRevealed") and $sydneyromance gte 1>>', applyafter: '<br>', expected: 1 }],
      'Temple Confess Self Temptation Goad': [
        // 已相认的恋人可报出自己的身份，其他情况继续沿用原版反应。
        {
          src: '<<if $sydneyromance gte 1>>',
          to: '<<if isLoveInterest("Sydney") and $sydneySeen?.includes("confessionRevealed")>>\n\t\t\t<<deadwood-reblooms-sydney-confession-cross-over>>\n\t\t<<elseif $sydneyromance gte 1>>',
          expected: 1
        }
      ]
    }
  });
}
