// 2.5.8 同时保存了完整名单和原版前三个位置。保留旧排序及其后新确定的恋人。
export default function convertPartners(): void {
  const old = V as typeof V & { loveInterestList?: string[]; moreLoveInterest_message?: boolean };
  if (!old.loveInterestList) return;
  const { primary, secondary, tertiary } = V.loveInterest;
  const names = [...new Set([...old.loveInterestList, primary, secondary, tertiary].filter(name => name && name !== 'None'))];
  const extra = names.splice(3);
  [V.loveInterest.primary = 'None', V.loveInterest.secondary = 'None', V.loveInterest.tertiary = 'None'] = names;
  V.MoreLoveInterestsAndNPCAvatars = { extra, accepted: !!old.moreLoveInterest_message };
  delete old.loveInterestList;
  delete old.moreLoveInterest_message;
}
