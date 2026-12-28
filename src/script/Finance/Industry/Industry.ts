import { workshop } from '@/script/DeadwoodReblooms/Locations';

export default function Industry(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.patch.location.configure(
    'deadwood_reblooms_factory',
    {
      folder: 'workshop',
      ...workshop
    },
    { overwrite: true }
  );
  maplebirch.tool.addTo('BeforeLinkZone', {
    widget: 'deadwood-reblooms-laboratory-contact',
    passage: ['Riding School', 'Hospital Foyer']
  });
  maplebirch.tool.addTo('CustomLinkZone', {
    widget: [-1, 'deadwood-reblooms-laboratory-contact'],
    passage: ['Farm Still', 'Adult Shop Approach Sirris', 'Adult Shop Approach Sydney']
  });
}
