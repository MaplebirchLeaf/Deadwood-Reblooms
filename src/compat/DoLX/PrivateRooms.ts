import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

const manor = 'Manor Kylar Room';
const bedroom = 'Deadwood Reblooms Property Bedroom';
const bathroom = 'Deadwood Reblooms Property Bathroom';
const guest = 'Deadwood Reblooms Property Guest Bedroom';
const homes = [bedroom, bathroom, guest];

// 凯拉尔在卧室里的在场描写不占用交战 NPC 槽。
export const privateRoomsRule: [RegExp, string] = [
  /if \(autismPrivateRooms\.includes\(passage\) && !\(passage === V\.passage && T\.autismLeavingRoom\)\) return company;/,
  `if (!(passage === V.passage && T.autismLeavingRoom)) {
    if (V.location === "deadwood_home" && ${JSON.stringify(homes)}.includes(passage)) return company;
    if (passage === "${manor}") {
      const kylarHere = C.npc.Kylar.state !== "prison" && (Time.hour >= 18 || Time.hour <= 6)
        && !["deadwood_home", "deadwood_outing"].includes(getKylarLocation().area);
      return kylarHere && company === "alone" ? "known" : company;
    }
  }
  $&`
];

export default function PrivateRooms(core: MaplebirchCore): void {
  const home = core.get('Finance')?.realEstate;
  core.tool.addTo('CustomLinkZone', {
    passage: home ? [manor, ...homes] : manor,
    widget: [-1, 'deadwood-reblooms-dolx-private-actions'],
    type: 'function',
    func: () => {
      if (V.nextPassage || V.nextPassageCheck || V.combat === 1 || V.possessed) return '';
      if (V.passage !== manor) {
        const property = home?.current;
        if (!property || (V.passage === guest && !property.interior.guest) || (V.passage === bathroom && home.life.bathing)) return '';
      }
      return '<<autism-stim $passage>><<autism-unmask $passage>><<autism-compose $passage>>';
    }
  });
}
