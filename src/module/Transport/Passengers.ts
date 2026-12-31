import road from '@/assets/Transport/reactions/road.yaml';
import sea from '@/assets/Transport/reactions/sea.yaml';
import Reactions from '../DeadwoodReblooms/Reactions';
import Invitations from '../DeadwoodReblooms/Invitations';

export default class Passengers extends Invitations {
  public readonly road = new Reactions(road);
  public readonly sea = new Reactions(sea);
}
