import DeadwoodRebloomsCN from '@/assets/hint/CN/DeadwoodReblooms.md';
import DeadwoodRebloomsEN from '@/assets/hint/EN/DeadwoodReblooms.md';
import UnLockCheatAndCombatStatusDisplayCN from '@/assets/hint/CN/UnLockCheatAndCombatStatusDisplay.md';
import UnLockCheatAndCombatStatusDisplayEN from '@/assets/hint/EN/UnLockCheatAndCombatStatusDisplay.md';
import LongerCombatCN from '@/assets/hint/CN/LongerCombat.md';
import LongerCombatEN from '@/assets/hint/EN/LongerCombat.md';
import MoreLoveInterestsAndNPCAvatarsCN from '@/assets/hint/CN/MoreLoveInterestsAndNPCAvatars.md';
import MoreLoveInterestsAndNPCAvatarsEN from '@/assets/hint/EN/MoreLoveInterestsAndNPCAvatars.md';
import IncantationCheatCollectionCN from '@/assets/hint/CN/IncantationCheatCollection.md';
import IncantationCheatCollectionEN from '@/assets/hint/EN/IncantationCheatCollection.md';
import CelestialAnomaliesCN from '@/assets/hint/CN/CelestialAnomalies.md';
import CelestialAnomaliesEN from '@/assets/hint/EN/CelestialAnomalies.md';
import ResolveCN from '@/assets/hint/CN/Resolve.md';
import ResolveEN from '@/assets/hint/EN/Resolve.md';
import MoreTransformationsCN from '@/assets/hint/CN/MoreTransformations.md';
import MoreTransformationsEN from '@/assets/hint/EN/MoreTransformations.md';
import NPCTransformationsCN from '@/assets/hint/CN/NPCTransformations.md';
import NPCTransformationsEN from '@/assets/hint/EN/NPCTransformations.md';
import NPCSidebarPortraitCN from '@/assets/hint/CN/NPCSidebarPortrait.md';
import NPCSidebarPortraitEN from '@/assets/hint/EN/NPCSidebarPortrait.md';
import FinanceCN from '@/assets/hint/CN/Finance.md';
import FinanceEN from '@/assets/hint/EN/Finance.md';
import FinanceBankingCN from '@/assets/hint/CN/Finance/Banking.md';
import FinanceBankingEN from '@/assets/hint/EN/Finance/Banking.md';
import FinanceBusinessCN from '@/assets/hint/CN/Finance/Business.md';
import FinanceBusinessEN from '@/assets/hint/EN/Finance/Business.md';
import FinanceInsuranceCN from '@/assets/hint/CN/Finance/Insurance.md';
import FinanceInsuranceEN from '@/assets/hint/EN/Finance/Insurance.md';
import FinanceHomesCN from '@/assets/hint/CN/Finance/Homes.md';
import FinanceHomesEN from '@/assets/hint/EN/Finance/Homes.md';
import StreetLifeCN from '@/assets/hint/CN/StreetLife.md';
import StreetLifeEN from '@/assets/hint/EN/StreetLife.md';
import BreakthroughsCN from '@/assets/hint/CN/Breakthroughs.md';
import BreakthroughsEN from '@/assets/hint/EN/Breakthroughs.md';
import RomanceCN from '@/assets/hint/CN/Romance.md';
import RomanceEN from '@/assets/hint/EN/Romance.md';
import SydneyCN from '@/assets/hint/CN/Romance/Sydney.md';
import SydneyEN from '@/assets/hint/EN/Romance/Sydney.md';
import RobinCN from '@/assets/hint/CN/Romance/Robin.md';
import RobinEN from '@/assets/hint/EN/Romance/Robin.md';
import RobinTempleCN from '@/assets/hint/CN/Romance/RobinTemple.md';
import RobinTempleEN from '@/assets/hint/EN/Romance/RobinTemple.md';
import WhitneyCN from '@/assets/hint/CN/Romance/Whitney.md';
import WhitneyEN from '@/assets/hint/EN/Romance/Whitney.md';
import KylarCN from '@/assets/hint/CN/Romance/Kylar.md';
import KylarEN from '@/assets/hint/EN/Romance/Kylar.md';
import LostLambCN from '@/assets/hint/CN/Romance/LostLamb.md';
import LostLambEN from '@/assets/hint/EN/Romance/LostLamb.md';
import MasonCN from '@/assets/hint/CN/Romance/Mason.md';
import MasonEN from '@/assets/hint/EN/Romance/Mason.md';
import WrenCN from '@/assets/hint/CN/Romance/Wren.md';
import WrenEN from '@/assets/hint/EN/Romance/Wren.md';
import RemyCN from '@/assets/hint/CN/Romance/Remy.md';
import RemyEN from '@/assets/hint/EN/Romance/Remy.md';
import TempleCN from '@/assets/hint/CN/Temple.md';
import TempleEN from '@/assets/hint/EN/Temple.md';
import LifeSimulationCN from '@/assets/hint/CN/LifeSimulation.md';
import LifeSimulationEN from '@/assets/hint/EN/LifeSimulation.md';
import EquipmentCN from '@/assets/hint/CN/Equipment.md';
import EquipmentEN from '@/assets/hint/EN/Equipment.md';
import DynamicMusicCN from '@/assets/hint/CN/DynamicMusic.md';
import DynamicMusicEN from '@/assets/hint/EN/DynamicMusic.md';
import CountrysideCN from '@/assets/hint/CN/Countryside.md';
import CountrysideEN from '@/assets/hint/EN/Countryside.md';
import DarkfeatherShrineCN from '@/assets/hint/CN/DarkfeatherShrine.md';
import DarkfeatherShrineEN from '@/assets/hint/EN/DarkfeatherShrine.md';
import BirdTowerCN from '@/assets/hint/CN/BirdTower.md';
import BirdTowerEN from '@/assets/hint/EN/BirdTower.md';
import TransportCN from '@/assets/hint/CN/Transport.md';
import TransportEN from '@/assets/hint/EN/Transport.md';
import CreditsCN from '@/assets/hint/CN/Credits.md';
import CreditsEN from '@/assets/hint/EN/Credits.md';

interface Chapter {
  id: string;
  title: [string, string];
  content: [string, string];
  subchapter?: true;
}

const groups: { title: [string, string]; chapters: Chapter[] }[] = [
  {
    title: ['Getting started', '初次游玩'],
    chapters: [{ id: 'DeadwoodReblooms', title: ['Core features', '基础功能'], content: [DeadwoodRebloomsEN, DeadwoodRebloomsCN] }]
  },
  {
    title: ['People and relationships', '人物与关系'],
    chapters: [
      { id: 'Romance', title: ['Romance', '恋人拓展'], content: [RomanceEN, RomanceCN] },
      { id: 'Sydney', title: ['Sydney', '悉尼'], content: [SydneyEN, SydneyCN], subchapter: true },
      { id: 'Robin', title: ['Robin', '罗宾'], content: [RobinEN, RobinCN], subchapter: true },
      { id: 'RobinTemple', title: ['Robin and the temple', '罗宾与神殿'], content: [RobinTempleEN, RobinTempleCN], subchapter: true },
      { id: 'Whitney', title: ['Whitney', '惠特尼'], content: [WhitneyEN, WhitneyCN], subchapter: true },
      { id: 'Kylar', title: ['Kylar', '凯拉尔'], content: [KylarEN, KylarCN], subchapter: true },
      { id: 'LostLamb', title: ['Lost Lamb', '迷途羔羊'], content: [LostLambEN, LostLambCN], subchapter: true },
      { id: 'Mason', title: ['Mason', '梅森'], content: [MasonEN, MasonCN], subchapter: true },
      { id: 'Wren', title: ['Wren', '伦恩'], content: [WrenEN, WrenCN], subchapter: true },
      { id: 'Remy', title: ['Remy', '雷米'], content: [RemyEN, RemyCN], subchapter: true },
      { id: 'MoreLoveInterestsAndNPCAvatars', title: ['Love interests and portraits', '更多恋人与社交栏头像'], content: [MoreLoveInterestsAndNPCAvatarsEN, MoreLoveInterestsAndNPCAvatarsCN] }
    ]
  },
  {
    title: ['Everyday life', '城镇日常'],
    chapters: [
      { id: 'LifeSimulation', title: ['Life Simulation', '模拟人生'], content: [LifeSimulationEN, LifeSimulationCN] },
      { id: 'Temple', title: ['Temple', '神殿'], content: [TempleEN, TempleCN] },
      { id: 'Transport', title: ['Transport', '交通'], content: [TransportEN, TransportCN] },
      { id: 'StreetLife', title: ['Street Life', '街头生活'], content: [StreetLifeEN, StreetLifeCN] }
    ]
  },
  {
    title: ['Business and property', '经营与置业'],
    chapters: [
      { id: 'Finance', title: ['Finance', '金融'], content: [FinanceEN, FinanceCN] },
      { id: 'FinanceBanking', title: ['Banking and investing', '银行与投资'], content: [FinanceBankingEN, FinanceBankingCN], subchapter: true },
      { id: 'FinanceBusiness', title: ['Business and governance', '企业与治理'], content: [FinanceBusinessEN, FinanceBusinessCN], subchapter: true },
      { id: 'FinanceInsurance', title: ['Insurance', '保险服务'], content: [FinanceInsuranceEN, FinanceInsuranceCN], subchapter: true },
      { id: 'FinanceHomes', title: ['Homes and living', '住宅与生活'], content: [FinanceHomesEN, FinanceHomesCN], subchapter: true }
    ]
  },
  {
    title: ['Game mechanics', '游戏机制'],
    chapters: [
      { id: 'Resolve', title: ['Resolve', '意志坚定'], content: [ResolveEN, ResolveCN] },
      { id: 'Equipment', title: ['Carry and equipment', '携带与装备'], content: [EquipmentEN, EquipmentCN] },
      { id: 'Breakthroughs', title: ['Attribute breakthroughs', '属性突破'], content: [BreakthroughsEN, BreakthroughsCN] },
      { id: 'CelestialAnomalies', title: ['Celestial anomalies', '天体异象'], content: [CelestialAnomaliesEN, CelestialAnomaliesCN] },
      { id: 'NPCTransformations', title: ['NPC transformations', 'NPC 转化'], content: [NPCTransformationsEN, NPCTransformationsCN] },
      { id: 'LongerCombat', title: ['Longer encounters', '更长遭遇战'], content: [LongerCombatEN, LongerCombatCN] }
    ]
  },
  {
    title: ['Exploration and stories', '探索与剧情'],
    chapters: [
      { id: 'Countryside', title: ['Countryside', '田园纪事'], content: [CountrysideEN, CountrysideCN] },
      { id: 'DarkfeatherShrine', title: ['Darkfeather Shrine', '黯羽神社'], content: [DarkfeatherShrineEN, DarkfeatherShrineCN] },
      { id: 'MoreTransformations', title: ['Transformations', '更多转化'], content: [MoreTransformationsEN, MoreTransformationsCN] },
      { id: 'BirdTower', title: ['Bird Tower', '高塔扩展'], content: [BirdTowerEN, BirdTowerCN] }
    ]
  },
  {
    title: ['Visuals and audio', '画面与音频'],
    chapters: [
      { id: 'NPCSidebarPortrait', title: ['Sidebar portraits', 'NPC 侧边栏立绘'], content: [NPCSidebarPortraitEN, NPCSidebarPortraitCN] },
      { id: 'DynamicMusic', title: ['Dynamic Music', '动态音乐'], content: [DynamicMusicEN, DynamicMusicCN] }
    ]
  },
  {
    title: ['Tools', '工具'],
    chapters: [
      { id: 'UnLockCheatAndCombatStatusDisplay', title: ['Cheats and combat values', '作弊入口与战斗数值'], content: [UnLockCheatAndCombatStatusDisplayEN, UnLockCheatAndCombatStatusDisplayCN] },
      { id: 'IncantationCheatCollection', title: ['Cheat collection', '作弊集'], content: [IncantationCheatCollectionEN, IncantationCheatCollectionCN] }
    ]
  },
  {
    title: ['Appendix', '附录'],
    chapters: [{ id: 'Credits', title: ['Credits and sources', '致谢与素材来源'], content: [CreditsEN, CreditsCN] }]
  }
];

export interface GuideSection {
  id: string;
  title: string;
  content: string;
  category: string;
  subchapter?: true;
  module?: string;
}

export default function chapters(): GuideSection[] {
  return groups.flatMap(group => {
    const category = lanSwitch(...group.title);
    return group.chapters.map(chapter => ({
      id: chapter.id,
      title: lanSwitch(...chapter.title),
      content: lanSwitch(...chapter.content),
      category,
      subchapter: chapter.subchapter,
      module: chapter.subchapter || chapter.id === 'Credits' ? undefined : chapter.id
    }));
  });
}
