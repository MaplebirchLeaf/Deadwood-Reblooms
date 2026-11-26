import { wrap } from '../../compat/Framework';
export default function Insurance(maplebirch: typeof window.maplebirch): void {
  for (const name of ['parasite', 'removeparasite']) {
    wrap(
      maplebirch,
      name,
      function (next) {
        const medical = maplebirch.get('Finance')?.medical;
        const previous = medical?.hasCondition ?? false;
        const result = next();
        medical?.observe(previous);
        return result;
      },
      'storyinit'
    );
  }

  maplebirch.tool.inject({
    locationPassage: {
      'Hospital Parasite': [
        {
          srcmatch: /<<link \[\[[^\]\r\n]+\|Hospital Parasite Private\]\]>>\s*<<money -25000 ["']hospitalParasiteRemoval["']>>\s*<<\/link>>/,
          to: '<<deadwood-reblooms-hospital-private-link>>',
          expected: 1
        },
        { srcmatch: /£250(?!\d|\.\d)/, to: '<<printmoney `maplebirch.get("Finance").medical.fee`>>', expected: 1 }
      ]
    }
  });
}
