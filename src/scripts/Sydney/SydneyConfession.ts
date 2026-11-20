// ./src/scripts/Sydney/SydneyConfession.ts

export default function (maplebirch: typeof window.maplebirch) {
  // 扩展悉尼告解分支，同时保留原版恋爱条件作为回退。
  maplebirch.tool.inject({
    locationPassage: {
      'Temple Confess Self Temptation Goad': [
        // 扩展 Sydney 的 switch 分支：已揭露告解且为恋爱对象时先显示越过隔板选项，否则回退原版恋爱判断。
        {
          src: '<<if $sydneyromance gte 1>>',
          to: '<<if isLoveInterest("Sydney") and $sydneySeen.includes("confessionRevealed")>>\n\t\t\t<<deadwood-reblooms-sydney-confession-cross-over>>\n\t\t<<elseif $sydneyromance gte 1>>',
          expected: 1
        }
      ]
    }
  });
}
