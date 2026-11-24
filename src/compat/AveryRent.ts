export default function AveryRent(core: typeof maplebirch): void {
  if (!core.get('Finance')) return;
  core.once(':addon:patchStart', () => {
    const loader = core.host.modLoader;
    loader.defineTwineAsset(
      'script',
      'game\\03-JavaScript\\time.js',
      source =>
        source.includes('function isAveryPayingBailey()')
          ? source
          : loader.replace(
              source,
              [[/V\.avery_mansion\.rage\.assess >= 9(?= \|\| V\.avery_mansion\.days_absent >= 2)/, 'maplebirch.get("Finance")?.company.avery.state.mansion_guest || $&']],
              '股东庄园房租'
            ),
      'patch'
    );
  });
}
